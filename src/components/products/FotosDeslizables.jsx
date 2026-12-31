import { useRef, useState } from "react";
import { Box, Flex, Image, Text, usePrefersReducedMotion } from "@chakra-ui/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { foco } from "../../utils/bloques";

// Fotos en fila: se deslizan con el dedo o con las flechas, y un contador dice cuál se ve.
const FotosDeslizables = ({ fotos, alt, alto, ...props }) => {
  const ref = useRef(null);
  const quieto = usePrefersReducedMotion();
  const [n, setN] = useState(0);
  const ir = (i) => ref.current.scrollTo({ left: i * ref.current.clientWidth, behavior: quieto ? "auto" : "smooth" });
  const flecha = { as: "button", type: "button", position: "absolute", top: "50%", transform: "translateY(-50%)", boxSize: "46px", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "full", bg: "white", color: "brand.dark", transition: "opacity .2s", _disabled: { opacity: 0, pointerEvents: "none" }, _focusVisible: foco };
  return (
    <Box position="relative" bg="brand.sand" {...props}>
      <Flex ref={ref} tabIndex={0} aria-label="Fotos del producto" h={alto} overflowX="auto" overscrollBehaviorX="contain" onScroll={(e) => setN(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} sx={{ scrollSnapType: "x mandatory", scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }} _focusVisible={foco}>
        {fotos.map((f, i) => <Image key={f} src={f} alt={i ? `${alt}, foto ${i + 1}` : alt} flex="0 0 100%" w="100%" h="100%" objectFit="cover" sx={{ scrollSnapAlign: "start" }} />)}
      </Flex>
      {fotos.length > 1 && (
        <>
          <Box {...flecha} left={3} aria-label="Foto anterior" disabled={n === 0} onClick={() => ir(n - 1)}><ChevronLeft size={24} /></Box>
          <Box {...flecha} right={3} aria-label="Foto siguiente" disabled={n === fotos.length - 1} onClick={() => ir(n + 1)}><ChevronRight size={24} /></Box>
          <Text position="absolute" left={3} bottom={3} px={3} py={1} borderRadius="full" bg="rgba(15,15,15,.75)" color="white" fontSize="15px" fontWeight={600}>{n + 1} de {fotos.length}</Text>
        </>
      )}
    </Box>
  );
};

export default FotosDeslizables;
