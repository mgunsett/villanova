import { Box, Flex, SimpleGrid, Spinner, Text } from "@chakra-ui/react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { CATEGORIES } from "../../utils/categories";
import ProductCard from "./ProductCard";
import { useEntrada } from "../../hooks/useEntrada";

// Ocupa los lugares que sobran en la última fila; si no sobra ninguno, no aparece.
const lugares = (total, columnas) => (columnas - (total % columnas)) % columnas;

const SeguirMirando = ({ total }) => {
  const [c2, c3, c4] = [2, 3, 4].map((c) => lugares(total, c));
  const span = (n) => (n ? `span ${n}` : "auto");
  return (
    <Flex data-entra direction="column" justify="flex-end" borderRadius="lg" bg="brand.ocean" color="white" p={{ base: 4, md: 6 }} minH={{ base: "240px", md: "300px" }} display={{ base: c2 ? "flex" : "none", md: c3 ? "flex" : "none", lg: c4 ? "flex" : "none" }} gridColumn={{ base: span(c2), md: span(c3), lg: span(c4) }}>
      <Text fontFamily="heading" fontSize={{ base: "30px", md: "42px" }} lineHeight={0.95} mb={{ base: 2, md: 4 }}>Seguí mirando</Text>
      {CATEGORIES.map((c) => (
        <Flex as={Link} key={c.slug} to={`/categoria/${c.slug}`} align="center" justify="space-between" minH={{ base: "40px", md: "46px" }} fontSize={{ base: "15px", md: "17px" }} fontWeight={600} borderTop="1px solid rgba(255,255,255,.35)" _hover={{ textDecoration: "underline" }} _focusVisible={{ outline: "3px solid white" }}>{c.label}<ArrowRight size={17} /></Flex>
      ))}
    </Flex>
  );
};

const ProductGrid = ({ products = [], loading, onProductClick, title, subtitle, seguirMirando = false }) => {
  const ref = useEntrada(!loading && products.length > 0);
  if (loading) return <Flex py={20} justify="center"><Spinner size="lg" color="brand.ocean" thickness="3px" /></Flex>;
  return (
    <Box as="section" ref={ref} bg="brand.light" py={{ base: 14, md: 20 }} px={{ base: 4, md: 8 }}>
      <Box maxW="1300px" mx="auto">
        {(title || subtitle) && <Box textAlign="center" mb={{ base: 7, md: 10 }}>
          <Text as="h2" fontFamily="heading" fontSize={{ base: "46px", md: "68px" }} lineHeight={1} color="brand.dark">{title}</Text>
          {subtitle && <Text mt={1} fontSize={{ base: "16px", md: "18px" }} fontWeight={500} color="brand.ocean">{subtitle}</Text>}
        </Box>}
        <SimpleGrid columns={{ base: 2, md: 3, lg: 4 }} columnGap={{ base: 4, md: 6, lg: 8 }} rowGap={{ base: 6, md: 8 }}>
          {products.map((p) => <Box key={p.id} data-entra><ProductCard product={p} onClick={() => onProductClick(p)} /></Box>)}
          {seguirMirando && products.length > 0 && <SeguirMirando total={products.length} />}
        </SimpleGrid>
        {products.length === 0 && <Text py={20} textAlign="center" fontFamily="heading" fontSize="2xl" color="brand.muted">No hay productos disponibles</Text>}
      </Box>
    </Box>
  );
};

export default ProductGrid;
