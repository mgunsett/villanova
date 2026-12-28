import { createHmac } from "node:crypto";
import { initializeApp } from "firebase-admin/app";
import { beforeEach, expect, test, vi } from "vitest";
import { getDb } from "../netlify/lib/firebase.mjs";
import {
  RESERVATION, chooseTransfer, createOrder, createCheckout,
  expireReservations, getOrderStatus, recordPayment, setOrderStatus,
} from "../netlify/lib/orders.mjs";

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("Corré las pruebas con: npm run test:backend");

initializeApp({ projectId: "demo-vilanova" });
const db = getDb();

const customer = {
  shippingMethod: "delivery", name: "Ana", lastName: "Pérez", dni: "12345678",
  email: "ana@example.com", phone: "3425551234",
  address: "Calle 1234", city: "Rosario", province: "Santa Fe", zip: "2000",
};
const negro = (quantity = 1) => ({ productId: "buzo", size: "ME", color: "Negro", quantity });
const body = (items = [negro()], expectedTotal = 31000, extra = {}) => ({ items, customer, expectedTotal, ...extra });

const product = async (id = "buzo") => (await db.collection("products").doc(id).get()).data();
const stockOf = async (color = "Negro") => (await product()).variantStock.ME[color];
const getOrder = async (id) => (await db.collection("orders").doc(id).get()).data();
const movements = async () => (await db.collection("stockMovements").get()).docs.map((d) => d.data());
const payment = (orderId, data = {}) => ({
  id: "ORD111", status: "approved", currency: "ARS", total: 31000, orderId, ...data,
});
const mpOrder = (orderId, data = {}) => ({
  id: "ORD111", external_reference: orderId, status: "processed", status_detail: "accredited",
  total_amount: "31000.00", currency: "ARS", ...data,
});
const noPayments = { getOrder: async (id) => ({ id, status: "created", total_amount: "0" }) };
const withCheckout = ({ orderId, token }) => createCheckout({
  db, orderId, token, siteUrl: "https://t.test", mp: { createOrder: async () => ({ id: "ORD111", client_token: "ct" }) },
});
const later = (ms) => Date.now() + ms + 1000;

beforeEach(async () => {
  await Promise.all(["products", "orders", "orderSecrets", "stockMovements"]
    .map((c) => db.recursiveDelete(db.collection(c))));
  await db.collection("products").doc("buzo").set({
    name: "Buzo", price: 25000, salePrice: 20000, active: true, images: ["https://x.test/a.jpg"],
    colors: ["Negro", "Blanco"], variantStock: { ME: { Negro: 2, Blanco: 3 } }, sizes: { ME: 5 },
  });
  // Formato viejo: sin colores ni variantStock
  await db.collection("products").doc("viejo").set({ name: "Viejo", price: 1000, active: true, sizes: { SM: 1 } });
});

test("crear una orden reserva stock con los precios de la base", async () => {
  const order = await createOrder({ db, body: body() });
  expect(order.totals).toEqual({ subtotal: 20000, shippingCost: 11000, discount: 0, total: 31000 });
  expect(await stockOf()).toBe(1);
  expect(await stockOf("Blanco")).toBe(3);
  expect((await product()).sizes.ME).toBe(4);
  expect(await getOrder(order.orderId)).toMatchObject({ status: "pending", stockStatus: "reserved" });
  expect(await getOrder(order.orderId)).not.toHaveProperty("token");
});

test("reserva productos viejos sin colores", async () => {
  await createOrder({ db, body: body([{ productId: "viejo", size: "SM", color: null, quantity: 1 }], 12000) });
  expect((await product("viejo")).sizes.SM).toBe(0);
});

test("rechaza un total distinto al de la base, sin tocar el stock", async () => {
  await expect(createOrder({ db, body: body([negro()], 1) })).rejects.toMatchObject({ code: "PRICE_CHANGED" });
  expect(await stockOf()).toBe(2);
});

