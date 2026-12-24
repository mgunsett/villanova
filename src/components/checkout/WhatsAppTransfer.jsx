import { Box, Button, VStack, Text, HStack } from "@chakra-ui/react";
import { MessageCircle } from "lucide-react";
import { TRANSFER_DISCOUNT } from "../../utils/constants";
import { formatPrice } from "../../utils/formatters";
import { STORE_WHATSAPP } from "../../utils/phone";
import { buildWhatsAppMessage } from "../../utils/whatsappMessage";

const WhatsAppTransfer = ({ orderData, disabled }) => {
  const shippingCost  = orderData?.shippingCost || 0;
  const subtotal      = orderData?.subtotal || 0;
  const discount      = subtotal - Math.round(subtotal * (1 - TRANSFER_DISCOUNT));
  const transferTotal = subtotal ? subtotal - discount + shippingCost : 0;

  const handleClick = () => {
    if (disabled || !orderData) return;

    const items = orderData.items
      .filter((i) => i.productId !== "shipping")
      .map((i) => ({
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
    window.open(`https://wa.me/${STORE_WHATSAPP}?text=${msg}`, "_blank");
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
