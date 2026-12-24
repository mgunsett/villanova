export const buildWhatsAppMessage = (items, subtotal, customerName = "", shippingInfo = null, { orderId = "", discount = 0 } = {}) => {
  let msg = `🏄 *Nuevo pedido VILLAANOVA*\n\n`;
  if (orderId) msg += `🧾 Orden #${orderId.slice(0, 8).toUpperCase()}\n`;
  if (customerName) msg += `👤 ${customerName}\n\n`;
  msg += `📦 *Detalle del pedido:*\n`;
  items.forEach((item) => {
    const price = item.product.salePrice || item.product.price;
    const colorText = item.color ? `, Color ${item.color}` : "";
    msg += `• ${item.product.name} (Talle ${item.size}${colorText}) x${item.quantity} — $${price * item.quantity}\n`;
  });

  const shippingCost = shippingInfo?.cost || 0;
  const total = subtotal - discount + shippingCost;

  msg += `\n💰 *Subtotal productos: $${subtotal}*\n`;
  if (discount > 0) msg += `💸 *Descuento por transferencia:* -$${discount}\n`;

  if (shippingInfo?.method === "local") {
    msg += `📍 *Entrega:* Retiro por local — GRATIS\n`;
  } else if (shippingInfo?.method === "delivery") {
    const label = shippingCost === 3000 ? "Envío cercano" : "Envío a domicilio";
    msg += `🚚 *${label} (${shippingInfo.city}):* $${shippingCost}\n`;
  }

  msg += `\n🛍️ *Total a abonar: $${total}*`;
  return encodeURIComponent(msg);
};
