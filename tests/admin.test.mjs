import { beforeEach, expect, test, vi } from "vitest";
import { initializeApp } from "firebase-admin/app";
import {
  adjustStock, createSale, deleteCustomer, deleteProduct, loadPanel, saveCustomer, saveProduct, transferStock,
} from "../netlify/lib/admin.mjs";
import { getDb } from "../netlify/lib/firebase.mjs";
import { recordPayment, setOrderStatus } from "../netlify/lib/orders.mjs";

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("Corré las pruebas con: npm run test:backend");
initializeApp({ projectId: "demo-vilanova-admin" }); // otra base: los archivos de pruebas corren a la vez
const db = getDb();

const read = async (col, id) => (await db.collection(col).doc(id).get()).data();
const store = async () => (await read("products", "buzo")).variantStock;
const mayor = async () => (await read("wholesale", "buzo")).variantStock;
const movements = async () => (await db.collection("stockMovements").get()).docs.map((d) => d.data());
const line = (quantity = 1, extra = {}) => ({ productId: "buzo", size: "ME", color: "Negro", quantity, ...extra });
const sale = (data = {}) => createSale({
  db, adminId: "admin", body: { channel: "local", payment: "cash", paid: true, expectedTotal: 20000, items: [line()], ...data },
});
const accounts = () => ({ create: vi.fn(async () => "nuevo"), update: vi.fn(), remove: vi.fn() });
const person = (data = {}) => ({ name: "Ana Pérez", email: "ana@x.com", type: "person", registered: false, role: "customer", ...data });

beforeEach(async () => {
  await Promise.all(["products", "wholesale", "orders", "orderSecrets", "stockMovements", "customers", "users"]
    .map((c) => db.recursiveDelete(db.collection(c))));
  await db.collection("products").doc("buzo").set({
    name: "Buzo", price: 25000, salePrice: 20000, active: true, images: ["https://x.test/a.jpg"], tags: ["surf"],
    colors: ["Negro", "Blanco"], variantStock: { ME: { Negro: 2, Blanco: 3 } }, sizes: { ME: 5 },
  });
  await db.collection("wholesale").doc("buzo").set({ price: 15000, variantStock: { ME: { Negro: 10, Blanco: 0 } } });
  await db.collection("users").doc("admin").set({ displayName: "Admin", email: "admin@x.com", role: "admin" });
  await db.collection("users").doc("jefe").set({ displayName: "Jefe", email: "jefe@x.com", role: "Propietario" });
  await db.collection("users").doc("ana").set({ displayName: "Ana", name: "Ana", lastName: "", email: "ana@x.com", role: "customer" });
});

test("la venta en el local descuenta de tienda y queda completada", async () => {
  const { orderId } = await sale();
  expect((await store()).ME.Negro).toBe(1);
  expect((await mayor()).ME.Negro).toBe(10);
  expect(await read("orders", orderId)).toMatchObject({ status: "shipped", stockStatus: "sold", paymentMethod: "cash", totals: { total: 20000 } });
  expect(await movements()).toMatchObject([{ type: "out", quantity: 1, depot: "store" }]);
});

test("la venta por mayor usa su precio y su stock, y al cancelarla vuelve ahí", async () => {
  const { orderId } = await sale({ channel: "wholesale", items: [line(4)], expectedTotal: 60000, customer: { name: "Surf Shop" } });
  expect((await mayor()).ME.Negro).toBe(6);
  expect((await store()).ME.Negro).toBe(2);
  const order = await read("orders", orderId);
  expect(await read("customers", order.customerId)).toMatchObject({ name: "Surf Shop", type: "business" });

  await setOrderStatus({ db, orderId, status: "cancelled" });
  expect((await mayor()).ME.Negro).toBe(10);
  expect((await store()).ME.Negro).toBe(2);
  expect((await movements()).every((m) => m.depot === "wholesale")).toBe(true);
});