test.each([
  ["cantidad negativa", [negro(-1)]],
  ["cantidad decimal", [negro(0.5)]],
  ["sin productos", []],
])("rechaza %s", async (_, items) => {
  await expect(createOrder({ db, body: body(items) })).rejects.toMatchObject({ status: 400 });
});

test("la misma variante repetida no puede superar el stock", async () => {
  await expect(createOrder({ db, body: body([negro(2), negro(1)], 71000) })).rejects.toMatchObject({ code: "OUT_OF_STOCK" });
  expect(await stockOf()).toBe(2);
});

test("con compras simultáneas nunca se vende de más", async () => {
  const results = await Promise.allSettled(Array.from({ length: 5 }, () => createOrder({ db, body: body() })));
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(2);
  expect(await stockOf()).toBe(0);
});

test("un segundo intento del mismo cliente reemplaza su reserva", async () => {
  const first = await createOrder({ db, body: body([negro(2)], 51000) });
  await expect(createOrder({ db, body: body([negro(2)], 51000) })).rejects.toMatchObject({ code: "OUT_OF_STOCK" });
  await expect(createOrder({
    db, body: body([negro(2)], 51000, { previous: { orderId: first.orderId, token: "otro" } }),
  })).rejects.toMatchObject({ code: "OUT_OF_STOCK" });

  await createOrder({ db, body: body([negro(2)], 51000, { previous: first }) });
  expect(await stockOf()).toBe(0);
  expect(await getOrder(first.orderId)).toMatchObject({ status: "cancelled", stockStatus: "released" });
});

test("el checkout usa los datos de la orden y se crea una sola vez", async () => {
  const { orderId, token } = await createOrder({ db, body: body() });
  const mp = { createOrder: vi.fn(async () => ({ id: "ORD111", client_token: "ct" })) };
  const args = { db, mp, orderId, token, siteUrl: "https://tienda.test" };
  expect(await createCheckout(args)).toEqual({ mpOrderId: "ORD111", clientToken: "ct" });
  expect(await createCheckout(args)).toEqual({ mpOrderId: "ORD111", clientToken: "ct" });

  expect(mp.createOrder).toHaveBeenCalledTimes(1);
  const [order] = mp.createOrder.mock.calls[0];
  expect(order.items.reduce((sum, i) => sum + i.unit_price * i.quantity, 0)).toBe(31000);
  expect(order).toMatchObject({ total_amount: "31000.00", external_reference: orderId });
  expect(order.expiration_time).toMatch(/^PT(59|60)M$/);
  expect(await getOrder(orderId)).not.toHaveProperty("mpClientToken");
  await expect(createCheckout({ ...args, token: "otro" })).rejects.toMatchObject({ status: 404 });
});

test("un pago aprobado confirma la venta una sola vez aunque el aviso se repita", async () => {
  const { orderId, token } = await createOrder({ db, body: body() });
  await Promise.all([1, 2, 3].map(() => recordPayment({ db, payment: payment(orderId) })));
  expect(await getOrder(orderId)).toMatchObject({ status: "approved", stockStatus: "sold", mpPaymentId: "ORD111", reservedUntil: null });
  expect(await stockOf()).toBe(1);
  expect(await movements()).toHaveLength(1);
  expect(await getOrderStatus({ db, orderId, token })).toMatchObject({ paid: true });
  expect(await expireReservations({ db, mp: noPayments, now: later(RESERVATION.pendingPayment) })).toBe(0);
});

test("un pago de otro monto u otra moneda no aprueba la orden", async () => {
  const { orderId } = await createOrder({ db, body: body() });
  expect(await recordPayment({ db, payment: payment(orderId, { total: 1 }) })).toBe("review");
  expect(await recordPayment({ db, payment: payment(orderId, { currency: "USD" }) })).toBe("review");
  expect(await getOrder(orderId)).toMatchObject({ status: "pending" });
});

test("ignora órdenes que no creó el servidor", async () => {
  await db.collection("orders").doc("falsa").set({
    status: "pending", stockStatus: "reserved", items: [{ ...negro(500), name: "Buzo" }],
    totals: { subtotal: 1, shippingCost: 0, total: 1 }, reservedUntil: new Date(0),
  });
  expect(await recordPayment({ db, payment: payment("falsa", { total: 1 }) })).toBe("ignored");
  expect(await expireReservations({ db, mp: noPayments })).toBe(0);
  await setOrderStatus({ db, orderId: "falsa", status: "cancelled" });
  expect(await stockOf()).toBe(2);
});

