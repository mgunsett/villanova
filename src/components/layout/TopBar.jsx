import { Box, Flex, HStack, Text } from "@chakra-ui/react";
import { keyframes } from "@emotion/react";
import { Tag, Truck, Zap } from "lucide-react";
import { useAviso } from "../../hooks/useAviso";

const AVISOS = [
  { icon: Truck, text: "Envíos a todo el país" },
  { icon: Tag, text: "10% off efectivo" },
  { icon: Zap, text: "Nueva colección disponible" },
];

const cinta = keyframes`from { transform: translateX(0); } to { transform: translateX(-50%); }`;
const entra = keyframes`from { transform: translateY(100%); opacity: 0; } to { transform: none; opacity: 1; }`;
const REPETIDOS = [...Array(6)].flatMap(() => AVISOS);

const Aviso = ({ item, ...props }) => (
  <HStack spacing={2} flexShrink={0} {...props}><item.icon size={15} strokeWidth={2} /><Text>{item.text}</Text></HStack>
);

// Misma cinta azul. En celular rota los tres avisos, de a uno.
const TopBar = () => {
  const i = useAviso(AVISOS.length);
  return (
    <Box position="fixed" top={0} insetX={0} zIndex={1001} h="34px" bg="brand.ocean" color="white" overflow="hidden" fontSize="13px" fontWeight={600} letterSpacing="0.05em" textTransform="uppercase">
      <Flex display={{ base: "none", md: "flex" }} aria-hidden h="100%" align="center" w="max-content" animation={`${cinta} 48s linear infinite`} _hover={{ animationPlayState: "paused" }} sx={{ "@media (prefers-reduced-motion: reduce)": { animation: "none" } }}>
        {REPETIDOS.map((item, n) => <Aviso key={n} item={item} px={9} />)}
      </Flex>
      <Flex display={{ base: "flex", md: "none" }} aria-hidden h="100%" align="center" justify="center" overflow="hidden">
        <Aviso key={i} item={AVISOS[i]} animation={`${entra} .35s cubic-bezier(.23,1,.32,1)`} sx={{ "@media (prefers-reduced-motion: reduce)": { animation: "none" } }} />
      </Flex>
      <Text position="absolute" w="1px" h="1px" overflow="hidden" sx={{ clipPath: "inset(50%)" }}>{AVISOS.map((a) => a.text).join(". ")}</Text>
    </Box>
  );
};

export default TopBar;
