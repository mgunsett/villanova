import { getDb } from "../lib/firebase.mjs";
import { createMpClient } from "../lib/mercadopago.mjs";
import { expireReservations } from "../lib/orders.mjs";

export default async () => {
  const released = await expireReservations({ db: getDb(), mp: createMpClient() });
  console.log(`Reservas liberadas: ${released}`);
};

export const config = { schedule: "*/10 * * * *" };
