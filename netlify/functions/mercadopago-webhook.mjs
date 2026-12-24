import { InvalidWebhookSignatureError, WebhookSignatureValidator } from "mercadopago";
import { getDb } from "../lib/firebase.mjs";
import { ApiError, handle } from "../lib/http.mjs";
import { createMpClient } from "../lib/mercadopago.mjs";
import { recordPayment } from "../lib/orders.mjs";

export default handle(async (req) => {
  const params = new URL(req.url).searchParams;
  const dataId = params.get("data.id");
  if (params.get("type") !== "payment" || !dataId) return { result: "ignored" };

  const secret = process.env.MP_WEBHOOK_SECRET;
  if (!secret) throw new Error("Falta la variable MP_WEBHOOK_SECRET");

  try {
    WebhookSignatureValidator.validate({
      xSignature: req.headers.get("x-signature"),
      xRequestId: req.headers.get("x-request-id"),
      dataId,
      secret,
    });
  } catch (err) {
    if (!(err instanceof InvalidWebhookSignatureError)) throw err;
    throw new ApiError(401, "INVALID_SIGNATURE", "Firma inválida");
  }

  // El aviso solo trae el id: el estado y el monto se le preguntan a Mercado Pago
  let payment;
  try {
    payment = await createMpClient().getPayment(dataId);
  } catch (err) {
    if (err?.status !== 404) throw err;
    return { result: "ignored" }; // la notificación de prueba del panel usa un pago que no existe
  }
  return { result: await recordPayment({ db: getDb(), payment }) };
});

export const config = { path: "/api/mercadopago/webhook", method: "POST" };
