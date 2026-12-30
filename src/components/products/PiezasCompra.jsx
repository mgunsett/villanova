import { Box, Button, HStack, Text } from "@chakra-ui/react";
import { RotateCcw, ShoppingBag, Truck } from "lucide-react";
import { formatPrice } from "../../utils/formatters";

export const Precio = ({ product }) => {
  const oferta = product.salePrice && product.salePrice < product.price;
  return (
    <HStack spacing={3} align="center" flexWrap="wrap">
      <Text fontWeight={700} fontSize={{ base: "30px", md: "36px" }} lineHeight={1.1} color="brand.ocean">{formatPrice(product.salePrice || product.price)}</Text>
      {oferta && <Text as="s" fontSize="18px" color="brand.muted">{formatPrice(product.price)}</Text>}
      {oferta && <Text bg="brand.ocean" color="white" px={2.5} py={0.5} borderRadius="md" fontSize="14px" fontWeight={700}>{Math.round((1 - product.salePrice / product.price) * 100)}% off</Text>}
    </HStack>
  );
};

export const BotonComprar = ({ compra, ...props }) => (
  <Box {...props}>
    <Button w="100%" h="56px" px={8} bg="brand.ocean" color="white" fontSize="17px" fontWeight={700} letterSpacing="normal" textTransform="none" borderRadius="md" leftIcon={<ShoppingBag size={20} />} isDisabled={compra.agotado} transition="transform .16s cubic-bezier(.23,1,.32,1), background-color .16s ease" _hover={{ bg: "brand.deep" }} _active={{ transform: "scale(.98)" }} _focusVisible={{ boxShadow: "0 0 0 3px var(--chakra-colors-brand-sky)" }} onClick={compra.comprar}>{compra.agotado ? "Sin stock" : "Agregar al carrito"}</Button>
    <Text role="status" minH="22px" mt={2} fontSize="15px" fontWeight={600} color={compra.aviso ? "#B42318" : "brand.dark"}>{compra.aviso || compra.stock}</Text>
  </Box>
);

export const Garantias = (props) => (
  <HStack spacing={6} rowGap={2} flexWrap="wrap" fontSize="15px" color="brand.dark" {...props}>
    <HStack spacing={2}><Truck size={18} color="var(--chakra-colors-brand-ocean)" /><Text>Envíos a todo el país</Text></HStack>
    <HStack spacing={2}><RotateCcw size={18} color="var(--chakra-colors-brand-ocean)" /><Text>Cambios disponibles</Text></HStack>
  </HStack>
);
