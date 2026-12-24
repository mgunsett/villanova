/* Las órdenes nuevas guardan totals.total; las viejas, total */
export const getOrderTotal = (order = {}) => order.total || order.totals?.total || 0;

/* Una orden enviada también está cobrada */
export const isPaidOrder = (order = {}) => order.status === "approved" || order.status === "shipped";
