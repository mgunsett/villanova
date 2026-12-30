import { InvalidWebhookSignatureError, WebhookSignatureValidator } from "mercadopago";
import { getDb } from "../lib/firebase.mjs";
import { ApiError, handle } from "../lib/http.mjs";
import { createMpClient } from "../lib/mercadopago.mjs";
import { syncPayment } from "../lib/orders.mjs";

const isSigned = (req, dataId, secret) => {
  try {
    WebhookSignatureValidator.validate({
      xSignature: req.headers.get("x-signature"),
      xRequestId: req.headers.get("x-request-id"),
      dataId,
      secret,
    });
    return true;
  } catch (err) {
    if (!(err instanceof InvalidWebhookSignatureError)) throw err;
    return false;
  }
};

export default handle(async (req) => {
  const params = new URL(req.url).searchParams;
  const mpOrderId = params.get("data.id");
  // Según la página, la documentación nombra el evento "order", "orders" u "orders_v2"
  const isOrder = /^orders?(_v2)?$/.test(params.get("type") || "");
  if (!isOrder || !/^[\w-]{1,100}$/.test(mpOrderId || "")) return { result: "ignored" };

  const secret = process.env.MP_WEBHOOK_SECRET?.trim();
  if (!secret) throw new Error("Falta la variable MP_WEBHOOK_SECRET");

  // Mercado Pago firma los id con letras en minúsculas
  if (![mpOrderId.toLowerCase(), mpOrderId].some((id) => isSigned(req, id, secret))) {
    throw new ApiError(401, "INVALID_SIGNATURE", "Firma inválida");
  }

  // El aviso solo se usa para saber qué consultar: el estado y el monto se le preguntan a Mercado Pago
  try {
    return { result: await syncPayment({ db: getDb(), mp: createMpClient(), mpOrderId }) };
  } catch (err) {
    // El simulador del panel manda un id inventado, que Mercado Pago rechaza por formato
    if (err.code !== "MP_REJECTED_400") throw err;
    return { result: "ignored" };
  }
});

export const config = { path: "/api/mercadopago/webhook", method: "POST" };
