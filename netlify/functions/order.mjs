import { getDb } from "../lib/firebase.mjs";
import { ApiError, handle, readJson } from "../lib/http.mjs";
import { createMpClient } from "../lib/mercadopago.mjs";
import { chooseTransfer, createCheckout, getOrderStatus, syncPayment } from "../lib/orders.mjs";

const actions = {
  status: getOrderStatus,

  checkout: (order, req) =>
    createCheckout({ ...order, mp: createMpClient(), siteUrl: new URL(req.url).origin }),

  transfer: chooseTransfer,

  /* Al volver de Mercado Pago, consulta el pago sin esperar el aviso */
  sync: async (order) => {
    const current = await getOrderStatus(order);
    if (current.paid || !current.mpOrderId) return current;

    await syncPayment({ db: order.db, mp: createMpClient(), mpOrderId: current.mpOrderId });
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
  return actions[action]({ db: getDb(), orderId: id, token: body.token }, req);
});

export const config = {
  path: "/api/orders/:id/:action",
  method: "POST",
  rateLimit: { aggregateBy: ["ip", "domain"], windowSize: 60, windowLimit: 60 },
};
