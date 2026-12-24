import { getDb } from "../lib/firebase.mjs";
import { ApiError, handle, readJson } from "../lib/http.mjs";
import { createMpClient } from "../lib/mercadopago.mjs";
import { chooseTransfer, createPreference, getOrderStatus, recordPayment } from "../lib/orders.mjs";

const actions = {
  status: getOrderStatus,

  preference: (order, req) =>
    createPreference({ ...order, mp: createMpClient(), siteUrl: new URL(req.url).origin }),

  transfer: chooseTransfer,

  /* Al volver de Mercado Pago, consulta el pago sin esperar el aviso */
  sync: async (order, req, { paymentId }) => {
    const current = await getOrderStatus(order);
    if (current.paid || !/^\d{1,30}$/.test(String(paymentId))) return current;

    const payment = await createMpClient().getPayment(String(paymentId));
    if (payment.external_reference !== order.orderId) return current;
    await recordPayment({ db: order.db, payment });
    return getOrderStatus(order);
  },
};

export default handle(async (req, context) => {
  const { id, action } = context.params;
  if (!Object.hasOwn(actions, action)) throw new ApiError(404, "NOT_FOUND", "No existe");

  const body = await readJson(req);
  if (!/^[\w-]{1,100}$/.test(id) || typeof body?.token !== "string") {
    throw new ApiError(404, "ORDER_NOT_FOUND", "No encontramos el pedido");
  }
  return actions[action]({ db: getDb(), orderId: id, token: body.token }, req, body);
});

export const config = {
  path: "/api/orders/:id/:action",
  method: "POST",
  rateLimit: { aggregateBy: ["ip", "domain"], windowSize: 60, windowLimit: 60 },
};
