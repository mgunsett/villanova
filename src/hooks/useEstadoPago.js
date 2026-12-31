import { useEffect, useState } from "react";
import { useCart } from "../context/CartContext";
import { syncOrder } from "../services/api";
import { getLastOrder, settleLastOrder } from "../utils/lastOrder";

const ATTEMPTS = 6;
const WAIT_MS = 2500;

/* Estado real del pedido, sin confiar en la dirección a la que volvió el cliente */
export const useEstadoPago = (failed) => {
  const { clearCart } = useCart();
  const [estado, setEstado] = useState("confirmando");
  const [pedido] = useState(getLastOrder);

  useEffect(() => {
    let cancelled = false;
    let timer;

    const check = async (attempt) => {
      let status = null;
      if (pedido) {
        try {
          status = await syncOrder(pedido);
        } catch (err) {
          console.error("No se pudo consultar el pedido:", err);
        }
      }
      if (cancelled) return;

      if (status?.paid || status?.mpStatus === "pending") {
        setEstado(status.paid ? "aprobado" : "pendiente");
        clearCart();
        settleLastOrder();
      } else if (failed) {
        setEstado("rechazado");
      } else if (pedido && attempt < ATTEMPTS) {
        timer = setTimeout(() => check(attempt + 1), WAIT_MS);
      } else {
        setEstado("sinConfirmar");
      }
    };

    check(1);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [failed, clearCart, pedido]);

  return { estado, pedido };
};