test("una venta sin cobrar reserva sin vencimiento y se registra al confirmarla", async () => {
  const { orderId } = await sale({ paid: false, payment: "transfer" });
  expect(await read("orders", orderId)).toMatchObject({ status: "transfer_pending", stockStatus: "reserved", reservedUntil: null });
  expect(await movements()).toHaveLength(0);
  await setOrderStatus({ db, orderId, status: "approved" });
  expect((await store()).ME.Negro).toBe(1);
  expect((await read("orders", orderId)).paidAt).toBeTruthy();
  await setOrderStatus({ db, orderId, status: "transfer_pending" });
  expect(await read("orders", orderId)).toMatchObject({ reservedUntil: null, paidAt: null });
});

test.each([
  ["más de lo que hay", { items: [line(3)], expectedTotal: 60000 }, "OUT_OF_STOCK"],
  ["dos renglones de la misma variante", { items: [line(2), line(1)], expectedTotal: 60000 }, "OUT_OF_STOCK"],
  ["un total viejo", { expectedTotal: 1 }, "PRICE_CHANGED"],
  ["por mayor sin comercio", { channel: "wholesale", expectedTotal: 15000 }, "INVALID_BODY"],
])("no vende %s", async (_, data, code) => {
  await expect(sale(data)).rejects.toMatchObject({ code });
  expect((await store()).ME.Negro).toBe(2);
});

test("no vende por mayor sin precio mayorista", async () => {
  await db.collection("wholesale").doc("buzo").update({ price: null });
  await expect(sale({ channel: "wholesale", customer: { name: "X" }, expectedTotal: 20000 })).rejects.toMatchObject({ code: "NO_PRICE" });
});

test("ajusta y pasa unidades entre los dos stocks", async () => {
  const cell = { productId: "buzo", size: "ME", color: "Negro" };
  await adjustStock({ db, body: { ...cell, depot: "wholesale", quantity: 5, reason: "Llegó mercadería" } });
  await transferStock({ db, body: { ...cell, from: "wholesale", quantity: 6 } });
  expect((await mayor()).ME).toEqual({ Negro: 9, Blanco: 0 });
  expect((await store()).ME).toEqual({ Negro: 8, Blanco: 3 });
  expect((await read("products", "buzo")).sizes.ME).toBe(11);
  expect((await read("wholesale", "buzo")).price).toBe(15000);
  await expect(transferStock({ db, body: { ...cell, from: "wholesale", quantity: 99 } })).rejects.toMatchObject({ code: "OUT_OF_STOCK" });
  await expect(adjustStock({ db, body: { ...cell, size: "XL", depot: "store", quantity: 1, reason: "x" } })).rejects.toMatchObject({ code: "VARIANT_CHANGED" });
  expect((await store()).ME.Negro).toBe(8);
});

test("pasa a mayor un producto que todavía no tiene ficha mayorista", async () => {
  await db.collection("wholesale").doc("buzo").delete();
  await transferStock({ db, body: { productId: "buzo", size: "ME", color: "Negro", from: "store", quantity: 2 } });
  expect((await mayor()).ME).toEqual({ Negro: 2, Blanco: 0 });
});

const ficha = (data = {}) => ({
  name: "Buzo nuevo", category: "camperas", price: 30000, salePrice: null, wholesalePrice: 18000, images: ["https://x.test/a.jpg"],
  colors: ["Negro", "Blanco"], sizes: ["ME"], active: true, featured: false, stock: { store: [], wholesale: [] }, ...data,
});

test("editar un producto no pisa una venta que entró mientras tanto", async () => {
  await sale(); // Negro pasa de 2 a 1 con el formulario ya abierto en 2
  await saveProduct({ db, body: ficha({ id: "buzo", stock: { store: [{ size: "ME", color: "Negro", from: 2, to: 6 }], wholesale: [] } }) });
  const saved = await read("products", "buzo");
  expect(saved.variantStock.ME).toEqual({ Negro: 5, Blanco: 3 });
  expect(saved).toMatchObject({ name: "Buzo nuevo", price: 30000, salePrice: null, tags: ["surf"], sizes: { ME: 8 } });
  expect(await read("wholesale", "buzo")).toMatchObject({ price: 18000, variantStock: { ME: { Negro: 10, Blanco: 0 } } });
  expect(saved).not.toHaveProperty("wholesalePrice");
});

