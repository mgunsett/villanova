import { useId } from "react";
import { Box } from "@chakra-ui/react";
import { keyframes } from "@emotion/react";

const CANT = 32;
const correr = keyframes`from { transform: translateX(calc(var(--paso) * -1)); } to { transform: none; }`;

// Una sola línea continua de olas con cresta, cada una de 100 de ancho. Al no estar cortada en tramos, no quedan rayas entre ola y ola.
const olas = Array.from({ length: CANT }, (_, i) => {
  const p = (x, y) => `${i * 100 + x} ${y}`;
  return `C${p(26, 50)} ${p(26, 7)} ${p(62, 5)}C${p(75, 4)} ${p(86, 8)} ${p(91, 15)}C${p(77, 12)} ${p(64, 20)} ${p(65, 33)}C${p(66, 45)} ${p(80, 50)} ${p(100, 50)}`;
}).join("");
const FONDO = `M0 -2V50${olas}V-2Z`;
const AGUA = `M0 100V50${olas}V100Z`;

// Borde superior con olas; con "quietas" no se mueven. "color" es el de la sección de arriba; el celeste de las crestas se funde con el fondo.
const Crestas = ({ color, quietas = false }) => {
  const id = useId();
  return (
    <Box aria-hidden position="absolute" top="-1px" left={0} right={0} overflow="hidden" pointerEvents="none" sx={{ "--paso": { base: "84px", md: "128px" } }}>
      <Box as="svg" viewBox={`0 0 ${CANT * 100} 100`} display="block" maxW="none" w={`calc(var(--paso) * ${CANT})`} color={color} animation={quietas ? undefined : `${correr} 11s linear infinite`} sx={{ aspectRatio: `${CANT}`, "@media (prefers-reduced-motion: reduce)": { animation: "none" } }}>
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse"><stop offset="0.05" stopColor="#42A5F5" /><stop offset="0.5" stopColor="#42A5F5" stopOpacity="0.75" /><stop offset="1" stopColor="#1565C0" stopOpacity="0" /></linearGradient></defs>
        <path fill={`url(#${id})`} d={AGUA} />
        <path fill="currentColor" d={FONDO} />
      </Box>
    </Box>
  );
};
export default Crestas;
