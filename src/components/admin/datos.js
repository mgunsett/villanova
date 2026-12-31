import { CATEGORIES } from "../../utils/categories";
import { SIZES, getSizeLabel } from "../../utils/constants";
import { DEFAULT_COLOR_KEY, applyVariantEdits, syncVariantStockShape } from "../../utils/inventory";
import { getOrderTotal } from "../../utils/orders";
import { normalizeProduct } from "../../utils/products";

export const TALLES = SIZES.map((t) => t.key);
export const TALLE_UNICO = "UN";
export const CATEGORIAS = CATEGORIES.map(({ slug, label }) => [slug, label]);
export const nombreCategoria = (slug) => CATEGORIES.find((c) => c.slug === slug)?.label || slug || "Sin categoría";
export const talle = getSizeLabel;

export const COLORES = { Negro: "#17181c", Blanco: "#ffffff", Azul: "#26406f", Verde: "#1f5a50", Beige: "#cdb98d", Celeste: "#86abc9", Gris: "#8d939c", Rojo: "#b3262e" };
const HEX = {
  ...Object.fromEntries(Object.entries(COLORES).map(([k, v]) => [k.toLowerCase(), v])),
  "azul marino": "#1b2a49", amarillo: "#e8c33b", naranja: "#e07b2c", rosa: "#e6a1b5", violeta: "#6d4a9c", bordo: "#6b1f2c", "bordó": "#6b1f2c", "marrón": "#6b4a33", marron: "#6b4a33", crudo: "#ece3d0", oliva: "#6a6b3a", "verde oliva": "#6a6b3a", "verde militar": "#4d5138", "gris melange": "#a7abb1",
};
export const hexDe = (color = "") => HEX[color.trim().toLowerCase()];

export const UNICO = "Único";
export const MINIMO = { tienda: 3, mayor: 5 };
export const DEP = {
  tienda: { t: "Tienda y online", corto: "Tienda", nota: "Lo comparten el local y la web", api: "store" },
  mayor: { t: "Por mayor", corto: "Mayor", nota: "Aparte, solo para comercios", api: "wholesale" },
};
export const CANAL = { online: "Tienda online", local: "Local", mayor: "Por mayor" };
export const depDe = (canal) => (canal === "mayor" ? "mayor" : "tienda");

/* Un grupo por color: en proceso (ámbar y azul), completado (verde) y fallido (rojo) */
export const GRUPO = {
  cobrar: { t: "Por cobrar", nota: "Falta que entre el pago" },
  preparar: { t: "Para preparar", nota: "Ya está pago" },
  listo: { t: "Completados", nota: "Enviados o retirados" },
  fallo: { t: "Con problemas", nota: "Cancelados o para revisar" },
};
export const ESTADO = { pending: "Esperando pago", transfer_pending: "Transferencia a confirmar", approved: "Pagado, a preparar", shipped: "Enviado", cancelled: "Cancelado" };
export const PAGO = { mercadopago: "Mercado Pago", transferencia: "Transferencia", efectivo: "Efectivo", sin: "Sin registrar" };
export const PAGO_API = { mercadopago: "mercadopago", transferencia: "transfer", efectivo: "cash" };
const PAGO_DE = { mercadopago: "mercadopago", transfer: "transferencia", cash: "efectivo" };

/* ── De la base al panel ── */
const DIA = 864e5;
const inicioDelDia = (f) => new Date(f.getFullYear(), f.getMonth(), f.getDate()).getTime();
const aFecha = (v) => (v?.toDate ? v.toDate() : v ? new Date(v) : new Date());
export const hace = (f) => Math.max(0, Math.round((inicioDelDia(new Date()) - inicioDelDia(f)) / DIA));
const hora = (f) => f.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false });
export const colorDe = (c) => c || UNICO;
export const colorApi = (c) => (c === UNICO ? null : c);

