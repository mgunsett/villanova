import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { z } from "zod";
import { checkoutSchema } from "../../src/utils/checkoutSchema";
import { ORDER_STATUS, TRANSFER_DISCOUNT } from "../../src/utils/constants";
import { isPaidOrder } from "../../src/utils/orders";
import { getProductPrice } from "../../src/utils/products";
import { getShippingCost } from "../../src/utils/shipping";
import { ApiError } from "./http.mjs";
import { toPayment } from "./mercadopago.mjs";
import { addMovements, depotOf, loadStock } from "./stock.mjs";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

/* Cuánto se guarda el stock de un pedido sin pagar */
export const RESERVATION = {
  checkout: HOUR,             // eligiendo cómo pagar
  transfer: 48 * HOUR,        // esperando la transferencia
  pendingPayment: 96 * HOUR,  // pago en efectivo o en revisión
};
const CASH_PAYMENT_LIMIT = "P3D"; // menos que la reserva, porque el pago tarda en acreditarse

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

export const shortId = (id) => `#${id.slice(0, 8).toUpperCase()}`;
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

const toAmount = (n) => n.toFixed(2);

/* Crea la order de Mercado Pago, o devuelve la que ya tiene el pedido */
export const createCheckout = async ({ db, mp, orderId, token, siteUrl, now = Date.now() }) => {
  const order = await db.runTransaction((tx) => requireOrder(tx, db, orderId, token), { readOnly: true });
  requireReservation(order);
  if (order.mpOrderId) return { mpOrderId: order.mpOrderId, clientToken: order.secret.mpClientToken };

  const { subtotal, shippingCost } = order.totals;
  const items = order.items.map((i) => ({
    title: [i.name, `Talle ${i.size}`, i.color && `Color ${i.color}`].filter(Boolean).join(" - ").slice(0, 256),
    quantity: i.quantity,
    unit_price: toAmount(i.price),
    external_code: i.productId.slice(0, 30),
    ...(i.image.startsWith("https://") ? { picture_url: i.image } : {}),
  }));
  if (shippingCost > 0) items.push({ title: "Envío", quantity: 1, unit_price: toAmount(shippingCost) });

  // El checkout vence junto con la reserva del stock
  const minutes = Math.max(1, Math.floor((order.reservedUntil.toMillis() - now) / MINUTE));

  const mpOrder = await mp.createOrder({
    type: "online",
    processing_mode: "manual",
    external_reference: orderId,
    total_amount: toAmount(subtotal + shippingCost),
    items,
    payer: {
      email: order.shipping.email,
      first_name: order.shipping.name,
      last_name: order.shipping.lastName,
      identification: { type: "DNI", number: order.shipping.dni },
    },
    expiration_time: `PT${minutes}M`,
    config: {
      default_payment_due_date: CASH_PAYMENT_LIMIT,
      online: {
        success_url: `${siteUrl}/pago-exitoso`,
        pending_url: `${siteUrl}/pago-pendiente`,
        failure_url: `${siteUrl}/pago-fallido`,
        ...(siteUrl.startsWith("https://") ? { auto_return: "approved" } : {}),
      },
    },
  }, `${orderId}-${minutes}`); // la misma clave exige el mismo contenido

  return db.runTransaction(async (tx) => {
    // Si dos pestañas la crearon a la vez, queda la primera
    const current = await requireOrder(tx, db, orderId, token);
    if (current.mpOrderId) return { mpOrderId: current.mpOrderId, clientToken: current.secret.mpClientToken };
    tx.update(orderRef(db, orderId), { mpOrderId: mpOrder.id });
    tx.update(secretRef(db, orderId), { mpClientToken: mpOrder.client_token });
    return { mpOrderId: mpOrder.id, clientToken: mpOrder.client_token };
  });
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
  const { status, mpStatus = null, mpOrderId = null } = await requireOrder(tx, db, orderId, token);
  return { status, mpStatus, mpOrderId, paid: isPaidOrder({ status }) };
}, { readOnly: true });

const REFUND_REASONS = {
  refunded: "Mercado Pago devolvió el dinero. Si la prenda vuelve al local, cancelá la orden para reponer el stock",
  partially_refunded: "Mercado Pago devolvió una parte del dinero. Revisá si alguna prenda vuelve al local",
  charged_back: "El cliente desconoció el pago. Revisalo en Mercado Pago",
};

/* Consulta en Mercado Pago el cobro de un pedido y lo aplica */
export const syncPayment = async ({ db, mp, mpOrderId, now = Date.now() }) => {
  let mpOrder;
  try {
    mpOrder = await mp.getOrder(mpOrderId);
  } catch (err) {
    if (err?.status === 404) return "ignored";
    throw err;
  }
  return recordPayment({ db, payment: toPayment(mpOrder), now });
};

