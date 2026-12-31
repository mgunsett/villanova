import { Box, Flex, Image, Text } from "@chakra-ui/react";
import { ArrowRight } from "lucide-react";
import ola from "../../assets/hero-ola.webp";
import Ola from "../ui/Ola";
import { boton, titulo, wa } from "../../utils/bloques";

// Franja a todo el ancho, con la ola de fondo y olas suaves en el borde de arriba.
const WholesaleBanner = () => (
  <Box as="section" aria-label="Venta por mayor" position="relative" overflow="hidden" bg="brand.deep" color="white" px={{ base: 4, md: 8 }} pt={{ base: "84px", md: "116px" }} pb={{ base: 12, md: 16 }}>
    <Image src={ola} alt="" loading="lazy" position="absolute" inset={0} w="100%" h="100%" objectFit="cover" objectPosition={{ base: "40% 50%", md: "50% 42%" }} />
    <Box aria-hidden position="absolute" inset={0} bg={{ base: "rgba(13,71,161,.8)", md: "linear-gradient(90deg, rgba(13,71,161,.95) 25%, rgba(13,71,161,.72) 60%, rgba(13,71,161,.5))" }} />
    <Ola arriba color="whiteAlpha.500" alto={{ base: "38px", md: "58px" }} dur={70} fase={20} />
    <Ola arriba color="white" alto={{ base: "24px", md: "36px" }} dur={55} />
    <Flex position="relative" direction={{ base: "column", lg: "row" }} align={{ lg: "center" }} justify="space-between" gap={{ base: 7, lg: 12 }} maxW="1300px" mx="auto">
      <Box>
        <Text {...titulo} fontSize={{ base: "46px", md: "68px", xl: "78px" }}>¿Tenés un local? <Box as="br" display={{ base: "none", md: "block" }} />Comprá por mayor</Text>
        <Text fontSize={{ base: "17px", md: "19px" }} lineHeight={1.55} maxW="46ch" mt={4}>Indumentaria surf y skate para revender en tu negocio. Escribinos y te contamos las condiciones.</Text>
      </Box>
      <Box {...wa("Hola! Tengo un local y quiero comprar por mayor.")} {...boton} flexShrink={0} bg="white" color="brand.deep" _hover={{ bg: "brand.sky", color: "brand.dark" }}>Consultar por mayor <ArrowRight size={21} aria-hidden /></Box>
    </Flex>
  </Box>
);
export default WholesaleBanner;
