import { Box, Flex, Text } from "@chakra-ui/react";

const Opciones = ({ titulo, opciones, valor, onChange }) => (
  <Box role="group" aria-label={titulo}>
    <Text fontSize="15px" fontWeight={600} color="brand.dark" mb={2}>{titulo}</Text>
    <Flex gap={2} wrap="wrap">
      {opciones.map((o) => {
        const activo = o.value === valor;
        return (
          <Box as="button" type="button" key={o.value} disabled={!o.hay} aria-pressed={activo} aria-label={o.hay ? o.label : `${o.label}, sin stock`} onClick={() => onChange(o.value)} minW="48px" h="48px" px={4} borderRadius="md" border="2px solid" borderColor={activo ? "brand.ocean" : "#C9D2DC"} bg={activo ? "brand.ocean" : "white"} color={activo ? "white" : "brand.dark"} fontSize="15px" fontWeight={700} transition="background-color .15s ease, border-color .15s ease" _hover={activo ? {} : { borderColor: "brand.ocean" }} _disabled={{ bg: "transparent", color: "brand.muted", borderStyle: "dashed", borderColor: "#C9D2DC", textDecoration: "line-through", cursor: "not-allowed" }} _focusVisible={{ outline: "3px solid", outlineColor: "brand.sky", outlineOffset: "2px" }}>{o.label}</Box>
        );
      })}
    </Flex>
  </Box>
);

export default Opciones;
