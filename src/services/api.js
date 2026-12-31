import { auth } from "./firebase/config";

/* Llama al backend. Si falla, lanza un Error con un mensaje para mostrar y su código */
const post = async (path, body = {}) => {
  const token = await auth.currentUser?.getIdToken();
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("No hay conexión con el servidor. Intentá de nuevo.");
  }

  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    throw Object.assign(new Error(data?.message || "Hubo un problema en el servidor. Intentá de nuevo."), {
      code: data?.code,
      detail: data?.detail,
    });
  }
  return data;
};

const orderPath = (orderId, action) => `/orders/${encodeURIComponent(orderId)}/${action}`;

export const createOrder = (data) => post("/orders", data);
export const createCheckout = ({ orderId, token }) => post(orderPath(orderId, "checkout"), { token });
export const chooseTransfer = ({ orderId, token }) => post(orderPath(orderId, "transfer"), { token });
export const syncOrder = ({ orderId, token }) => post(orderPath(orderId, "sync"), { token });
export const updateOrderStatus = (orderId, status) =>
  post(`/admin/orders/${encodeURIComponent(orderId)}/status`, { status });

/* Acciones del panel: ver netlify/functions/admin-panel.mjs */
export const panelAction = (action, data) => post(`/admin/panel/${action}`, data);
