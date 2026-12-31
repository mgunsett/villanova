import { randomBytes } from "node:crypto";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { z } from "zod";
import { DEFAULT_COLOR_KEY, applyVariantEdits, buildInventoryPayload, normalizeColorList, syncVariantStockShape } from "../../src/utils/inventory";
import { slugify } from "../../src/utils/formatters";
import { getProductPrice, normalizeProduct } from "../../src/utils/products";
import { OWNER_ROLE } from "./firebase.mjs";
import { ApiError } from "./http.mjs";
import { shortId } from "./orders.mjs";
import { DEPOTS, addMovements, loadStock } from "./stock.mjs";

/* Lo que hace el panel y necesita al servidor: venta en el local, los dos stocks, productos y clientes */

const now = () => FieldValue.serverTimestamp();
const id = z.string().min(1).max(200).regex(/^[^/]+$/);
const text = (max) => z.string().trim().max(max).default("");
const size = z.string().trim().min(1).max(30);
const color = z.string().max(60).nullable().default(null);
const depot = z.enum(DEPOTS);
const amount = z.number().int().min(0).max(100_000_000);
const units = z.number().int().min(1).max(9999);

const parse = (schema, body, message = "Revisá los datos") => {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, "INVALID_BODY", message, parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
  }
  return parsed.data;
};

/* ── Precio y stock por mayor, y clientes: el navegador no lee estas colecciones ── */
export const loadPanel = async ({ db }) => {
  const [wholesale, customers] = await Promise.all([db.collection("wholesale").get(), db.collection("customers").get()]);
  return {
    wholesale: Object.fromEntries(wholesale.docs.map((d) => {
      const { price = null, variantStock = {} } = d.data();
      return [d.id, { price, variantStock }];
    })),
    customers: customers.docs.map((d) => {
      const { hiddenAt, name, email, phone, dni, address, type, aliases } = d.data();
      return { id: d.id, name, email, phone, dni, address, type, aliases, hiddenAt: hiddenAt?.toMillis() || null };
    }),
  };
};

/* ── Venta anotada en el panel ── */
const saleInput = z.object({
  channel: z.enum(["local", "wholesale"]),
  payment: z.enum(["cash", "mercadopago", "transfer"]),
  paid: z.boolean(),
  expectedTotal: z.number(),
  items: z.array(z.object({ productId: id, size, color, quantity: units })).min(1).max(100),
  customer: z.object({
    userId: id.nullish(), customerId: id.nullish(), name: z.string().trim().min(1).max(120), email: text(200), phone: text(40),
  }).nullish(),
});

export const createSale = async ({ db, body, adminId }) => {
  const { channel, payment, paid, expectedTotal, items: lines, customer } = parse(saleInput, body, "Revisá los datos de la venta");
  if (channel === "wholesale" && !customer) throw new ApiError(400, "INVALID_BODY", "Falta el nombre del comercio");
  const from = channel === "wholesale" ? "wholesale" : "store";
  const ref = db.collection("orders").doc();
  const newCustomer = customer && !customer.userId && !customer.customerId && !customer.email && !customer.phone
    ? db.collection("customers").doc() : null;

  return db.runTransaction(async (tx) => {
    const stock = await loadStock(tx, db, lines, from);
    const items = lines.map((line) => {
      const product = stock.getProduct(line.productId);
      if (!product) throw new ApiError(409, "OUT_OF_STOCK", "Un producto de la venta ya no existe");
      const price = getProductPrice(product);
      if (!(price > 0)) {
        throw new ApiError(409, "NO_PRICE", `${product.name} no tiene precio${from === "wholesale" ? " por mayor" : ""} cargado`);
      }
      return { ...line, name: product.name, image: product.images[0] || "", price };
    });
    stock.take(items);

    const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    if (total !== expectedTotal) throw new ApiError(409, "PRICE_CHANGED", "Cambió un precio. Revisá el total y registrala de nuevo");

    stock.save();
    if (newCustomer) {
      tx.set(newCustomer, { name: customer.name, type: from === "wholesale" ? "business" : "person", createdAt: now() });
    }
    if (paid) addMovements(tx, db, items, "out", `Venta ${shortId(ref.id)}`, from);
    // Sin este registro el pedido se toma como anterior al control de stock
    tx.set(db.collection("orderSecrets").doc(ref.id), { tokenHash: randomBytes(32).toString("hex") });
    tx.set(ref, {
      channel,
      createdBy: adminId,
      userId: customer?.userId || null,
      customerId: customer?.customerId || newCustomer?.id || null,
      customerName: customer?.name || "",
      customerEmail: customer?.email || "",
      customerPhone: customer?.phone || "",
      items,
      totals: { subtotal: total, shippingCost: 0, discount: 0, total },
      paymentMethod: payment,
      status: paid ? "shipped" : payment === "transfer" ? "transfer_pending" : "pending",
      stockStatus: paid ? "sold" : "reserved",
      reservedUntil: null,
      paidAt: paid ? Timestamp.now() : null,
      createdAt: now(),
      updatedAt: now(),
    });
    return { orderId: ref.id };
  });
};

