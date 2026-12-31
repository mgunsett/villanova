import { Box, Flex, Text } from "@chakra-ui/react";
import { ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import { titulo } from "../../utils/bloques";
import { Principal } from "../ui/Botones";

const CarritoVacio = () => (
  <Flex direction="column" align="center" textAlign="center" py={{ base: 16, md: 24 }} px={4}>
    <Box color="brand.ocean"><ShoppingBag size={56} strokeWidth={1.3} aria-hidden /></Box>
    <Box {...titulo} as="h1" mt={4} fontSize="44px">Tu carrito está vacío</Box>
    <Text fontSize="17px" mt={2} mb={6}>Elegí un producto y sumalo para empezar.</Text>
    <Principal as={Link} to="/" w="auto">Ver productos</Principal>
  </Flex>
);

export default CarritoVacio;
