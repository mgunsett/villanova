import { getDb } from "../lib/firebase.mjs";
import { handle } from "../lib/http.mjs";
import { createMpClient } from "../lib/mercadopago.mjs";

const check = async (fn) => {
  try {
    return (await fn()) || "ok";
  } catch (err) {
    console.error(err);
    if (typeof err.code !== "string") return "ERROR";
    return err.detail ? `${err.code} (${err.detail})` : err.code;
  }
};

/* Dice si las credenciales cargadas funcionan, sin mostrar ningún valor */
export default handle(async () => {
  const [firebase, mercadopago] = await Promise.all([
    check(async () => { await getDb().collection("products").limit(1).get(); }),
    check(async () => {
      const mp = createMpClient();
      const { tags } = await mp.getAccount();
      await mp.checkCanCreatePreference();
      return tags?.includes("test_user") ? "ok (cuenta de prueba)" : "ok";
    }),
  ]);
  let application = null;
  try { ({ application } = createMpClient()); } catch { /* ya lo informa mercadopago */ }

  // Temporal: a qué API de Mercado Pago tiene acceso la aplicación. Los pedidos vacíos no crean nada
  const probe = async (path) => {
    const res = await fetch(`https://api.mercadopago.com${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN?.trim()}`,
        "Content-Type": "application/json",
        "X-Idempotency-Key": crypto.randomUUID(),
      },
      body: "{}",
    });
    const { code, message, errors } = await res.json().catch(() => ({}));
    return [res.status, code, message || errors?.[0]?.message].filter(Boolean).join(" ").slice(0, 200);
  };
  const apis = Object.fromEntries(await Promise.all(["/checkout/preferences", "/v1/orders", "/v1/payments"]
    .map(async (path) => [path, await probe(path).catch(() => "sin respuesta")])));

  return { apis, firebase, mercadopago, application, webhook: process.env.MP_WEBHOOK_SECRET?.trim() ? "ok" : "MISSING" };
});

export const config = {
  path: "/api/health",
  method: "GET",
  rateLimit: { aggregateBy: ["ip", "domain"], windowSize: 60, windowLimit: 10 },
};
