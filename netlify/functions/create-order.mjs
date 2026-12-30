import { getDb, getUserId } from "../lib/firebase.mjs";
import { ApiError, handle, readJson } from "../lib/http.mjs";
import { createMpClient } from "../lib/mercadopago.mjs";
import { createOrder, expireReservations } from "../lib/orders.mjs";

const releaseExpired = async (db) => {
  try {
    return await expireReservations({ db, mp: createMpClient() });
  } catch (err) {
    console.error("No se pudieron liberar reservas vencidas", err);
    return 0;
  }
};

export default handle(async (req) => {
  const db = getDb();
  const order = { db, body: await readJson(req), userId: await getUserId(req) };

  try {
    return await createOrder(order);
  } catch (err) {
    // Antes de decir que no hay stock, se liberan las reservas que ya vencieron
    const outOfStock = err instanceof ApiError && err.code === "OUT_OF_STOCK";
    if (!outOfStock || !(await releaseExpired(db))) throw err;
    return createOrder(order);
  }
});

export const config = {
  path: "/api/orders",
  method: "POST",
  rateLimit: { aggregateBy: ["ip", "domain"], windowSize: 60, windowLimit: 10 },
};
