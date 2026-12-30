import { MercadoPagoConfig, Order, User } from "mercadopago";
import { ApiError } from "./http.mjs";

/* El código llega al navegador para saber qué corregir. El detalle queda en el log de Netlify */
const mpError = (code, detail, reason) => {
  console.error(`Mercado Pago: ${code}`, detail);
  return new ApiError(502, code, "No pudimos conectar con Mercado Pago. Intentá de nuevo.", reason);
};

const call = async (request) => {
  try {
    return await request();
  } catch (err) {
    if (err?.status === 404) throw err; // quien llama decide qué significa que no exista
    const detail = { status: err?.status, message: err?.message, causes: err?.causes };
    if (err?.status === 401 || err?.status === 403) {
      throw mpError("MP_TOKEN_REJECTED", detail, `${err.status}: ${err.message}`);
    }
    if (err?.status >= 400 && err.status < 500) throw mpError(`MP_REJECTED_${err.status}`, detail, err.message);
    throw mpError("MP_UNAVAILABLE", detail);
  }
};

/* APP_USR-<n.º de aplicación>-<fecha>-<hash>-<usuario>. La Public Key empieza igual, pero sigue con un UUID */
const TOKEN_FORMAT = /^(?:APP_USR|TEST)-(\d+)-\d+-[0-9a-f]+-(\d+)$/i;

export const createMpClient = () => {
  const accessToken = process.env.MP_ACCESS_TOKEN?.trim();
  if (!accessToken) throw mpError("MP_TOKEN_MISSING", "falta la variable MP_ACCESS_TOKEN");

  if (/^(APP_USR|TEST)-[0-9a-f]{8}-[0-9a-f]{4}-/i.test(accessToken)) {
    throw mpError("MP_TOKEN_IS_PUBLIC_KEY", "MP_ACCESS_TOKEN tiene la Public Key, no el Access Token");
  }

  const config = new MercadoPagoConfig({ accessToken, options: { timeout: 8000 } });

  return {
    // El número de aplicación no es secreto: figura en el panel de Mercado Pago
    application: accessToken.match(TOKEN_FORMAT)?.[1] || "formato desconocido",
    createOrder: (body, idempotencyKey) =>
      call(() => new Order(config).create({ body, requestOptions: { idempotencyKey } })),
    getOrder: (id) => call(() => new Order(config).get({ id })),
    getAccount: () => call(() => new User(config).get()),
    /* Una orden vacía no crea nada: si el token tiene permiso, responde 400 */
    checkCanCharge: async () => {
      try {
        await call(() => new Order(config).create({ body: {} }));
      } catch (err) {
        if (err.code !== "MP_REJECTED_400") throw err;
      }
    },
  };
};

const PENDING = ["processing", "action_required", "in_review"];
const NOT_PAID = ["failed", "canceled", "cancelled", "expired"];

const paymentStatus = ({ status, status_detail: detail, transactions }) => {
  // Un contracargo resuelto a favor de la tienda (reimbursed) no cambia nada
  const disputed = transactions?.chargebacks?.some((c) => c.status !== "reimbursed" && c.status_detail !== "reimbursed");
  if (disputed || (status === "charged_back" && detail !== "reimbursed")) return "charged_back";
  if (status === "refunded") return "refunded";
  if (status === "processed") return detail === "partially_refunded" ? "partially_refunded" : "approved";
  if (PENDING.includes(status)) return "pending";
  if (NOT_PAID.includes(status)) return "rejected";
  return "none"; // todavía no intentó pagar
};

/* Resume una order de Mercado Pago en lo que necesita la tienda */
export const toPayment = (mpOrder) => ({
  id: mpOrder.id,
  orderId: mpOrder.external_reference,
  status: paymentStatus(mpOrder),
  total: Number(mpOrder.total_amount),
  currency: mpOrder.currency,
});
