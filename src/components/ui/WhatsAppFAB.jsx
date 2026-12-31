import { Box, Text } from "@chakra-ui/react";
import { keyframes } from "@emotion/react";
import { FaWhatsapp } from "react-icons/fa6";
import { useLocation } from "react-router-dom";
import { STORE_WHATSAPP } from "../../utils/phone";

const entrada = keyframes`from { opacity: 0; transform: translateY(12px) scale(.95); } to { opacity: 1; transform: none; }`;

// Fijo abajo a la derecha en toda la tienda. En celular y en las páginas con panel azul muestra solo el ícono, para no tapar contenido.
const WhatsAppFAB = () => {
  const conTexto = !/^\/(carrito|como-comprar|pago-)/.test(useLocation().pathname);
  return (
    <Box
      as="a"
      href={`https://wa.me/${STORE_WHATSAPP}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribinos por WhatsApp"
      position="fixed"
      right={{ base: 4, md: 6 }}
      bottom={{ base: 4, md: 6 }}
      zIndex={999}
      display="flex"
      alignItems="center"
      justifyContent="center"
      gap={3}
      minW={{ base: "58px", md: conTexto ? 0 : "56px" }}
      h={{ base: "58px", md: "56px" }}
      px={{ base: 0, md: conTexto ? 6 : 0 }}
      borderRadius="full"
      bg="wa.green"
      color="brand.dark"
      boxShadow="0 8px 24px rgba(0,0,0,.22)"
      transition="transform .2s cubic-bezier(.23,1,.32,1), background .2s ease"
      animation={`${entrada} .35s cubic-bezier(.23,1,.32,1)`}
      sx={{ "@media (hover: hover)": { "&:hover": { transform: "translateY(-2px)", bg: "#3BE07A" } }, "@media (prefers-reduced-motion: reduce)": { animation: "none" } }}
      _active={{ transform: "scale(.97)" }}
      _focusVisible={{ boxShadow: "0 0 0 3px white, 0 0 0 6px var(--chakra-colors-brand-ocean)" }}
    >
      <FaWhatsapp size={30} />
      <Text as="span" display={{ base: "none", md: conTexto ? "block" : "none" }} fontSize="17px" fontWeight={700}>Escribinos</Text>
    </Box>
  );
};

export default WhatsAppFAB;
