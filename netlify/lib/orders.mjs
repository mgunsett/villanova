import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { z } from "zod";
import { checkoutSchema } from "../../src/utils/checkoutSchema";
import { ORDER_STATUS, TRANSFER_DISCOUNT } from "../../src/utils/constants";
import { isPaidOrder } from "../../src/utils/orders";
import { getProductPrice } from "../../src/utils/products";
import { getShippingCost } from "../../src/utils/shipping";
import { ApiError } from "./http.mjs";
import { addMovements, loadStock } from "./stock.mjs";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

/* Cuánto se guarda el stock de un pedido sin pagar */
export const RESERVATION = {
  checkout: HOUR,             // eligiendo cómo pagar
  transfer: 48 * HOUR,        // esperando la transferencia
  pendingPayment: 96 * HOUR,  // pago en efectivo o en revisión
};
const CASH_PAYMENT_LIMIT = 72 * HOUR;

const orderInput = z.object({
  items: z.array(z.object({
    productId: z.string().min(1).max(100).regex(/^[^/]+$/),
    size: z.string().min(1).max(30),
    color: z.string().max(60).nullable().default(null),
    quantity: z.number().int().min(1).max(20),
  })).min(1).max(30),
  customer: checkoutSchema,
  expectedTotal: z.number(),
  previous: z.object({ orderId: z.string().regex(/^[\w-]{1,100}$/), token: z.string().max(200) }).nullish(),
});

const shortId = (id) => `#${id.slice(0, 8).toUpperCase()}`;
const hash = (token) => createHash("sha256").update(token).digest();
const orderRef = (db, id) => db.collection("orders").doc(id);
/* Sin regla que la habilite, el navegador no puede leer ni escribir esta colección */
const secretRef = (db, id) => db.collection("orderSecrets").doc(id);
const inFuture = (now, ms) => Timestamp.fromMillis(now + ms);

const tokenMatches = (secret, token) =>
  !!secret && !!token && timingSafeEqual(Buffer.from(secret.tokenHash, "hex"), hash(token));

/* managed: la orden la creó el servidor, así que su stock fue descontado acá */
const readOrder = async (tx, db, id) => {
  const [snap, secret] = await tx.getAll(orderRef(db, id), secretRef(db, id));
  if (!snap.exists) return null;
  return { ...snap.data(), id, secret: secret.data(), managed: secret.exists };
};

const requireOrder = async (tx, db, id, token) => {
  const order = await readOrder(tx, db, id);
  if (!order || !tokenMatches(order.secret, token)) {
    throw new ApiError(404, "ORDER_NOT_FOUND", "No encontramos el pedido");
  }
  return order;
};

const requireReservation = (order) => {
  if (isPaidOrder(order)) throw new ApiError(409, "ALREADY_PAID", "Este pedido ya está pago");
  if (order.stockStatus !== "reserved") {
    throw new ApiError(409, "ORDER_EXPIRED", "La reserva venció. Volvé al carrito para armar el pedido de nuevo");
  }
};

const mergeLines = (lines) => [...lines.reduce((map, line) => {
  const key = JSON.stringify([line.productId, line.size, line.color]);
  return map.set(key, { ...line, quantity: line.quantity + (map.get(key)?.quantity || 0) });
}, new Map()).values()];

const isReleasable = (order) =>
  order.status === "pending" && order.stockStatus === "reserved" && !order.mpStatus;

const released = (reason) => ({
  status: "cancelled",
  stockStatus: "released",
  cancelReason: reason,
  reservedUntil: null,
  updatedAt: FieldValue.serverTimestamp(),
});

