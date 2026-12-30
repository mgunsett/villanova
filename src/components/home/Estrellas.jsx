import { Box, Flex } from "@chakra-ui/react";
import { Star } from "lucide-react";

const Fila = ({ size, ...props }) => <Flex gap="3px" w="max-content" {...props}>{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={size} fill="currentColor" strokeWidth={0} />)}</Flex>;

// Admite medias estrellas: la fila llena se recorta según el puntaje.
const Estrellas = ({ valor, size = 20, vacias = "brand.sand" }) => (
  <Box role="img" aria-label={`${String(valor).replace(".", ",")} de 5 estrellas`} position="relative" w="max-content">
    <Fila size={size} color={vacias} />
    <Fila size={size} color="#F59E0B" position="absolute" inset={0} sx={{ clipPath: `inset(0 ${100 - valor * 20}% 0 0)` }} />
  </Box>
);

export default Estrellas;
