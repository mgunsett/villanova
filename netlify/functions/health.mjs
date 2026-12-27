import { getDb } from "../lib/firebase.mjs";
import { handle } from "../lib/http.mjs";
import { createMpClient } from "../lib/mercadopago.mjs";

const check = async (fn) => {
  try {
    return (await fn()) || "ok";
  } catch (err) {
    console.error(err);
    return err.code && typeof err.code === "string" ? err.code : "ERROR";
  }
};

/* Dice si las credenciales cargadas funcionan, sin mostrar ningún valor */
export default handle(async () => {
  const [firebase, mercadopago] = await Promise.all([
    check(async () => { await getDb().collection("products").limit(1).get(); }),
    check(async () => {
      const { tags } = await createMpClient().getAccount();
      return tags?.includes("test_user") ? "ok (cuenta de prueba)" : "ok";
    }),
  ]);
  return { firebase, mercadopago, webhook: process.env.MP_WEBHOOK_SECRET?.trim() ? "ok" : "MISSING" };
});

export const config = {
  path: "/api/health",
  method: "GET",
  rateLimit: { aggregateBy: ["ip", "domain"], windowSize: 60, windowLimit: 10 },
};