test("crear, sacar un color y eliminar un producto", async () => {
  const { id } = await saveProduct({ db, body: ficha({ colors: [], sizes: ["UN"], stock: { store: [{ size: "UN", color: null, from: 0, to: 4 }], wholesale: [] } }) });
  expect((await read("products", id)).sizes).toEqual({ UN: 4 });
  await saveProduct({ db, body: ficha({ id: "buzo", colors: ["Negro"] }) });
  expect(await store()).toEqual({ ME: { Negro: 2 } });
  expect((await movements()).find((m) => m.colorKey === "Blanco")).toMatchObject({ type: "out", quantity: 3 });
  await deleteProduct({ db, body: { id } });
  expect(await read("products", id)).toBeUndefined();
});

test("da de alta un usuario con su cuenta y saca la ficha de cliente", async () => {
  await db.collection("customers").doc("c1").set({ name: "Leo" });
  const a = accounts();
  const r = await saveCustomer({ db, accounts: a, adminId: "admin", body: person({ customerId: "c1", name: "Leo Díaz", email: "LEO@x.com", registered: true, aliases: ["customer:c1"] }) });
  expect(r).toEqual({ userId: "nuevo", created: true });
  expect(await read("users", "nuevo")).toMatchObject({ displayName: "Leo Díaz", name: "Leo", lastName: "Díaz", email: "leo@x.com", role: "customer", aliases: ["customer:c1"] });
  expect(await read("customers", "c1")).toBeUndefined();
});

test("cambia el email de un usuario también en su cuenta", async () => {
  const a = accounts();
  await saveCustomer({ db, accounts: a, adminId: "admin", body: person({ userId: "ana", email: "otra@x.com", registered: true, role: "admin" }) });
  expect(a.update).toHaveBeenCalledWith("ana", { email: "otra@x.com", displayName: "Ana Pérez" });
  expect(await read("users", "ana")).toMatchObject({ email: "otra@x.com", role: "admin" });
});

test("protege a la dueña o el dueño y a la propia cuenta", async () => {
  const a = accounts();
  const args = { db, accounts: a, adminId: "admin" };
  await expect(deleteCustomer({ ...args, body: { userId: "jefe" } })).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(deleteCustomer({ ...args, body: { userId: "admin" } })).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(saveCustomer({ ...args, body: person({ userId: "jefe", registered: true }) })).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(saveCustomer({ ...args, body: person({ userId: "admin", registered: true }) })).rejects.toMatchObject({ code: "FORBIDDEN" });
  expect(a.remove).not.toHaveBeenCalled();
  expect(a.update).not.toHaveBeenCalled();
});

test("eliminar un usuario borra su cuenta y recuerda ocultar sus compras viejas", async () => {
  const a = accounts();
  await deleteCustomer({ db, accounts: a, adminId: "admin", body: { userId: "ana", aliases: ["user:ana"] } });
  expect(a.remove).toHaveBeenCalledWith("ana");
  expect(await read("users", "ana")).toBeUndefined();
  const { customers } = await loadPanel({ db });
  expect(customers).toMatchObject([{ aliases: ["user:ana"], hiddenAt: expect.any(Number) }]);
});

test("resolver una revisión descuenta el stock que faltaba", async () => {
  const { orderId } = await sale();
  await db.collection("orders").doc(orderId).update({ status: "approved", stockStatus: "missing", reviewReason: "Pago recibido sin stock" });
  await setOrderStatus({ db, orderId, status: "approved" });
  expect(await read("orders", orderId)).toMatchObject({ reviewReason: null, stockStatus: "sold" });
  expect((await store()).ME.Negro).toBe(0);
});

test("resolver una revisión de un pedido sin pagar no lo da por pago", async () => {
  const { orderId } = await sale({ paid: false });
  await recordPayment({ db, payment: { id: "ORD9", status: "approved", currency: "ARS", total: 1, orderId } });
  expect((await read("orders", orderId)).reviewReason).toBeTruthy();
  await setOrderStatus({ db, orderId, status: "pending" });
  expect(await read("orders", orderId)).toMatchObject({ status: "pending", reviewReason: null });
});
