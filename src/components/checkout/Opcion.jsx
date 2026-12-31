import { useId } from "react";
import { Box, Flex, Text } from "@chakra-ui/react";
import { LINEA } from "../../utils/bloques";

// Opción grande con radio real: se elige tocando toda la tarjeta o con el teclado.
const Opcion = ({ nombre, valor, elegido, onChange, icono: Icono, titulo: t, texto, derecha }) => {
  const si = valor === elegido;
  const id = useId();
  return (
    <Box border="2px solid" borderColor={si ? "brand.ocean" : LINEA} borderRadius="lg" bg={si ? "#EAF3FD" : "white"} color="brand.dark" transition="background-color .16s ease, border-color .16s ease" _focusWithin={{ boxShadow: "0 0 0 3px var(--chakra-colors-brand-sky)" }}>
      <Flex as="label" htmlFor={id} align="center" gap={4} p={4} cursor="pointer">
        <Box as="input" type="radio" id={id} name={nombre} value={valor} checked={si} onChange={() => onChange(valor)} boxSize="20px" flexShrink={0} sx={{ accentColor: "#1565C0" }} _focusVisible={{ outline: "none" }} />
        <Box flex={1} minW={0}><Flex align="center" gap={2} fontSize="17px" fontWeight={700}><Box as={Icono} boxSize="20px" color="brand.ocean" flexShrink={0} aria-hidden />{t}</Flex><Text fontSize="15px" mt={0.5}>{texto}</Text></Box>
        {derecha && <Text fontSize="17px" fontWeight={700} flexShrink={0}>{derecha}</Text>}
      </Flex>
    </Box>
  );
};

export default Opcion;
