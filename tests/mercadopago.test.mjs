import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createMpClient } from "../netlify/lib/mercadopago.mjs";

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
  respond(200, { id: "pref" });
  expect((await createMpClient().createPreference({}, "k")).id).toBe("pref");
  expect(new Headers(fetch.mock.calls[0][1].headers).get("authorization")).toBe("Bearer TEST-token");
});

test.each([[401, "MP_TOKEN_REJECTED"], [403, "MP_TOKEN_REJECTED"], [400, "MP_REJECTED_400"]])(
  "traduce un %i de Mercado Pago a %s", async (status, code) => {
    respond(status, { message: "invalid date" });
    await expect(createMpClient().createPreference({}, "k")).rejects.toMatchObject({ code, status: 502 });
  });

test("informa el motivo del rechazo", async () => {
  respond(400, { message: "invalid date" });
  await expect(createMpClient().createPreference({}, "k")).rejects.toMatchObject({ detail: "invalid date" });
});

test("comprueba el permiso para cobrar", async () => {
  respond(400, { message: "items needed" });
  await expect(createMpClient().checkCanCreatePreference()).resolves.toBeUndefined();
  respond(403, { message: "policy" });
  await expect(createMpClient().checkCanCreatePreference())
    .rejects.toMatchObject({ code: "MP_TOKEN_REJECTED", detail: "403: policy" });
});

test("un pago inexistente conserva el 404", async () => {
  respond(404, { message: "Payment not found" });
  await expect(createMpClient().getPayment("1")).rejects.toMatchObject({ status: 404 });
});