test("una reserva vencida devuelve el stock una sola vez", async () => {
  const { orderId } = await createOrder({ db, body: body([negro(2)], 51000) });
  expect(await expireReservations({ db, mp: noPayments })).toBe(0);
  const now = later(RESERVATION.checkout);
  await Promise.all([1, 2].map(() => expireReservations({ db, mp: noPayments, now })));
  expect(await stockOf()).toBe(2);
  expect(await getOrder(orderId)).toMatchObject({ status: "cancelled", stockStatus: "released" });
});

test("antes de vencer una reserva detecta un pago cuyo aviso no llegó", async () => {
  const { orderId, token } = await createOrder({ db, body: body() });
  await withCheckout({ orderId, token });
  const mp = { getOrder: async () => mpOrder(orderId) };
  expect(await expireReservations({ db, mp, now: later(RESERVATION.checkout) })).toBe(0);
  expect(await getOrder(orderId)).toMatchObject({ status: "approved" });
  expect(await stockOf()).toBe(1);
});

test("si Mercado Pago no responde, la reserva no se libera", async () => {
  const { orderId, token } = await createOrder({ db, body: body() });
  await withCheckout({ orderId, token });
  vi.spyOn(console, "error").mockImplementationOnce(() => {});
  const mp = { getOrder: async () => { throw new Error("timeout"); } };
  expect(await expireReservations({ db, mp, now: later(RESERVATION.checkout) })).toBe(0);
  expect(await stockOf()).toBe(1);
});

test("un pago tardío vuelve a descontar stock, o avisa si ya no hay", async () => {
  const a = await createOrder({ db, body: body([negro(2)], 51000) });
  await expireReservations({ db, mp: noPayments, now: later(RESERVATION.checkout) });
  await recordPayment({ db, payment: payment(a.orderId, { total: 51000 }) });
  expect(await stockOf()).toBe(0);

  await setOrderStatus({ db, orderId: a.orderId, status: "cancelled" });
  const b = await createOrder({ db, body: body([negro(2)], 51000) });
  await expireReservations({ db, mp: noPayments, now: later(RESERVATION.checkout) });
  await createOrder({ db, body: body() });
  await recordPayment({ db, payment: payment(b.orderId, { id: "ORD222", total: 51000 }) });
  expect(await getOrder(b.orderId)).toMatchObject({ status: "approved", stockStatus: "missing" });
  expect((await getOrder(b.orderId)).reviewReason).toMatch(/sin stock/);
  expect(await stockOf()).toBe(1);
});

test("un pago en efectivo extiende la reserva", async () => {
  const { orderId } = await createOrder({ db, body: body() });
  await recordPayment({ db, payment: payment(orderId, { status: "pending" }) });
  expect(await expireReservations({ db, mp: noPayments, now: later(RESERVATION.checkout) })).toBe(0);
  await recordPayment({ db, payment: payment(orderId) });
  expect(await getOrder(orderId)).toMatchObject({ status: "approved" });
});

test("un rechazo posterior no desaprueba, y un segundo pago queda para revisar", async () => {
  const { orderId } = await createOrder({ db, body: body() });
  await recordPayment({ db, payment: payment(orderId) });
  expect(await recordPayment({ db, payment: payment(orderId, { id: "ORD5", status: "rejected" }) })).toBe("unchanged");
  expect(await recordPayment({ db, payment: payment(orderId, { id: "ORD6" }) })).toBe("review");
  expect(await recordPayment({ db, payment: payment(orderId, { status: "refunded" }) })).toBe("review");
  expect(await getOrder(orderId)).toMatchObject({ status: "approved", mpPaymentId: "ORD111" });
});

