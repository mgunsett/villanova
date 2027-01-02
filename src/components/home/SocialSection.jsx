import { Box, Flex, Grid, Image, Text } from "@chakra-ui/react";
import { FaInstagram } from "react-icons/fa6";
import { useEntrada } from "../../hooks/useEntrada";
import { SOCIAL_LINKS } from "../../utils/constants";
import foto1 from "../../assets/instagram-1.webp";
import foto2 from "../../assets/instagram-2.webp";
import foto3 from "../../assets/instagram-3.webp";
import foto4 from "../../assets/instagram-4.webp";
import foto5 from "../../assets/instagram-5.webp";

// Publicaciones de Instagram, de la principal a la última. Cada foto abre la suya.
const FOTOS = [
  { src: foto1, post: "Dhk_q6KGaRv", alt: "Remeras Billabong en blanco, negro, verde y gris", pos: "50% 60%" },
  { src: foto2, post: "DhfpWMTpRbl", alt: "Cintos Billabong", pos: "50% 45%" },
  { src: foto3, post: "DhAxIpRDSC6", alt: "Musculosas Rip Curl en verde claro, azul y negro", pos: "50% 35%" },
  { src: foto4, post: "DgvEh0ppX62", alt: "Remeras Hang Loose en cinco colores", pos: "50% 40%" },
  { src: foto5, post: "DfUmeNmEUx8", alt: "Musculosas Quiksilver en blanco, azul oscuro, azul y verde", pos: "50% 50%" },
];
// "https://www.instagram.com/vilanova.sf/" => "@vilanova.sf"
const usuario = `@${SOCIAL_LINKS.instagram.split("/").filter(Boolean).pop()}`;
const enlace = { as: "a", href: SOCIAL_LINKS.instagram, target: "_blank", rel: "noopener noreferrer" };
const foco = { boxShadow: "0 0 0 3px var(--chakra-colors-brand-sky)" };

const Foto = ({ foto, ...props }) => (
  <Box data-entra {...props}>
    <Box {...enlace} href={`https://www.instagram.com/p/${foto.post}/?img_index=1`} role="group" display="block" position="relative" h="100%" borderRadius="lg" overflow="hidden" _focusVisible={{ outline: "3px solid", outlineColor: "brand.sky", outlineOffset: "3px" }}>
      <Image src={foto.src} alt={`${foto.alt}. Ver en Instagram`} w="100%" h="100%" objectFit="cover" objectPosition={foto.pos} loading="lazy" />
      <Flex position="absolute" inset={0} align="center" justify="center" bg="rgba(13,71,161,.72)" color="white" opacity={0} transition="opacity .2s ease" sx={{ "@media (hover: hover)": { "[role=group]:hover &": { opacity: 1 } } }}><FaInstagram size={34} /></Flex>
    </Box>
  </Box>
);

// Encabezado de perfil y grilla con una foto grande y cuatro chicas.
const SocialSection = () => {
  const ref = useEntrada(true);
  return (
    <Box id="contacto" as="section" aria-label="Redes y contacto" ref={ref} bg="brand.light" py={{ base: 14, md: 20 }} px={{ base: 4, md: 8 }}>
      <Box maxW="1300px" mx="auto">
        <Flex align="center" justify="space-between" gap={3} mb={{ base: 5, md: 7 }}>
          <Flex align="center" gap={{ base: 3, md: 4 }} minW={0}>
            <Box p="3px" borderRadius="full" flexShrink={0} bg="linear-gradient(45deg, #F58529, #DD2A7B 50%, #8134AF 80%, #515BD4)">
              <Flex align="center" justify="center" boxSize={{ base: "48px", md: "66px" }} borderRadius="full" bg="brand.light" color="brand.dark" fontSize={{ base: "23px", md: "31px" }}><FaInstagram /></Flex>
            </Box>
            <Box minW={0}>
              <Text as="h2" fontFamily="heading" fontWeight={400} fontSize={{ base: "38px", md: "60px" }} lineHeight={0.95} letterSpacing="0.02em" color="brand.dark">Instagram</Text>
              <Text fontSize={{ base: "16px", md: "18px" }} color="brand.muted">{usuario}</Text>
            </Box>
          </Flex>
          <Flex {...enlace} align="center" gap={2} h={{ base: "44px", md: "54px" }} px={{ base: 4, md: 7 }} flexShrink={0} border="2px solid" borderColor="brand.ocean" borderRadius="md" color="brand.ocean" fontSize="16px" fontWeight={700} transition="background .2s, color .2s, transform .16s" _hover={{ bg: "brand.ocean", color: "white" }} _active={{ transform: "scale(.98)" }} _focusVisible={foco}>
            <Box as={FaInstagram} boxSize="20px" display={{ base: "none", md: "block" }} /> Ver perfil
          </Flex>
        </Flex>

        <Grid templateColumns={{ base: "1fr 1fr", md: "repeat(4, 1fr)" }} gap={2}>
          {FOTOS.map((f, i) => (
            <Foto key={f.post} foto={f} gridColumn={i ? undefined : "span 2"} gridRow={i ? undefined : { md: "span 2" }} minH={0} sx={{ aspectRatio: "1" }} />
          ))}
        </Grid>
      </Box>
    </Box>
  );
};

export default SocialSection;
