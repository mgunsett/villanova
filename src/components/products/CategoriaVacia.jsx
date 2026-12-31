import { Box, Flex, Image, Text } from "@chakra-ui/react";
import { ArrowRight } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import { Link } from "react-router-dom";
import { boton, wa } from "../../utils/bloques";
import { CATEGORIES } from "../../utils/categories";
import { CATEGORY_PHOTOS } from "../../utils/categoryPhotos";

// Cuando una categoría todavía no tiene productos: se dice claro y se ofrece seguir por otro lado.
const CategoriaVacia = ({ cat }) => (
  <Box maxW="1300px" mx="auto" py={{ base: 6, md: 10 }}>
    <Box textAlign="center" maxW="620px" mx="auto">
      <Text as="h2" fontFamily="heading" fontWeight={400} fontSize={{ base: "40px", md: "60px" }} lineHeight={0.98} color="brand.dark">Pronto sumamos {cat.label.toLowerCase()}</Text>
      <Text fontSize={{ base: "17px", md: "18px" }} lineHeight={1.6} color="brand.muted" mt={4}>Por ahora no hay productos cargados en esta categoría. Escribinos y te contamos qué hay en el local.</Text>
      <Box {...wa(`Hola! Quería saber qué ${cat.label.toLowerCase()} tienen.`)} {...boton} mt={6} bg="brand.ocean" color="white" _hover={{ bg: "brand.deep" }}><FaWhatsapp size={22} /> Consultar por WhatsApp</Box>
    </Box>
    <Flex gap={{ base: 3, md: 5 }} mt={{ base: 10, md: 14 }} direction={{ base: "column", md: "row" }}>
      {CATEGORIES.filter((c) => c.slug !== cat.slug).map((c) => (
        <Box as={Link} key={c.slug} to={`/categoria/${c.slug}`} position="relative" flex={{ base: "none", md: 1 }} h={{ base: "120px", md: "240px" }} flexShrink={0} borderRadius="lg" overflow="hidden" _focusVisible={{ outline: "3px solid", outlineColor: "brand.sky", outlineOffset: "3px" }}>
          <Image src={CATEGORY_PHOTOS[c.slug]} alt="" w="100%" h="100%" objectFit="cover" objectPosition="50% 42%" />
          <Box position="absolute" inset={0} bgGradient="linear(to-t, rgba(0,0,0,.75), transparent 70%)" />
          <Flex position="absolute" left={4} right={4} bottom={3} align="center" justify="space-between" color="white"><Text fontFamily="heading" fontSize="34px" lineHeight={1}>{c.label}</Text><ArrowRight size={22} /></Flex>
        </Box>
      ))}
    </Flex>
  </Box>
);

export default CategoriaVacia;