/* ── Stock ── */
const adjustInput = z.object({
  productId: id, depot, size, color,
  quantity: z.number().int().min(-9999).max(9999).refine((n) => n !== 0),
  reason: z.string().trim().min(1).max(120),
});

export const adjustStock = async ({ db, body }) => {
  const { depot: at, quantity, reason, ...line } = parse(adjustInput, body);
  return db.runTransaction(async (tx) => {
    const stock = await loadStock(tx, db, [line], at);
    const items = [{ ...line, name: stock.requireVariant(line).name, quantity: Math.abs(quantity) }];
    if (quantity > 0) stock.giveBack(items); else stock.take(items);
    stock.save();
    addMovements(tx, db, items, quantity > 0 ? "in" : "out", reason, at);
    return {};
  });
};

const transferInput = z.object({ productId: id, from: depot, size, color, quantity: units });

export const transferStock = async ({ db, body }) => {
  const { from, ...line } = parse(transferInput, body);
  const to = from === "store" ? "wholesale" : "store";
  const label = { store: "Tienda y online", wholesale: "Por mayor" };
  return db.runTransaction(async (tx) => {
    const [origin, target] = await Promise.all([loadStock(tx, db, [line], from), loadStock(tx, db, [line], to)]);
    const items = [{ ...line, name: origin.requireVariant(line).name }];
    origin.take(items);
    target.giveBack(items);
    origin.save();
    target.save();
    addMovements(tx, db, items, "out", `Pasó a ${label[to]}`, from);
    addMovements(tx, db, items, "in", `Vino de ${label[from]}`, to);
    return {};
  });
};