export const createOrder = async ({ db, body, userId = null, now = Date.now() }) => {
  const parsed = orderInput.safeParse(body);
  if (!parsed.success) throw new ApiError(400, "INVALID_BODY", "Revisá los datos del pedido");

  const { customer, expectedTotal, previous } = parsed.data;
  const lines = mergeLines(parsed.data.items);
  const ref = db.collection("orders").doc();
  const token = randomBytes(24).toString("base64url");

  return db.runTransaction(async (tx) => {
    // Un intento anterior del mismo navegador no puede dejar sin stock al cliente
    const old = previous ? await readOrder(tx, db, previous.orderId) : null;
    const replaced = old && tokenMatches(old.secret, previous.token) && isReleasable(old) ? old : null;

    const stock = await loadStock(tx, db, [...lines, ...(replaced?.items || [])]);
    if (replaced) stock.giveBack(replaced.items);

    const items = lines.map((line) => {
      const product = stock.getProduct(line.productId);
      if (!product?.active) throw new ApiError(409, "OUT_OF_STOCK", "Un producto del carrito ya no está disponible");
      return { ...line, name: product.name, image: product.images[0] || "", price: getProductPrice(product) };
    });
    stock.take(items);

    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const shippingCost = getShippingCost(customer.shippingMethod, customer.city);
    const total = subtotal + shippingCost;
    if (!(subtotal > 0)) throw new ApiError(409, "PRICE_CHANGED", "Un producto no tiene precio cargado");
    if (total !== expectedTotal) {
      throw new ApiError(409, "PRICE_CHANGED", "Cambió el precio de un producto. Revisá el total antes de continuar");
    }

    const totals = { subtotal, shippingCost, discount: 0, total };
    stock.save();
    if (replaced) tx.update(orderRef(db, replaced.id), released("replaced"));
    tx.set(secretRef(db, ref.id), { tokenHash: hash(token).toString("hex") });
    tx.set(ref, {
      userId,
      items,
      shipping: { ...customer, cost: shippingCost },
      totals,
      paymentMethod: "pending",
      status: "pending",
      stockStatus: "reserved",
      reservedUntil: inFuture(now, RESERVATION.checkout),
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    return { orderId: ref.id, token, items, totals, reservedUntil: now + RESERVATION.checkout };
  });
};

/* Mercado Pago pide la fecha con zona horaria explícita */
const toMpDate = (ms) => new Date(ms - 3 * HOUR).toISOString().replace("Z", "-03:00");

export const createPreference = async ({ db, mp, orderId, token, siteUrl, now = Date.now() }) => {
  const order = await db.runTransaction((tx) => requireOrder(tx, db, orderId, token), { readOnly: true });
  requireReservation(order);
  if (order.mpPreferenceId) return { preferenceId: order.mpPreferenceId };

  const { subtotal, shippingCost } = order.totals;
  const items = order.items.map((i) => ({
    id: i.productId,
    title: [i.name, `Talle ${i.size}`, i.color && `Color ${i.color}`].filter(Boolean).join(" - "),
    quantity: i.quantity,
    unit_price: i.price,
    currency_id: "ARS",
    ...(i.image.startsWith("https://") ? { picture_url: i.image } : {}),
  }));
  if (shippingCost > 0) {
    items.push({ id: "shipping", title: "Envío", quantity: 1, unit_price: shippingCost, currency_id: "ARS" });
  }

  const preference = await mp.createPreference({
    items,
    payer: {
      name: order.shipping.name,
      surname: order.shipping.lastName,
      email: order.shipping.email,
      identification: { type: "DNI", number: order.shipping.dni },
    },
    external_reference: orderId,
    back_urls: {
      success: `${siteUrl}/pago-exitoso`,
      pending: `${siteUrl}/pago-pendiente`,
      failure: `${siteUrl}/pago-fallido`,
    },
    ...(siteUrl.startsWith("https://") ? {
      auto_return: "approved",
      notification_url: `${siteUrl}/api/mercadopago/webhook?source_news=webhooks`,
    } : {}),
    expires: true,
    expiration_date_to: toMpDate(order.reservedUntil.toMillis()),
    date_of_expiration: toMpDate(now + CASH_PAYMENT_LIMIT),
  }, `${orderId}-${subtotal + shippingCost}`);

  await orderRef(db, orderId).update({ mpPreferenceId: preference.id });
  return { preferenceId: preference.id };
};

/* El cliente elige transferencia: se aplica el descuento y se extiende la reserva */
export const chooseTransfer = ({ db, orderId, token, now = Date.now() }) => db.runTransaction(async (tx) => {
  const order = await requireOrder(tx, db, orderId, token);
  requireReservation(order);
  if (order.status === "transfer_pending") return { totals: order.totals };

  const { subtotal, shippingCost } = order.totals;
  const discount = subtotal - Math.round(subtotal * (1 - TRANSFER_DISCOUNT));
  const totals = { subtotal, shippingCost, discount, total: subtotal - discount + shippingCost };
  tx.update(orderRef(db, orderId), {
    totals,
    discount,
    paymentMethod: "transfer",
    status: "transfer_pending",
    reservedUntil: inFuture(now, RESERVATION.transfer),
    updatedAt: FieldValue.serverTimestamp(),
  });
  return { totals };
});

export const getOrderStatus = ({ db, orderId, token }) => db.runTransaction(async (tx) => {
  const { status, mpStatus = null } = await requireOrder(tx, db, orderId, token);
  return { status, mpStatus, paid: isPaidOrder({ status }) };
}, { readOnly: true });

/* Aplica a la orden lo que informa Mercado Pago. Se puede repetir sin duplicar efectos */
export const recordPayment = ({ db, payment, now = Date.now() }) => db.runTransaction(async (tx) => {
  const orderId = payment.external_reference;
  if (!orderId || !/^[\w-]{1,100}$/.test(orderId)) return "ignored";

  const order = await readOrder(tx, db, orderId);
  if (!order?.managed) return "ignored";

  const ref = orderRef(db, orderId);
  const paymentId = String(payment.id);
  const update = (data) => tx.update(ref, { ...data, updatedAt: FieldValue.serverTimestamp() });
  const review = (reason) => {
    update({ reviewReason: reason });
    return "review";
  };

  if (payment.status === "approved") {
    if (order.mpPaymentId === paymentId) return "unchanged";
    if (isPaidOrder(order)) return review(`Llegó otro pago aprobado para esta orden: ${paymentId}`);

    // Mercado Pago siempre cobra el total sin el descuento por transferencia
    const total = order.totals.subtotal + order.totals.shippingCost;
    if (payment.currency_id !== "ARS" || payment.transaction_amount !== total) {
      return review(`El pago ${paymentId} no coincide con el total de la orden`);
    }

    let stockStatus = "sold";
    let reviewReason = null;
    if (order.stockStatus !== "reserved") {
      // Pagó después de que venció la reserva: se intenta descontar otra vez
      const stock = await loadStock(tx, db, order.items);
      try {
        stock.take(order.items);
        stock.save();
      } catch (err) {
        if (!(err instanceof ApiError)) throw err;
        stockStatus = "missing";
        reviewReason = `Pago recibido sin stock. ${err.message}`;
      }
    }
    if (stockStatus === "sold") addMovements(tx, db, order.items, "out", `Venta ${shortId(orderId)}`);

    update({
      status: "approved",
      stockStatus,
      reviewReason,
      totals: { ...order.totals, discount: 0, total },
      discount: 0,
      paymentMethod: "mercadopago",
      mpPaymentId: paymentId,
      mpStatus: "approved",
      cancelReason: null,
      reservedUntil: null,
      paidAt: Timestamp.fromMillis(now),
    });
    return "approved";
  }

  if (["pending", "in_process", "authorized"].includes(payment.status)) {
    if (order.stockStatus !== "reserved" || isPaidOrder(order)) return "unchanged";
    if (order.mpPendingId === paymentId && order.mpStatus === "pending") return "unchanged";
    update({
      mpStatus: "pending",
      mpPendingId: paymentId,
      paymentMethod: "mercadopago",
      reservedUntil: inFuture(now, RESERVATION.pendingPayment),
    });
    return "pending";
  }

  if (["rejected", "cancelled"].includes(payment.status)) {
    // El cliente puede reintentar: el stock sigue reservado hasta que venza el plazo
    if (order.stockStatus !== "reserved" || order.mpPendingId !== paymentId || order.mpStatus !== "pending") {
      return "unchanged";
    }
    update({ mpStatus: "rejected", reservedUntil: inFuture(now, RESERVATION.checkout) });
    return "rejected";
  }

  if (["refunded", "charged_back"].includes(payment.status)) {
    if (order.mpPaymentId !== paymentId || order.mpStatus === payment.status) return "unchanged";
    update({
      mpStatus: payment.status,
      reviewReason: payment.status === "refunded"
        ? "Mercado Pago devolvió el dinero. Si la prenda vuelve al local, cancelá la orden para reponer el stock"
        : "El cliente desconoció el pago. Revisalo en Mercado Pago",
    });
    return "review";
  }

  return "ignored";
});

/* Cambio de estado desde el panel, con su efecto en el stock */
export const setOrderStatus = ({ db, orderId, status, now = Date.now() }) => db.runTransaction(async (tx) => {
  if (!Object.hasOwn(ORDER_STATUS, status)) throw new ApiError(400, "INVALID_STATUS", "Estado inválido");

  const order = await readOrder(tx, db, orderId);
  if (!order) throw new ApiError(404, "ORDER_NOT_FOUND", "No encontramos el pedido");
  if (order.status === status) return { status };

  const changes = { status, updatedAt: FieldValue.serverTimestamp() };

  // Las órdenes anteriores a este backend nunca descontaron stock: solo cambia el estado
  if (order.managed) {
    const { stockStatus } = order;
    const holdsStock = stockStatus === "reserved" || stockStatus === "sold";
    const label = shortId(orderId);

    if (status === "cancelled") {
      if (holdsStock) {
        const stock = await loadStock(tx, db, order.items);
        stock.giveBack(order.items);
        stock.save();
      }
      if (stockStatus === "sold") addMovements(tx, db, order.items, "in", `Cancelación ${label}`);
      Object.assign(changes, { stockStatus: "released", cancelReason: "admin", reservedUntil: null });
    } else {
      if (!holdsStock) {
        const stock = await loadStock(tx, db, order.items);
        stock.take(order.items);
        stock.save();
      }
      if (isPaidOrder({ status })) {
        if (stockStatus !== "sold") addMovements(tx, db, order.items, "out", `Venta ${label}`);
        Object.assign(changes, { stockStatus: "sold", reservedUntil: null, reviewReason: null });
      } else {
        if (stockStatus === "sold") addMovements(tx, db, order.items, "in", `Vuelve a pendiente ${label}`);
        Object.assign(changes, { stockStatus: "reserved", reservedUntil: inFuture(now, RESERVATION.transfer) });
      }
      changes.cancelReason = null;
    }
  }

  tx.update(orderRef(db, orderId), changes);
  return { status };
});

/* Libera las reservas vencidas, después de confirmar con Mercado Pago que no se pagaron */
export const expireReservations = async ({ db, mp, now = Date.now(), limit = 20 }) => {
  const due = await db.collection("orders")
    .where("reservedUntil", "<=", Timestamp.fromMillis(now))
    .orderBy("reservedUntil")
    .limit(limit)
    .get();

  const results = await Promise.allSettled(due.docs.map(async (snap) => {
    if (snap.data().mpPreferenceId) {
      const payments = await mp.searchPayments(snap.id);
      for (const payment of payments) {
        await recordPayment({ db, payment: { ...payment, external_reference: snap.id }, now });
      }
    }

    return db.runTransaction(async (tx) => {
      const order = await readOrder(tx, db, snap.id);
      if (!order?.managed || order.stockStatus !== "reserved") {
        // Sin reserva real: se le quita el plazo para no volver a revisarla
        if (order) tx.update(orderRef(db, order.id), { reservedUntil: null });
        return false;
      }
      if (!order.reservedUntil || order.reservedUntil.toMillis() > now) return false;

      const stock = await loadStock(tx, db, order.items);
      stock.giveBack(order.items);
      stock.save();
      tx.update(orderRef(db, order.id), released("expired"));
      return true;
    });
  }));

  results.filter((r) => r.status === "rejected").forEach((r) => console.error("No se pudo revisar una reserva", r.reason));
  return results.filter((r) => r.value === true).length;
};