test("una devolución parcial queda para revisar, aunque el pago no se haya registrado antes", async () => {
  const { orderId } = await createOrder({ db, body: body() });
  const partial = payment(orderId, { status: "partially_refunded" });
  expect(await recordPayment({ db, payment: partial })).toBe("approved");
  expect((await getOrder(orderId)).reviewReason).toMatch(/una parte/);
  expect(await recordPayment({ db, payment: partial })).toBe("review");
  expect(await recordPayment({ db, payment: partial })).toBe("unchanged");
  expect(await getOrder(orderId)).toMatchObject({ status: "approved", stockStatus: "sold" });
});

test("la transferencia aplica el 10% y espera 48 horas", async () => {
  const { orderId, token } = await createOrder({ db, body: body() });
  expect((await chooseTransfer({ db, orderId, token })).totals.total).toBe(29000);
  expect((await chooseTransfer({ db, orderId, token })).totals.total).toBe(29000);
  expect(await expireReservations({ db, mp: noPayments, now: later(RESERVATION.checkout) })).toBe(0);

  await setOrderStatus({ db, orderId, status: "approved" });
  expect(await getOrder(orderId)).toMatchObject({ status: "approved", stockStatus: "sold", paymentMethod: "transfer" });
  await setOrderStatus({ db, orderId, status: "shipped" });
  expect(await movements()).toHaveLength(1);
  expect(await stockOf()).toBe(1);
});

test("cancelar desde el panel repone el stock una sola vez", async () => {
  const { orderId } = await createOrder({ db, body: body() });
  await setOrderStatus({ db, orderId, status: "approved" });
  await setOrderStatus({ db, orderId, status: "cancelled" });
  await setOrderStatus({ db, orderId, status: "cancelled" });
  expect(await stockOf()).toBe(2);
  await setOrderStatus({ db, orderId, status: "approved" });
  expect(await stockOf()).toBe(1);
});

test("el webhook rechaza firmas inválidas y acepta la correcta", async () => {
  process.env.MP_WEBHOOK_SECRET = "secreto";
  process.env.MP_ACCESS_TOKEN = "TEST-falso";
  const { default: webhook } = await import("../netlify/functions/mercadopago-webhook.mjs");
  const { orderId } = await createOrder({ db, body: body() });
  const url = "https://t.test/api/mercadopago/webhook?data.id=ORD111&type=order";
  const sign = (secret) => {
    const v1 = createHmac("sha256", secret).update("id:ord111;request-id:req;ts:1700000000;").digest("hex");
    return webhook(new Request(url, {
      method: "POST", headers: { "x-request-id": "req", "x-signature": `ts=1700000000,v1=${v1}` },
    }));
  };
  const realFetch = globalThis.fetch;
  vi.stubGlobal("fetch", async (input, init) =>
    String(input?.url || input).includes("api.mercadopago.com") ? Response.json(mpOrder(orderId)) : realFetch(input, init));

  expect((await sign("otro")).status).toBe(401);
  expect(await getOrder(orderId)).toMatchObject({ status: "pending" });
  expect(await (await sign("secreto")).json()).toEqual({ result: "approved" });
  expect(await getOrder(orderId)).toMatchObject({ status: "approved" });
  vi.unstubAllGlobals();
});

test.each(["order", "orders", "orders_v2"])("un aviso %s con un id inventado recibe un 200", async (type) => {
  vi.stubEnv("MP_WEBHOOK_SECRET", "secreto");
  vi.stubEnv("MP_ACCESS_TOKEN", "TEST-falso");
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const { default: webhook } = await import("../netlify/functions/mercadopago-webhook.mjs");
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ message: "invalid order id" }, { status: 400 })));

  const v1 = createHmac("sha256", "secreto").update("id:123456;request-id:req;ts:1700000000;").digest("hex");
  const res = await webhook(new Request(`https://t.test/api/mercadopago/webhook?data.id=123456&type=${type}`, {
    method: "POST", headers: { "x-request-id": "req", "x-signature": `ts=1700000000,v1=${v1}` },
  }));
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ result: "ignored" });
  expect(fetch).toHaveBeenCalled();

  error.mockRestore();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
