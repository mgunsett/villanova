import { useEffect, useState } from "react";
import { Box } from "@chakra-ui/react";
import { ArrowUp } from "lucide-react";
import { useLocation } from "react-router-dom";

const ScrollToTop = () => {
  // En celular, el producto y el carrito usan ese lugar para la barra de compra.
  const enProducto = /^\/(producto|carrito)/.test(useLocation().pathname);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handler = () => setVisible(window.scrollY > 400);
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  if (!visible) return null;

  return (
    <Box
      as="button"
      type="button"
      aria-label="Volver arriba"
      position="fixed"
      bottom={6}
      left={{ base: 4, md: 6 }}
      w="44px"
      h="44px"
      borderRadius="full"
      bg="brand.dark"
      color="brand.white"
      display={{ base: enProducto ? "none" : "flex", lg: "flex" }}
      alignItems="center"
      justifyContent="center"
      cursor="pointer"
      zIndex={999}
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      _hover={{ bg: "brand.ocean", transform: "translateY(-2px)" }}
      transition="all 0.3s"
      boxShadow="lg"
    >
      <ArrowUp size={20} />
    </Box>
  );
};

export default ScrollToTop;
