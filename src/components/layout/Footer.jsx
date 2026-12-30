import { Box, Flex, Grid, Image, Text } from "@chakra-ui/react";
import { Link as RouterLink } from "react-router-dom";
import { FaFacebookF, FaInstagram, FaTiktok, FaWhatsapp } from "react-icons/fa6";
import { LiaLaptopCodeSolid } from "react-icons/lia";
import { CATEGORIES } from "../../utils/categories";
import { SOCIAL_LINKS } from "../../utils/constants";
import { STORE_WHATSAPP } from "../../utils/phone";
import marca from "../../assets/logo_villanova.webp";
import logo from "../../assets/logo_vilanova2.svg";

const COLUMNAS = [
  { titulo: "Tienda", links: CATEGORIES.map((c) => ({ label: c.label, to: `/categoria/${c.slug}` })) },
  { titulo: "Información", links: [{ label: "¿Cómo comprar?", to: "/como-comprar" }, { label: "Mi cuenta", to: "/mi-cuenta" }] },
];

const REDES = [
  { nombre: "Instagram", href: SOCIAL_LINKS.instagram, Icono: FaInstagram },
  { nombre: "TikTok", href: SOCIAL_LINKS.tiktok, Icono: FaTiktok },
  { nombre: "Facebook", href: SOCIAL_LINKS.facebook, Icono: FaFacebookF },
  { nombre: "WhatsApp", href: `https://wa.me/${STORE_WHATSAPP}`, Icono: FaWhatsapp },
];

const foco = { boxShadow: "0 0 0 3px var(--chakra-colors-brand-sky)" };

const Enlace = (props) => <Box as={RouterLink} display="inline-flex" alignItems="center" minH="44px" fontSize="17px" borderRadius="sm" transition="color .2s" _hover={{ color: "brand.sky" }} _focusVisible={foco} {...props} />;

const Red = ({ red, ...props }) => (
  <Box as="a" href={red.href} target="_blank" rel="noopener noreferrer" aria-label={red.nombre} display="flex" alignItems="center" justifyContent="center" boxSize="48px" borderRadius="full" border="2px solid" borderColor="rgba(255,255,255,.35)" color="white" transition="background .2s, border-color .2s, color .2s" _hover={{ bg: "white", borderColor: "white", color: "brand.ocean" }} _focusVisible={foco} {...props}>
    <red.Icono size={21} />
  </Box>
);

const Firma = () => (
  <Box as="span" display="inline-flex" alignItems="center" gap={1}>
    Desarrollo web:{" "}
    <Box as="a" href="https://matiasgunsett.netlify.app/" target="_blank" rel="noopener noreferrer" display="inline-flex" alignItems="center" gap={1} minH="44px" fontWeight={600} color="#E8D5A3" _hover={{ textDecoration: "underline" }} _focusVisible={foco}>Matias Gunsett <LiaLaptopCodeSolid size={20} /></Box>
  </Box>
);

// El logo se usa como máscara, así queda de un solo color sobre el negro.
const LogoDeFondo = () => (
  <Box
    aria-hidden position="absolute" pointerEvents="none" bg="whiteAlpha.900" opacity={0.07} filter={{ base: "blur(2px)", md: "blur(3px)" }}
    right={{ base: "-32%", md: "-14%", lg: "-8%" }} bottom={{ base: "-6%", md: "-16%", lg: "-24%" }} w={{ base: "125%", md: "88%", lg: "min(68%, 960px)" }}
    sx={{ aspectRatio: "585 / 373", maskImage: `url(${marca})`, maskSize: "contain", maskRepeat: "no-repeat", maskPosition: "center", WebkitMaskImage: `url(${marca})`, WebkitMaskSize: "contain", WebkitMaskRepeat: "no-repeat", WebkitMaskPosition: "center" }}
  />
);

const Footer = () => (
  <Box as="footer" position="relative" overflow="hidden" bg="brand.dark" color="white" pt={{ base: 12, md: 16 }} pb={{ base: 28, xl: 14 }} px={{ base: 4, md: 8 }}>
    <LogoDeFondo />
    <Box position="relative" maxW="1300px" mx="auto">
      <Grid templateColumns={{ base: "1fr 1fr", md: "2fr 1fr 1fr" }} columnGap={6} rowGap={10}>
        <Box gridColumn={{ base: "1 / -1", md: "auto" }}>
          <Image src={logo} alt="Vilanova Surf & Skate" w={{ base: "110px", md: "130px" }} />
          <Text fontSize="17px" lineHeight={1.6} mt={4} maxW="34ch">Indumentaria surf y skate. Santa Fe, Argentina.</Text>
          <Flex gap={3} mt={5}>{REDES.map((r) => <Red key={r.nombre} red={r} />)}</Flex>
        </Box>
        {COLUMNAS.map((c) => (
          <Box key={c.titulo}>
            <Text as="h2" fontFamily="heading" fontWeight={400} fontSize={{ base: "28px", md: "32px" }} lineHeight={1} letterSpacing="0.02em" color="brand.sky" mb={2}>{c.titulo}</Text>
            <Box as="ul" listStyleType="none">{c.links.map((l) => <li key={l.to}><Enlace to={l.to}>{l.label}</Enlace></li>)}</Box>
          </Box>
        ))}
      </Grid>
      <Flex direction={{ base: "column", md: "row" }} align={{ md: "center" }} columnGap={8} borderTop="1px solid" borderColor="rgba(255,255,255,.18)" mt={{ base: 9, md: 12 }} pt={{ base: 4, md: 5 }} fontSize="15px" color="#C9D1DA">
        <Text>© {new Date().getFullYear()} Vilanova Surf & Skate. Todos los derechos reservados.</Text>
        <Firma />
      </Flex>
    </Box>
  </Box>
);

export default Footer;
