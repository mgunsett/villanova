import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { createOrder } from "../services/api";
import { checkoutSchema } from "../utils/checkoutSchema";
import { TRANSFER_DISCOUNT } from "../utils/constants";
import { getLastOrder, saveLastOrder, settleLastOrder } from "../utils/lastOrder";
import { getShippingCost } from "../utils/shipping";

const VACIO = { shippingMethod: "local", name: "", lastName: "", dni: "", email: "", phone: "", address: "", city: "", province: "", zip: "" };
const hayMP = Boolean(import.meta.env.VITE_MERCADOPAGO_PUBLIC_KEY);

/* Datos, entrega y pago de la compra. Al confirmar se crea el pedido y se reserva el stock */
export const useCheckout = () => {
  const { items: enCarrito, subtotal: delCarrito, clearCart, refreshCart } = useCart();
  const { user, profile, completeProfile } = useAuth();
  const form = useForm({ resolver: zodResolver(checkoutSchema), defaultValues: VACIO });
  const [metodo, ciudad] = useWatch({ control: form.control, name: ["shippingMethod", "city"] });
  const [pago, setPago] = useState(hayMP ? "mp" : "transferencia");
  // Copia del pedido confirmado: no cambia aunque cambie el carrito
  const [pedido, setPedido] = useState(null);
  const [creando, setCreando] = useState(false);
  const ocupado = useRef(false);
  // Dirección del chat, cuando ya se eligió transferencia
  const [chat, setChat] = useState(null);

  // Los datos de la cuenta llegan después de abrir la página. No pisan lo que ya se escribió
  const { getValues, setValue } = form;
  useEffect(() => {
    const cuenta = { name: profile?.name, lastName: profile?.lastName, dni: profile?.dni, phone: profile?.phone, email: user?.email };
    Object.entries(cuenta).forEach(([campo, valor]) => { if (valor && !getValues(campo)) setValue(campo, String(valor), { shouldValidate: false }); });
  }, [user, profile, getValues, setValue]);

  const sinCiudad = metodo === "delivery" && (ciudad || "").trim().length < 2;
  const subtotal = pedido?.subtotal ?? delCarrito;
  const envio = pedido?.shippingCost ?? (sinCiudad ? 0 : getShippingCost(metodo, ciudad));
  const descuento = subtotal - Math.round(subtotal * (1 - TRANSFER_DISCOUNT));
  const total = subtotal + envio;
  const transferencia = total - descuento;

  const crear = async (datos) => {
    if (ocupado.current || !enCarrito.length) return;
    ocupado.current = true;
    setCreando(true);
    try {
      const creado = await createOrder({
        items: enCarrito.map((i) => ({ productId: i.product.id, size: i.size, color: i.color || null, quantity: i.quantity })),
        customer: datos,
        expectedTotal: delCarrito + getShippingCost(datos.shippingMethod, datos.city),
        previous: getLastOrder(),
      });
      saveLastOrder(creado);
      setPedido({ ...creado, ...creado.totals, payer: datos });
      completeProfile(datos).catch((err) => console.error("[Vilanova] No se guardaron los datos en la cuenta:", err));
    } catch (err) {
      console.error(err);
      toast.error(err.message);
      // Trae el precio y el stock vigentes para que el cliente vea qué cambió
      if (["OUT_OF_STOCK", "PRICE_CHANGED"].includes(err.code)) refreshCart();
    } finally {
      ocupado.current = false;
      setCreando(false);
    }
  };

  const items = pedido
    ? pedido.items.map((i) => ({ ...i, key: `${i.productId}-${i.size}-${i.color}`, product: { id: i.productId, name: i.name, price: i.price, images: i.image ? [i.image] : [] } }))
    : enCarrito;

  return {
    form, metodo, sinCiudad, items, subtotal, envio, descuento, total, transferencia, hayMP, pago, setPago, pedido, creando, chat,
    aPagar: pago === "transferencia" ? transferencia : total,
    confirmar: form.handleSubmit(crear),
    editar: () => setPedido(null),
    enviado: (url) => { settleLastOrder(); clearCart(); setChat(url); },
  };
};