/* Aplica a la orden lo que informa Mercado Pago. Se puede repetir sin duplicar efectos */
export const recordPayment = ({ db, payment, now = Date.now() }) => db.runTransaction(async (tx) => {
  const { orderId } = payment;
  if (!orderId || !/^[\w-]{1,100}$/.test(orderId)) return "ignored";

  const order = await readOrder(tx, db, orderId);
  if (!order?.managed) return "ignored";

  const ref = orderRef(db, orderId);
  const paymentId = payment.id;
  const update = (data) => tx.update(ref, { ...data, updatedAt: FieldValue.serverTimestamp() });
  const review = (reason) => {
    update({ reviewReason: reason });
    return "review";
  };

  // Una devolución parcial de un pago que nunca se registró también es una venta
  const missedSale = payment.status === "partially_refunded" && order.mpPaymentId !== paymentId;

  if (payment.status === "approved" || missedSale) {
    if (order.mpPaymentId === paymentId) return "unchanged";
    if (isPaidOrder(order)) return review(`Llegó otro pago aprobado para esta orden: ${paymentId}`);

    // Mercado Pago siempre cobra el total sin el descuento por transferencia
    const total = order.totals.subtotal + order.totals.shippingCost;
    if ((payment.currency && payment.currency !== "ARS") || payment.total !== total) {
      return review(`El pago ${paymentId} no coincide con el total de la orden`);
    }

    let stockStatus = "sold";
    let reviewReason = missedSale ? REFUND_REASONS.partially_refunded : null;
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

  if (payment.status === "pending") {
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

  if (payment.status === "rejected") {
    // El cliente puede reintentar: el stock sigue reservado hasta que venza el plazo
    if (order.stockStatus !== "reserved" || order.mpPendingId !== paymentId || order.mpStatus !== "pending") {
      return "unchanged";
    }
    update({ mpStatus: "rejected", reservedUntil: inFuture(now, RESERVATION.checkout) });
    return "rejected";
  }

  if (Object.hasOwn(REFUND_REASONS, payment.status)) {
    if (order.mpPaymentId !== paymentId || order.mpStatus === payment.status) return "unchanged";
    update({ mpStatus: payment.status, reviewReason: REFUND_REASONS[payment.status] });
    return "review";
  }

  return "ignored";
});

/* Cambio de estado desde el panel, con su efecto en el stock */
export const setOrderStatus = ({ db, orderId, status, now = Date.now() }) => db.runTransaction(async (tx) => {
  if (!Object.hasOwn(ORDER_STATUS, status)) throw new ApiError(400, "INVALID_STATUS", "Estado inválido");

  const order = await readOrder(tx, db, orderId);
  if (!order) throw new ApiError(404, "ORDER_NOT_FOUND", "No encontramos el pedido");
  const paid = isPaidOrder({ status });
  if (order.status === status) {
    // Guardar el mismo estado da por resuelto un aviso de revisión
    if (!order.reviewReason) return { status };
    if (!paid) {
      tx.update(orderRef(db, orderId), { reviewReason: null, updatedAt: FieldValue.serverTimestamp() });
      return { status };
    }
  }

  const changes = {
    status,
    reviewReason: null,
    updatedAt: FieldValue.serverTimestamp(),
  };
  // La fecha de cobro ubica la venta en las estadísticas. Las órdenes viejas no la tienen y usan la de creación
  if (paid && !order.paidAt && !isPaidOrder(order)) changes.paidAt = Timestamp.fromMillis(now);
  if (!paid && status !== "cancelled") changes.paidAt = null;

  // Las órdenes anteriores a este backend nunca descontaron stock: solo cambia el estado
  if (order.managed) {
    const { stockStatus } = order;
    const holdsStock = stockStatus === "reserved" || stockStatus === "sold";
    const label = shortId(orderId);
    const depot = depotOf(order);

    if (status === "cancelled") {
      if (holdsStock) {
        const stock = await loadStock(tx, db, order.items, depot);
        stock.giveBack(order.items);
        stock.save();
      }
      if (stockStatus === "sold") addMovements(tx, db, order.items, "in", `Cancelación ${label}`, depot);
      Object.assign(changes, { stockStatus: "released", cancelReason: "admin", reservedUntil: null });
    } else {
      if (!holdsStock) {
        const stock = await loadStock(tx, db, order.items, depot);
        stock.take(order.items);
        stock.save();
      }
      if (paid) {
        if (stockStatus !== "sold") addMovements(tx, db, order.items, "out", `Venta ${label}`, depot);
        Object.assign(changes, { stockStatus: "sold", reservedUntil: null });
      } else {
        if (stockStatus === "sold") addMovements(tx, db, order.items, "in", `Vuelve a pendiente ${label}`, depot);
        Object.assign(changes, {
          stockStatus: "reserved",
          // Una venta anotada en el panel no vence sola
          reservedUntil: order.channel ? null : inFuture(now, RESERVATION.transfer),
        });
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
    const { mpOrderId } = snap.data();
    if (mpOrderId) await syncPayment({ db, mp, mpOrderId, now });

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
