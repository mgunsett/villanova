import { Box, Flex, Select, Text } from "@chakra-ui/react";

const ORDENES = [
  { value: "nuevo", label: "Lo más nuevo" },
  { value: "menor", label: "Menor precio" },
  { value: "mayor", label: "Mayor precio" },
];
const foco = { boxShadow: "0 0 0 3px var(--chakra-colors-brand-sky)" };

const Talles = ({ l }) => l.talles.length > 0 && (
  <Flex role="group" aria-label="Filtrar por talle" align="center" gap={2}>
    <Text fontSize="16px" fontWeight={600} mr={1} display={{ base: "none", sm: "block" }}>Talle</Text>
    {l.talles.map((t) => {
      const si = l.talle === t.key;
      return <Box as="button" type="button" key={t.key} aria-pressed={si} onClick={() => l.elegirTalle(t.key)} minW="46px" h="46px" px={3} borderRadius="md" border="2px solid" borderColor={si ? "brand.ocean" : "#C9D2DC"} bg={si ? "brand.ocean" : "transparent"} color={si ? "white" : "inherit"} fontSize="16px" fontWeight={700} transition="background .15s, border-color .15s" _hover={si ? {} : { borderColor: "brand.ocean" }} _focusVisible={foco}>{t.label}</Box>;
    })}
  </Flex>
);

const Orden = ({ l, ...props }) => (
  <Select aria-label="Ordenar" value={l.orden} onChange={(e) => l.setOrden(e.target.value)} h="46px" w="auto" minW="190px" fontSize="16px" fontWeight={600} borderWidth="2px" borderRadius="md" borderColor="#C9D2DC" bg="white" _hover={{ borderColor: "brand.ocean" }} _focusVisible={foco} sx={{ paddingInlineStart: "14px", color: "brand.dark", option: { color: "#0F0F0F", background: "#fff" } }} {...props}>
    {ORDENES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
  </Select>
);

// "l" es lo que devuelve useListado.
const Filtros = ({ l }) => (
  <Flex align="center" justify="space-between" wrap="wrap" gap={3} color="brand.dark" mb={{ base: 6, md: 8 }}>
    <Talles l={l} />
    <Orden l={l} flex={{ base: "1 1 100%", sm: "none" }} w={{ base: "100%", sm: "auto" }} />
  </Flex>
);

export default Filtros;
