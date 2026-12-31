import { Box, Flex, Image, Text } from "@chakra-ui/react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { foco, LINEA } from "../../utils/bloques";
import { getVariantLabel } from "../../utils/constants";
import { formatPrice } from "../../utils/formatters";
import { getProductPrice } from "../../utils/products";

// Producto del carrito, con cantidad y eliminar.
const CartItem = ({ item }) => {
  const { updateQuantity, removeItem, getItemMaxQuantity } = useCart();
  const tope = item.quantity >= getItemMaxQuantity(item);
  const mas = { as: "button", type: "button", boxSize: "44px", display: "grid", placeItems: "center", borderRadius: "md", _hover: { color: "brand.ocean" }, _disabled: { opacity: 0.3, pointerEvents: "none" }, _focusVisible: foco };
  return (
    <Flex as="li" gap={{ base: 3, md: 6 }} py={{ base: 4, md: 5 }} borderBottom="1px solid" borderColor="brand.sand" _last={{ borderBottom: 0 }}>
      <Image src={item.product.images?.[0]} alt="" w={{ base: "88px", md: "124px" }} h={{ base: "108px", md: "148px" }} objectFit="cover" borderRadius="lg" bg="brand.sand" flexShrink={0} />
      <Flex direction="column" flex={1} minW={0}>
        <Flex justify="space-between" gap={2}>
          <Box minW={0}>
            <Text as={Link} to={`/producto/${item.product.id}`} display="block" fontSize={{ base: "16px", md: "19px" }} fontWeight={600} lineHeight={1.3} _hover={{ color: "brand.ocean" }} _focusVisible={foco} sx={{ "&::first-letter": { textTransform: "uppercase" } }}>{item.product.name}</Text>
            <Text fontSize="15px" color="brand.muted" mt={0.5}>{getVariantLabel(item)}</Text>
          </Box>
          <Box {...mas} mt="-10px" mr="-10px" color="brand.muted" _hover={{ color: "#B42318" }} flexShrink={0} aria-label={`Quitar ${item.product.name}, ${getVariantLabel(item)}`} onClick={() => removeItem(item.key)}><Trash2 size={20} /></Box>
        </Flex>
        <Flex mt="auto" align="center" justify="space-between" gap={2} wrap="wrap">
          <Flex align="center" border="2px solid" borderColor={LINEA} borderRadius="md" role="group" aria-label="Cantidad">
            <Box {...mas} aria-label="Restar uno" disabled={item.quantity === 1} onClick={() => updateQuantity(item.key, item.quantity - 1)}><Minus size={18} /></Box>
            <Text minW="26px" textAlign="center" fontSize="16px" fontWeight={700} aria-live="polite">{item.quantity}</Text>
            <Box {...mas} aria-label="Sumar uno" disabled={tope} onClick={() => updateQuantity(item.key, item.quantity + 1)}><Plus size={18} /></Box>
          </Flex>
          <Text fontSize={{ base: "18px", md: "22px" }} fontWeight={700}>{formatPrice(getProductPrice(item.product) * item.quantity)}</Text>
        </Flex>
        {tope && <Text fontSize="14px" color="brand.muted" mt={1}>No quedan más unidades</Text>}
      </Flex>
    </Flex>
  );
};

export default CartItem;
