import { useState } from "react";
import { Box, Flex, Grid, Image, Spinner, Text, VStack } from "@chakra-ui/react";
import { useProducts } from "../../hooks/useProducts";
import { useEntrada } from "../../hooks/useEntrada";
import Opciones from "../products/Opciones";
import { BotonComprar, Garantias, Precio } from "../products/PiezasCompra";
import { useCompra } from "../../hooks/useCompra";

// Mismo esquema de hoy: fotos a la izquierda, compra a la derecha. Las fotos chicas cambian la grande.
const FeaturedProduct = () => {
  const { products, loading } = useProducts({ featured: true, limit: 1 });
  const product = products[0];
  const [foto, setFoto] = useState(0);
  const compra = useCompra(product);
  const ref = useEntrada(Boolean(product));
  if (loading) return <Flex py={{ base: 14, md: 20 }} justify="center" bg="brand.light"><Spinner size="lg" color="brand.ocean" thickness="3px" /></Flex>;
  if (!product) return null;
  const fotos = (product.images || []).slice(0, 4);

  return (
    <Box as="section" aria-label="Producto destacado" ref={ref} bg="brand.light" py={{ base: 14, md: 20 }} px={{ base: 4, md: 8 }}>
      <Grid templateColumns={{ base: "1fr", lg: "1.15fr 1fr" }} gap={{ base: 8, lg: 14 }} maxW="1300px" mx="auto" alignItems="center">
        <Flex data-entra gap={3} direction={{ base: "column", md: "row-reverse" }}>
          <Box position="relative" flex={{ base: "none", md: 1 }} h={{ base: "440px", md: "640px" }} flexShrink={0} minW={0} borderRadius="lg" overflow="hidden" bg="brand.sand">
            {fotos.map((f, i) => <Image key={f} src={f} alt={i === foto ? product.name : ""} position="absolute" inset={0} w="100%" h="100%" objectFit="cover" opacity={i === foto ? 1 : 0} transition="opacity .25s ease" />)}
          </Box>
          {fotos.length > 1 && (
            <Flex direction={{ base: "row", md: "column" }} gap={3} w={{ md: "104px" }} flexShrink={0}>
              {fotos.map((f, i) => (
                <Box as="button" type="button" key={f} aria-label={`Ver foto ${i + 1}`} aria-pressed={i === foto} onClick={() => setFoto(i)} w={{ base: "84px", md: "104px" }} h={{ base: "100px", md: "128px" }} borderRadius="md" overflow="hidden" boxShadow={i === foto ? "0 0 0 3px var(--chakra-colors-brand-ocean)" : "none"} _focusVisible={{ outline: "3px solid", outlineColor: "brand.sky", outlineOffset: "4px" }}>
                  <Image src={f} alt="" w="100%" h="100%" objectFit="cover" />
                </Box>
              ))}
            </Flex>
          )}
        </Flex>

        <VStack data-entra align="stretch" spacing={6}>
          <Box>
            <Text fontSize="16px" fontWeight={600} color="brand.ocean">Producto destacado</Text>
            <Text as="h2" fontFamily="heading" fontSize={{ base: "50px", md: "72px" }} lineHeight={0.92} color="brand.dark" mt={2}>{product.name}</Text>
          </Box>
          <Precio product={product} />
          <Opciones titulo="Talle" opciones={compra.talles} valor={compra.talle} onChange={compra.elegirTalle} />
          {compra.colores.length > 0 && <Opciones titulo="Color" opciones={compra.colores} valor={compra.color} onChange={compra.elegirColor} />}
          <BotonComprar compra={compra} />
          <Garantias />
        </VStack>
      </Grid>
    </Box>
  );
};

export default FeaturedProduct;