/* ── Productos ── */
const cells = z.array(z.object({ size, color, from: z.number().int().min(0), to: z.number().int().min(0).max(9999) })).max(500);
const productInput = z.object({
  id: id.nullish(),
  name: z.string().trim().min(1).max(160),
  category: z.string().min(1).max(60),
  description: text(5000),
  price: amount.min(1),
  salePrice: amount.min(1).nullable(),
  wholesalePrice: amount.min(1).nullable(),
  images: z.array(z.string().max(2000).regex(/^https?:\/\//)).min(1).max(20),
  colors: z.array(z.string().trim().min(1).max(60)).max(40),
  sizes: z.array(size).min(1).max(30),
  active: z.boolean(),
  featured: z.boolean(),
  stock: z.object({ store: cells, wholesale: cells }),
});

/* Se suman las diferencias, no los totales: si entró una venta mientras se editaba, no se pierde */
const editStock = (current, { sizes, colors }, changes) => {
  const next = syncVariantStockShape({}, sizes, colors);
  Object.entries(next).forEach(([s, row]) => Object.keys(row).forEach((c) => { row[c] = current[s]?.[c] ?? 0; }));
  changes.forEach((cell) => {
    const key = cell.color ?? DEFAULT_COLOR_KEY;
    if (next[cell.size]?.[key] == null) return;
    next[cell.size][key] = Math.max(0, next[cell.size][key] + cell.to - cell.from);
  });
  return next;
};

const diffStock = (before, after) => [...new Set([...Object.keys(before), ...Object.keys(after)])].flatMap((s) => (
  [...new Set([...Object.keys(before[s] || {}), ...Object.keys(after[s] || {})])]
    .map((c) => ({ size: s, color: c === DEFAULT_COLOR_KEY ? null : c, change: (after[s]?.[c] || 0) - (before[s]?.[c] || 0) }))
    .filter((cell) => cell.change)
));

export const saveProduct = async ({ db, body }) => {
  const { id: productId, stock, wholesalePrice, sizes, ...data } = parse(productInput, body, "Revisá los datos del producto");
  if (data.salePrice && data.salePrice >= data.price) throw new ApiError(400, "INVALID_BODY", "La oferta tiene que ser menor al precio");
  const colors = normalizeColorList(data.colors);
  const ref = productId ? db.collection("products").doc(productId) : db.collection("products").doc();
  const extraRef = db.collection("wholesale").doc(ref.id);

  return db.runTransaction(async (tx) => {
    const [snap, extra] = await tx.getAll(ref, extraRef);
    if (productId && !snap.exists) throw new ApiError(404, "NOT_FOUND", "El producto ya no existe");
    const old = normalizeProduct(snap.data() || {});
    const before = {
      store: applyVariantEdits(old.variantStock, old.colors),
      wholesale: syncVariantStockShape(extra.data()?.variantStock, Object.keys(old.variantStock), old.colors),
    };
    const after = Object.fromEntries(DEPOTS.map((d) => [d, editStock(before[d], { sizes, colors }, stock[d])]));

    tx.set(ref, {
      ...data,
      ...buildInventoryPayload({ variantStock: after.store, colors }),
      slug: slugify(data.name),
      updatedAt: now(),
      ...(snap.exists ? {} : { createdAt: now() }),
    }, { mergeFields: [...Object.keys(data), "colors", "variantStock", "sizes", "slug", "updatedAt", ...(snap.exists ? [] : ["createdAt"])] });
    tx.set(extraRef, { price: wholesalePrice, variantStock: after.wholesale, updatedAt: now() });

    DEPOTS.forEach((d) => {
      const moves = diffStock(before[d], after[d]).map(({ change, ...cell }) => ({
        ...cell, productId: ref.id, name: data.name, quantity: Math.abs(change), type: change > 0 ? "in" : "out",
      }));
      ["in", "out"].forEach((type) => addMovements(
        tx, db, moves.filter((m) => m.type === type), type, snap.exists ? "Edición del producto" : "Carga inicial", d,
      ));
    });
    return { id: ref.id };
  });
};

const activeInput = z.object({ id, active: z.boolean() });
export const setProductActive = async ({ db, body }) => {
  const { id: productId, active } = parse(activeInput, body);
  await db.collection("products").doc(productId).update({ active, updatedAt: now() });
  return {};
};

/* Los pedidos guardan el nombre, la foto y el precio, así que no se pierden */
export const deleteProduct = async ({ db, body }) => {
  const { id: productId } = parse(z.object({ id }), body);
  const batch = db.batch();
  batch.delete(db.collection("products").doc(productId));
  batch.delete(db.collection("wholesale").doc(productId));
  await batch.commit();
  return {};
};

/* ── Clientes y usuarios ── */
const alias = z.string().min(1).max(220);
const customerInput = z.object({
  userId: id.nullish(),
  customerId: id.nullish(),
  name: z.string().trim().min(1).max(120),
  email: z.union([z.literal(""), z.email()]).default("").transform((v) => v.trim().toLowerCase()),
  phone: text(40),
  dni: text(20),
  address: text(200),
  type: z.enum(["person", "business"]),
  registered: z.boolean(),
  role: z.enum(["customer", "admin"]),
  aliases: z.array(alias).max(50).default([]),
});

const requireUser = async (db, userId) => {
  const snap = await db.collection("users").doc(userId).get();
  if (!snap.exists) throw new ApiError(404, "NOT_FOUND", "Ese usuario ya no existe");
  return snap.data();
};

const splitName = (name) => {
  const [first, ...rest] = name.split(/\s+/);
  return { displayName: name, name: first, lastName: rest.join(" ") };
};

export const saveCustomer = async ({ db, accounts, body, adminId }) => {
  const { userId, customerId, registered, role, name, email, ...contact } = parse(customerInput, body, "Revisá los datos del cliente");

  if (userId) {
    const user = await requireUser(db, userId);
    if (!email) throw new ApiError(400, "INVALID_BODY", "Hace falta el email para que pueda ingresar");
    const isOwner = user.role === OWNER_ROLE;
    if (!isOwner && userId === adminId && role !== user.role) throw new ApiError(409, "FORBIDDEN", "No podés quitarte tus propios permisos");
    if (isOwner && userId !== adminId) throw new ApiError(409, "FORBIDDEN", "Solo la dueña o el dueño puede cambiar su cuenta");

    const renamed = name !== (user.displayName || "");
    if (renamed || email !== user.email?.toLowerCase()) await accounts.update(userId, { email, displayName: name });
    await db.collection("users").doc(userId).update({
      ...contact, email, ...(renamed ? splitName(name) : {}), role: isOwner ? OWNER_ROLE : role, updatedAt: now(),
    });
    return { userId };
  }

  if (registered) {
    if (!email) throw new ApiError(400, "INVALID_BODY", "Hace falta el email para que pueda ingresar");
    const uid = await accounts.create({ email, displayName: name });
    const batch = db.batch();
    batch.set(db.collection("users").doc(uid), { ...contact, ...splitName(name), email, role, createdAt: now() });
    if (customerId) batch.delete(db.collection("customers").doc(customerId));
    try {
      await batch.commit();
    } catch (err) {
      await accounts.remove(uid); // sin perfil, la cuenta quedaría suelta y el email ocupado
      throw err;
    }
    return { userId: uid, created: true };
  }

  const ref = customerId ? db.collection("customers").doc(customerId) : db.collection("customers").doc();
  await ref.set({ ...contact, name, email, updatedAt: now() });
  return { customerId: ref.id };
};

const deleteInput = z.object({ userId: id.nullish(), customerId: id.nullish(), aliases: z.array(alias).max(50).default([]) });

/* aliases: con qué se reconocen sus pedidos. Se guarda para que no vuelva a la lista por una compra vieja */
export const deleteCustomer = async ({ db, accounts, body, adminId }) => {
  const { userId, customerId, aliases } = parse(deleteInput, body);
  if (userId) {
    if (userId === adminId) throw new ApiError(409, "FORBIDDEN", "No podés eliminar tu propia cuenta");
    const { role } = await requireUser(db, userId);
    if (role === OWNER_ROLE) throw new ApiError(409, "FORBIDDEN", "La cuenta dueña de la tienda no se puede eliminar");
    await accounts.remove(userId);
    await db.collection("users").doc(userId).delete();
  }
  const ref = customerId ? db.collection("customers").doc(customerId) : db.collection("customers").doc();
  if (aliases.length) await ref.set({ aliases, hiddenAt: Timestamp.now() });
  else if (customerId) await ref.delete();
  return { customerId: aliases.length ? ref.id : null };
};
