import { Box, Flex, Grid, Image, Text } from "@chakra-ui/react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useEntrada } from "../../hooks/useEntrada";
import { CATEGORIES } from "../../utils/categories";
import accesorios from "../../assets/section_accesorios.jpg";
import camperas from "../../assets/section_buzo.jpg";
import pantalones from "../../assets/section_pants.jpg";
import remeras from "../../assets/section_remeras.jpg";

const FOTOS = { remeras, pantalones, camperas, accesorios };
// En las franjas de celular, el encuadre que deja ver la prenda.
const ENCUADRE = { remeras: "50% 58%", pantalones: "50% 47%", camperas: "50% 32%", accesorios: "50% 38%" };

// Cuatro fotos en fila en compu, de a dos en tablet y en franjas una debajo de la otra en celular.
const CategoryBanner = () => {
  const ref = useEntrada(true);
  return (
    <Box as="section" aria-label="Categorías" ref={ref} bg="brand.dark" py={{ base: 14, md: 20 }} px={{ base: 4, md: 8 }}>
      <Box textAlign="center" mb={{ base: 7, md: 10 }}>
        <Text fontSize={{ base: "14px", md: "16px" }} fontWeight={700} letterSpacing={{ base: "0.12em", md: "0.2em" }} textTransform="uppercase" color="brand.sky">Colecciones</Text>
        <Text as="h2" fontFamily="heading" fontWeight={400} fontSize={{ base: "clamp(32px, 10vw, 44px)", md: "64px" }} lineHeight={0.95} letterSpacing="0.02em" color="white" mt={3}>Explorá por categoría</Text>
      </Box>
      <Grid templateColumns={{ base: "1fr", md: "1fr 1fr", lg: "repeat(4, 1fr)" }} gap={{ base: 3, md: 5 }} maxW="1300px" mx="auto">
        {CATEGORIES.map((cat) => (
          <Box key={cat.slug} data-entra>
            <Box as={Link} to={`/categoria/${cat.slug}`} role="group" display="block" position="relative" h={{ base: "150px", md: "420px", xl: "460px" }} borderRadius="lg" overflow="hidden" _focusVisible={{ outline: "3px solid", outlineColor: "brand.sky", outlineOffset: "3px" }}>
              <Image src={FOTOS[cat.slug]} alt="" w="100%" h="100%" objectFit="cover" objectPosition={{ base: ENCUADRE[cat.slug], md: "50% 50%" }} loading="lazy" transition="transform .6s cubic-bezier(.23,1,.32,1)" sx={{ "@media (hover: hover) and (prefers-reduced-motion: no-preference)": { "[role=group]:hover &": { transform: "scale(1.05)" } } }} />
              <Box position="absolute" inset={0} bgGradient="linear(to-t, rgba(0,0,0,.8) 0%, transparent 55%)" />
              <Flex position="absolute" left={{ base: 4, md: 5 }} right={{ base: 3, md: 5 }} bottom={{ base: 3, md: 5 }} align="center" justify="space-between" color="white">
                <Text as="h3" fontFamily="heading" fontWeight={400} fontSize={{ base: "32px", md: "38px" }} lineHeight={1} letterSpacing="0.02em">{cat.label}</Text>
                <Flex align="center" justify="center" boxSize={{ base: "36px", md: "44px" }} flexShrink={0} borderRadius="full" bg="white" color="brand.ocean" transition="background .2s, color .2s" _groupHover={{ bg: "brand.ocean", color: "white" }}><ArrowRight size={20} /></Flex>
              </Flex>
            </Box>
          </Box>
        ))}
      </Grid>
    </Box>
  );
};

export default CategoryBanner;
