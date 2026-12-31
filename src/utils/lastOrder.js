import { applyVariantEdits, buildInventoryPayload, DEFAULT_COLOR_KEY } from "./inventory";

const KEY = "vilanova:last-order";

/* Último pedido de este navegador: { orderId, token, items, reservedUntil, totals, shippingMethod } */
export const getLastOrder = () => {
  try {
    const order = JSON.parse(localStorage.getItem(KEY));
    return order?.orderId && order.token ? order : null;
  } catch {
    return null;
  }
};

export const saveLastOrder = ({ orderId, token, items, reservedUntil, totals, shippingMethod }) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ orderId, token, items, reservedUntil, totals, shippingMethod }));
  } catch {
    // Sin almacenamiento, el pedido sigue; solo no se puede consultar al volver del pago
  }
};

/* Productos del pedido con la misma forma que los del carrito */
export const getOrderLines = (order) => order.items.map((i) => ({
  ...i,
  key: `${i.productId}-${i.size}-${i.color}`,
  product: { id: i.productId, name: i.name, price: i.price, images: i.image ? [i.image] : [] },
}));

/* El pedido ya se compró: sus unidades dejan de contar como disponibles para este cliente */
export const settleLastOrder = () => {
  const order = getLastOrder();
  if (order) saveLastOrder({ ...order, reservedUntil: 0 });
};

/* Las unidades que reservó este mismo cliente le siguen disponibles si vuelve al carrito */
export const withOwnReservation = (product) => {
  const order = getLastOrder();
  if (!product || !order || !(order.reservedUntil > Date.now())) return product;

  const own = (order.items || []).filter((i) => i.productId === product.id);
  return own.reduce((current, item) => {
    const colorKey = item.color || DEFAULT_COLOR_KEY;
    const variantStock = applyVariantEdits(current.variantStock, current.colors);
    return {
      ...current,
      ...buildInventoryPayload({
        variantStock: applyVariantEdits(variantStock, current.colors, {
          [item.size]: { [colorKey]: (variantStock[item.size]?.[colorKey] || 0) + item.quantity },
        }),
        colors: current.colors,
      }),
    };
  }, product);
};
