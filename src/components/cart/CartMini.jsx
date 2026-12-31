import { Box, Flex, Image, Text } from "@chakra-ui/react";
import { getVariantLabel } from "../../utils/constants";
import { formatPrice } from "../../utils/formatters";
import { getProductPrice } from "../../utils/products";

// Producto en el resumen, sin controles.
const CartMini = ({ item }) => (
  <Flex as="li" align="center" gap={3} py={2}>
    <Image src={item.product.images?.[0]} alt="" w="56px" h="66px" objectFit="cover" borderRadius="md" bg="brand.sand" flexShrink={0} />
    <Box flex={1} minW={0}>
      <Text fontSize="16px" fontWeight={600} noOfLines={1}>{item.product.name}</Text>
      <Text fontSize="15px" opacity={0.8}>{getVariantLabel(item)}{item.quantity > 1 ? ` · ${item.quantity} unidades` : ""}</Text>
    </Box>
    <Text fontSize="16px" fontWeight={600} flexShrink={0}>{formatPrice(getProductPrice(item.product) * item.quantity)}</Text>
  </Flex>
);

export default CartMini;
