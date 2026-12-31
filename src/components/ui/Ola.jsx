import { Box } from "@chakra-ui/react";
import { keyframes } from "@emotion/react";

const pasar = keyframes`to { transform: translateX(-50%); }`;

// Borde de agua, bajo y lento, para el pie de una sección o, con "arriba", para el comienzo.
// Son dos tramos iguales: al correr la mitad, el dibujo se repite sin cortes.
const Ola = ({ color, alto, dur, fase = 0, arriba = false }) => (
  <Box aria-hidden position="absolute" left={0} right={0} {...(arriba ? { top: "-1px", transform: "scaleY(-1)" } : { bottom: "-1px" })} h={alto} overflow="hidden" pointerEvents="none">
    <Box as="svg" viewBox="0 0 2400 100" preserveAspectRatio="none" w={{ base: "400%", md: "200%" }} h="100%" display="block" color={color} animation={`${pasar} ${dur}s linear infinite`} sx={{ animationDelay: `-${fase}s`, "@media (prefers-reduced-motion: reduce)": { animation: "none" } }}>
      <path fill="currentColor" d="M0 50C200 0 400 0 600 50S1000 100 1200 50C1400 0 1600 0 1800 50S2200 100 2400 50V101H0Z" />
    </Box>
  </Box>
);

export default Ola;