const porColor = (stock) => Object.fromEntries(Object.entries(stock).map(([t, fila]) => [t, Object.fromEntries(Object.entries(fila).map(([c, n]) => [c === DEFAULT_COLOR_KEY ? UNICO : c, n]))]));
export const aProducto = (doc, extra) => {
  const p = normalizeProduct(doc), claves = Object.keys(p.variantStock);
  return {
    id: p.id, nombre: p.name, categoria: p.category, precio: p.price, oferta: p.salePrice || null, mayor: extra?.price || null,
    colores: p.colors.length ? p.colors : [UNICO], fotos: p.images, desc: p.description, activo: p.active, destacado: p.featured,
    talles: [...TALLES.filter((t) => claves.includes(t)), ...claves.filter((t) => !TALLES.includes(t))],
    stock: { tienda: porColor(applyVariantEdits(p.variantStock, p.colors)), mayor: porColor(syncVariantStockShape(extra?.variantStock, claves, p.colors)) },
    creado: p.createdAt?.toMillis?.() || 0,
  };
};

const MOTIVO = { expired: "Venció el plazo para pagar", admin: "Se canceló desde el panel" };
const entrega = (o) => {
  if (o.channel) return o.status === "shipped" ? "Retirado en el local" : "Retira en el local";
  if (o.shipping?.shippingMethod === "local") return "Retira en el local";
  return o.shippingAddress || [o.shipping?.address, o.shipping?.city, o.shipping?.province].filter(Boolean).join(", ") || "Sin dirección";
};
export const aPedido = (o) => {
  const f = aFecha(o.createdAt), t = o.totals || {}, canal = o.channel === "wholesale" ? "mayor" : o.channel || "online";
  const items = (o.items || []).map((i) => ({ p: i.productId, talle: i.size, color: colorDe(i.color), n: i.quantity || 1, nombre: i.name || "Producto", foto: i.image, precio: i.price || 0 }));
  const envio = t.shippingCost ?? o.shipping?.cost ?? 0, desc = t.discount ?? o.discount ?? 0;
  return {
    id: o.id, num: o.id.slice(0, 8).toUpperCase(), dia: hace(f), hora: hora(f), canal, items, estado: o.status,
    cliente: [o.shipping?.name, o.shipping?.lastName].filter(Boolean).join(" ") || o.customerName || (canal === "local" ? "Venta en el local" : "Sin nombre"),
    tel: o.shipping?.phone || o.customerPhone || "", email: o.shipping?.email || o.customerEmail || "", dni: o.shipping?.dni || "",
    pago: PAGO_DE[o.paymentMethod] || null, pagoDia: hace(aFecha(o.paidAt || o.createdAt)), entrega: entrega(o),
    sub: t.subtotal ?? o.subtotal ?? items.reduce((s, i) => s + i.precio * i.n, 0), envio, desc, total: getOrderTotal(o),
    revisar: o.reviewReason || null, faltaStock: o.stockStatus === "missing", enRevision: o.status === "pending" && o.mpStatus === "pending",
    motivo: o.status === "cancelled" ? MOTIVO[o.cancelReason] || null : null, mp: o.mpPaymentId || null,
  };
};
export const aMovimiento = (m) => {
  const f = aFecha(m.createdAt);
  return { id: m.id, p: m.productId, nombre: m.productName || "Producto", talle: m.sizeKey, color: colorDe(m.colorKey), dep: m.depot === "wholesale" ? "mayor" : "tienda", n: m.type === "in" ? m.quantity : -m.quantity, motivo: m.reason || "", dia: hace(f), hora: hora(f) };
};

/* ── Clientes ── */
export const aCliente = (c, pedidos) => {
  const suyos = c.orders.map((o) => pedidos.get(o.id)).filter(Boolean), pagos = suyos.filter((p) => p.estado === "approved" || p.estado === "shipped");
  return {
    id: c.id, userId: c.userId, customerId: c.customerId, alias: c.aliases || [], claves: c.keys, nombre: c.name, email: c.email || "", tel: c.phone || "", dni: c.dni || "", dir: c.address || "",
    tipo: c.type === "business" ? "comercio" : "persona", registrado: !!c.registered, rol: ["admin", "Propietario"].includes(c.role) ? "admin" : "cliente", dueno: c.role === "Propietario",
    h: { ps: suyos, n: pagos.length, v: pagos.reduce((x, p) => x + p.total, 0), ult: pagos.length ? Math.min(...pagos.map((p) => p.dia)) : null },
  };
};
