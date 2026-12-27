import { MercadoPagoConfig, Payment, Preference, User } from "mercadopago";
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

export const createMpClient = () => {
  const accessToken = process.env.MP_ACCESS_TOKEN?.trim();
  if (!accessToken) throw mpError("MP_TOKEN_MISSING", "falta la variable MP_ACCESS_TOKEN");

  const config = new MercadoPagoConfig({ accessToken, options: { timeout: 8000 } });

  return {
    createPreference: (body, idempotencyKey) =>
      call(() => new Preference(config).create({ body, requestOptions: { idempotencyKey } })),
    getPayment: (id) => call(() => new Payment(config).get({ id })),
    searchPayments: async (orderId) => {
      const { results } = await call(() => new Payment(config).search({ options: { external_reference: orderId } }));
      return results || [];
    },
    getAccount: () => call(() => new User(config).get()),
    /* Un pedido sin productos no crea nada: si el token tiene permiso, responde 400 */
    checkCanCreatePreference: async () => {
      try {
        await call(() => new Preference(config).create({ body: { items: [] } }));
      } catch (err) {
        if (err.code !== "MP_REJECTED_400") throw err;
      }
    },
  };
};
