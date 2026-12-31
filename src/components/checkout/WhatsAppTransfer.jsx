import { useState } from "react";
import { FaWhatsapp } from "react-icons/fa6";
import toast from "react-hot-toast";
import { chooseTransfer } from "../../services/api";
import { getSizeLabel, TRANSFER_DISCOUNT } from "../../utils/constants";
import { STORE_WHATSAPP } from "../../utils/phone";
import { buildWhatsAppMessage } from "../../utils/whatsappMessage";
import { Principal } from "../ui/Botones";

const WhatsAppTransfer = ({ orderData, onConfirmed }) => {
  const [saving, setSaving] = useState(false);
  const shippingCost  = orderData?.shippingCost || 0;
  const subtotal      = orderData?.subtotal || 0;
  const discount      = subtotal - Math.round(subtotal * (1 - TRANSFER_DISCOUNT));

  const handleClick = async () => {
    if (!orderData) return;

    // Se abre antes de esperar al servidor: si no, el navegador bloquea la ventana
    const chat = window.open("", "_blank");
    setSaving(true);
    try {
      await chooseTransfer(orderData);
    } catch (err) {
      chat?.close();
      toast.error(err.message);
      return;
    } finally {
      setSaving(false);
    }

    const items = orderData.items.map((i) => ({
      product: { name: i.name, salePrice: i.price, price: i.price },
      size: getSizeLabel(i.size) || "-",
      color: i.color || null,
      quantity: i.quantity,
    }));

    const shippingInfo = orderData.payer?.shippingMethod ? {
      method: orderData.payer.shippingMethod,
      city:   orderData.payer.city || "",
      cost:   shippingCost,
    } : null;

    const msg = buildWhatsAppMessage(items, orderData.subtotal, orderData.payer?.name, shippingInfo, {
      orderId: orderData.orderId,
      discount,
    });
    const url = `https://wa.me/${STORE_WHATSAPP}?text=${msg}`;
    if (chat) chat.location.href = url;
    else window.location.href = url;
    onConfirmed?.(url);
  };

  return (
    <Principal bg="wa.green" color="brand.dark" _hover={{ bg: "#3BE07A" }} leftIcon={<FaWhatsapp size={22} />} isLoading={saving} onClick={handleClick}>
      Pedir los datos por WhatsApp
    </Principal>
  );
};

export default WhatsAppTransfer;
