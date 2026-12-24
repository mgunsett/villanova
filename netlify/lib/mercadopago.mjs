import { MercadoPagoConfig, Payment, Preference } from "mercadopago";

export const createMpClient = () => {
  const accessToken = process.env.MP_ACCESS_TOKEN;
  if (!accessToken) throw new Error("Falta la variable MP_ACCESS_TOKEN");

  const config = new MercadoPagoConfig({ accessToken, options: { timeout: 8000 } });

  return {
    createPreference: (body, idempotencyKey) =>
      new Preference(config).create({ body, requestOptions: { idempotencyKey } }),
    getPayment: (id) => new Payment(config).get({ id }),
    searchPayments: async (orderId) => {
      const { results } = await new Payment(config).search({ options: { external_reference: orderId } });
      return results || [];
    },
  };
};
