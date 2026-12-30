import { Box, Button, Flex, HStack, Image } from "@chakra-ui/react";
import { Link } from "react-router-dom";
import { useScrollPosition } from "../../hooks/useScrollPosition";
import { CATEGORIES } from "../../utils/categories";
import AuthModal from "../auth/AuthModal";
import logo from "../../assets/logo_villanova.webp";
import NavbarIconos from "./NavbarIconos";
import MenuMobile from "./MenuMobile";
import { useNavegacion } from "../../hooks/useNavegacion";

const enlace = {
  variant: "unstyled", display: "inline-flex", alignItems: "center", h: "44px", px: 1, position: "relative",
  fontSize: { base: "14px", xl: "15px" }, fontWeight: 600, letterSpacing: "normal", textTransform: "none", color: "inherit",
  _after: { content: '""', position: "absolute", left: 1, right: 1, bottom: "6px", h: "2px", bg: "currentColor", transform: "scaleX(0)", transformOrigin: "0 50%", transition: "transform .22s cubic-bezier(.23,1,.32,1)" },
  _hover: { _after: { transform: "scaleX(1)" } },
  _focusVisible: { outline: "3px solid", outlineColor: "brand.sky", outlineOffset: "2px" },
};

// Transparente sobre la foto del inicio; blanca al bajar y en el resto de las páginas.
const Navbar = () => {
  const nav = useNavegacion();
  const { scrolled } = useScrollPosition(60);
  const sobreFoto = nav.pathname === "/" && !scrolled;
  return (
    <>
      <Box as="header" position="fixed" top="34px" insetX={0} zIndex={1000} px={{ base: 4, md: 8, lg: 12 }} color={sobreFoto ? "white" : "brand.dark"} bg={sobreFoto ? "transparent" : "white"} boxShadow={sobreFoto ? "none" : "0 2px 20px rgba(13,71,161,.14)"} transition="background-color .25s ease, color .25s ease, box-shadow .25s ease">
        <Flex mx="auto" maxW="1400px" h={{ base: "66px", lg: "76px" }} display="grid" gridTemplateColumns={{ base: "1fr auto", lg: "1fr auto 1fr" }} alignItems="center">
          <HStack as="nav" aria-label="Categorías" spacing={{ lg: 4, xl: 6 }} display={{ base: "none", lg: "flex" }}>
            {CATEGORIES.map((c) => <Button key={c.slug} {...enlace} onClick={() => nav.irA(`/categoria/${c.slug}`)}>{c.label}</Button>)}
          </HStack>
          <Link to="/" aria-label="Vilanova, inicio"><Image src={logo} alt="Vilanova Surf & Skate" h={{ base: "46px", lg: "60px" }} w="auto" filter={sobreFoto ? "brightness(0) invert(1)" : "none"} /></Link>
          <HStack justify="flex-end" spacing={{ base: 0, lg: 3, xl: 5 }}>
            <Button {...enlace} display={{ base: "none", lg: "inline-flex" }} onClick={() => nav.irASeccion("about")}>Nosotros</Button>
            <Button {...enlace} display={{ base: "none", lg: "inline-flex" }} onClick={() => nav.irA("/como-comprar")}>¿Cómo comprar?</Button>
            <Button {...enlace} display={{ base: "none", lg: "inline-flex" }} onClick={() => nav.irASeccion("contacto")}>Contacto</Button>
            <NavbarIconos nav={nav} />
          </HStack>
        </Flex>
      </Box>
      <MenuMobile {...nav.menu} irA={nav.irA} irASeccion={nav.irASeccion} />
      <AuthModal isOpen={nav.ingreso.isOpen} onClose={nav.ingreso.onClose} />
    </>
  );
};

export default Navbar;
