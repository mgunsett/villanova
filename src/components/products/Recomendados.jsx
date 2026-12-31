import { Box, SimpleGrid } from "@chakra-ui/react";
import { useRelatedProducts } from "../../hooks/useProducts";
import { titulo } from "../../utils/bloques";
import Crestas from "../ui/Crestas";
import Ola from "../ui/Ola";
import ProductCard from "./ProductCard";

// Otros productos de la misma categoría, con olitas quietas en el borde de arriba.
const Recomendados = ({ product, cat }) => {
  const { products } = useRelatedProducts(product.category, product.id);
  if (!products.length) return null;
  return (
    <Box as="section" aria-label={`También en ${cat.label}`} position="relative" overflow="hidden" bg="brand.deep" color="white" px={{ base: 4, md: 8 }} pt={{ base: "88px", md: "136px" }} pb={{ base: "72px", md: "110px" }}>
      <Crestas color="white" quietas />
      <Box position="relative" maxW="1300px" mx="auto">
        <Box as="h2" {...titulo} fontSize={{ base: "44px", md: "68px" }} mb={{ base: 6, md: 8 }}>También en {cat.label.toLowerCase()}</Box>
        <SimpleGrid columns={{ base: 2, md: 4 }} spacing={{ base: 3, md: 5 }}>
          {products.map((p) => <Box key={p.id} bg="white" borderRadius="xl" p={{ base: 2, md: 3 }}><ProductCard product={p} /></Box>)}
        </SimpleGrid>
      </Box>
      <Ola color="brand.dark" alto={{ base: "24px", md: "36px" }} dur={55} />
    </Box>
  );
};

export default Recomendados;
