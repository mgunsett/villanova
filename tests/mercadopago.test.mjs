import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createMpClient, toPayment } from "../netlify/lib/mercadopago.mjs";

const respond = (status, body = {}) => vi.stubGlobal("fetch", vi.fn(async () => Response.json(body, { status })));

beforeEach(() => {
  vi.stubEnv("MP_ACCESS_TOKEN", " TEST-token\n");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

test("avisa si falta el token", () => {
  vi.stubEnv("MP_ACCESS_TOKEN", " ");
  expect(() => createMpClient()).toThrow(expect.objectContaining({ code: "MP_TOKEN_MISSING" }));
});

test("avisa si cargaron la Public Key como token", () => {
  vi.stubEnv("MP_ACCESS_TOKEN", "APP_USR-0a1b2c3d-1111-2222-3333-444455556666");
  expect(() => createMpClient()).toThrow(expect.objectContaining({ code: "MP_TOKEN_IS_PUBLIC_KEY" }));
});

test("lee el número de aplicación del token", () => {
  vi.stubEnv("MP_ACCESS_TOKEN", `APP_USR-123456-010203-${"a".repeat(32)}-789`);
  expect(createMpClient().application).toBe("123456");
});

test("usa el token sin espacios ni saltos de línea", async () => {
  respond(200, { id: "ORD1" });
  expect((await createMpClient().createOrder({}, "k")).id).toBe("ORD1");
  expect(new Headers(fetch.mock.calls[0][1].headers).get("authorization")).toBe("Bearer TEST-token");
});

test.each([[401, "MP_TOKEN_REJECTED"], [403, "MP_TOKEN_REJECTED"], [400, "MP_REJECTED_400"]])(
  "traduce un %i de Mercado Pago a %s", async (status, code) => {
    respond(status, { message: "invalid date" });
    await expect(createMpClient().createOrder({}, "k")).rejects.toMatchObject({ code, status: 502 });
  });

test("informa el motivo del rechazo", async () => {
  respond(400, { message: "invalid date" });
  await expect(createMpClient().createOrder({}, "k")).rejects.toMatchObject({ detail: "invalid date" });
});

test("comprueba el permiso para cobrar", async () => {
  respond(400, { message: "items needed" });
  await expect(createMpClient().checkCanCharge()).resolves.toBeUndefined();
  respond(403, { message: "policy" });
  await expect(createMpClient().checkCanCharge())
    .rejects.toMatchObject({ code: "MP_TOKEN_REJECTED", detail: "403: policy" });
});

test("una orden inexistente conserva el 404", async () => {
  respond(404, { message: "Payment not found" });
  await expect(createMpClient().getOrder("1")).rejects.toMatchObject({ status: 404 });
});

test.each([
  ["created", "created", "none"],
  ["processed", "accredited", "approved"],
  ["processed", "partially_refunded", "partially_refunded"],
  ["action_required", "waiting_payment", "pending"],
  ["processing", "in_process", "pending"],
  ["failed", "rejected_by_issuer", "rejected"],
  ["canceled", "canceled", "rejected"],
  ["expired", "expired", "rejected"],
  ["refunded", "refunded", "refunded"],
  ["charged_back", "in_process", "charged_back"],
  ["charged_back", "reimbursed", "none"],
])("interpreta una orden %s (%s) como %s", (status, detail, expected) => {
  expect(toPayment({ id: "ORD1", external_reference: "a", status, status_detail: detail, total_amount: "31000.00" }))
    .toMatchObject({ id: "ORD1", orderId: "a", status: expected, total: 31000 });
});

test("un contracargo abierto pesa más que el estado de la orden", () => {
  const order = { status: "processed", status_detail: "accredited", total_amount: "1.00" };
  expect(toPayment({ ...order, transactions: { chargebacks: [{ status: "in_process" }] } }).status).toBe("charged_back");
  expect(toPayment({ ...order, transactions: { chargebacks: [{ status: "reimbursed" }] } }).status).toBe("approved");
});
