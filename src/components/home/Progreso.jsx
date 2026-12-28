import { Box } from "@chakra-ui/react";
import { keyframes } from "@emotion/react";
import { DURACION } from "./heroSlides";

const llenar = keyframes`from { transform: scaleX(0); } to { transform: scaleX(1); }`;

const Progreso = ({ activo, detenido, quieto, alTerminar }) => (
  <Box h="3px" w="100%" bg="rgba(255,255,255,0.38)" borderRadius="full" overflow="hidden">
    {activo && (
      <Box
        h="100%"
        bg="white"
        transformOrigin="0 50%"
        animation={quieto ? "none" : `${llenar} ${DURACION}ms linear forwards`}
        sx={{ animationPlayState: detenido ? "paused" : "running" }}
        onAnimationEnd={alTerminar}
      />
    )}
  </Box>
);

export default Progreso;
