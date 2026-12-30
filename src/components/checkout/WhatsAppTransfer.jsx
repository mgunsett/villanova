import { useState } from "react";
import { Box, Button, VStack, Text, HStack } from "@chakra-ui/react";
import { MessageCircle } from "lucide-react";
import toast from "react-hot-toast";
import { chooseTransfer } from "../../services/api";
import { TRANSFER_DISCOUNT } from "../../utils/constants";
import { formatPrice } from "../../utils/formatters";
import { STORE_WHATSAPP } from "../../utils/phone";
import { buildWhatsAppMessage } from "../../utils/whatsappMessage";

const WhatsAppTransfer = ({ orderData, disabled, onConfirmed }) => {
  const [saving, setSaving] = useState(false);
  const shippingCost  = orderData?.shippingCost || 0;
  const subtotal      = orderData?.subtotal || 0;
  const discount      = subtotal - Math.round(subtotal * (1 - TRANSFER_DISCOUNT));
  const transferTotal = subtotal ? subtotal - discount + shippingCost : 0;

  const handleClick = async () => {
    if (disabled || !orderData) return;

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
      size: i.size || "-",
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
    onConfirmed?.();
  };

  return (
    <Box
      bg="brand.white"
      borderRadius="lg"
      border="0.5px solid rgba(160,120,90,0.15)"
      p={5}
    >
      <VStack spacing={3} align="stretch">
        <Text fontFamily="body" fontSize="sm" fontWeight={500} color="brand.dark">
          🏦 Transferencia bancaria
        </Text>
        <HStack justify="space-between">
          <Text fontFamily="body" fontSize="xs" color="brand.muted">
            10% de descuento en productos + envío al costo
          </Text>
          <Text fontFamily="body" fontSize="sm" fontWeight={600} color="brand.success">
            {formatPrice(transferTotal)}
          </Text>
        </HStack>

        <Button
          variant="whatsapp"
          size="lg"
          w="100%"
          py={7}
          fontSize="xs"
          letterSpacing="0.15em"
          leftIcon={<MessageCircle size={18} />}
          onClick={handleClick}
          isDisabled={disabled}
          isLoading={saving}
        >
          Coordinar por WhatsApp
        </Button>

        <Text fontFamily="body" fontSize="2xs" color="brand.muted" textAlign="center">
          Te enviaremos los datos de la cuenta para transferir
        </Text>
      </VStack>
    </Box>
  );
};

export default WhatsAppTransfer;
