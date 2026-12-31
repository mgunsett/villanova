import { isPaidOrder } from "./orders";
import { toWhatsAppNumber } from "./phone";

/* Une en una sola lista a los usuarios registrados, los clientes anotados en el panel y quienes compraron sin cuenta */
const emailKey = (email) => email && `email:${email.trim().toLowerCase()}`;
const phoneKey = (phone) => {
  const digits = toWhatsAppNumber(phone);
  return digits.length >= 8 && `phone:${digits}`;
};
const compact = (list) => [...new Set(list.filter(Boolean))];

const orderContact = (order) => ({
  name: order.shipping ? [order.shipping.name, order.shipping.lastName].filter(Boolean).join(" ") : order.customerName || "",
  email: order.shipping?.email || order.customerEmail || "",
  phone: order.shipping?.phone || order.customerPhone || "",
});

/* El teléfono solo identifica cuando no hay email: en una familia puede ser el mismo */
const orderKeys = (order) => {
  const { email, phone } = orderContact(order);
  return compact([order.userId && `user:${order.userId}`, order.customerId && `customer:${order.customerId}`, emailKey(email), !email && phoneKey(phone)]);
};

const millis = (value) => value?.toMillis?.() ?? 0;

export const buildCustomers = ({ users = [], customers = [], orders = [] }) => {
  const list = [];
  const byKey = new Map();
  const add = (entry, keys) => {
    const full = { phone: "", dni: "", address: "", email: "", type: "person", aliases: [], orders: [], ...entry, keys };
    list.push(full);
    keys.forEach((key) => { if (!byKey.has(key) || byKey.get(key).hiddenAt) byKey.set(key, full); });
    return full;
  };

  users.forEach((u) => add({
    ...u, id: `user:${u.id}`, userId: u.id, registered: true,
    name: u.displayName || [u.name, u.lastName].filter(Boolean).join(" ") || u.email || "Sin nombre",
  }, compact([`user:${u.id}`, emailKey(u.email), phoneKey(u.phone), ...(u.aliases || [])])));

  customers.filter((c) => !c.hiddenAt).forEach((c) => add(
    { ...c, id: `customer:${c.id}`, customerId: c.id },
    compact([`customer:${c.id}`, emailKey(c.email), phoneKey(c.phone), ...(c.aliases || [])]),
  ));
  customers.filter((c) => c.hiddenAt).forEach((c) => c.aliases.forEach((key) => {
    if (!byKey.has(key)) byKey.set(key, { hiddenAt: c.hiddenAt });
  }));

  orders.forEach((order) => {
    const keys = orderKeys(order);
    const found = keys.map((key) => byKey.get(key)).find(Boolean);
    if (found && !found.hiddenAt) { found.orders.push(order); return; }
    // Se eliminó de la lista: solo vuelve si compra después
    if (!keys.length || (found && millis(order.createdAt) <= found.hiddenAt)) return;

    const contact = orderContact(order);
    const s = order.shipping;
    add({
      ...contact,
      id: keys[0],
      name: contact.name || contact.email || "Sin nombre",
      dni: s?.dni || "",
      address: s?.shippingMethod === "delivery" ? [s.address, s.city].filter(Boolean).join(", ") : "",
      type: order.channel === "wholesale" ? "business" : "person",
      aliases: keys,
    }, keys).orders.push(order);
  });

  return list.map((c) => ({ ...c, paidOrders: c.orders.filter(isPaidOrder) }));
};
