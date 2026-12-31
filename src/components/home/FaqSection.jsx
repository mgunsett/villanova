import { Accordion, AccordionButton, AccordionItem, AccordionPanel, Box, Grid, Text } from "@chakra-ui/react";
import { Plus } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import { useEntrada } from "../../hooks/useEntrada";
import { boton, titulo, wa } from "../../utils/bloques";
import { SHIPPING_COSTS, TRANSFER_DISCOUNT } from "../../utils/constants";
import { formatPrice } from "../../utils/formatters";

// Los costos de envío salen de constants.js, así siempre coinciden con el checkout.
const PREGUNTAS = [
  { p: "¿Hacen envíos?", r: `Sí, a todo el país por correo y transporte. A Santa Fe, Santo Tomé, Rincón y Colastiné cuesta ${formatPrice(SHIPPING_COSTS.nearby)}, y al resto del país ${formatPrice(SHIPPING_COSTS.far)}. Cuando se confirma el pago, coordinamos la entrega por WhatsApp.` },
  { p: "¿Puedo retirar en el local?", r: "Sí, y es gratis. Preparamos el pedido en 24 a 48 horas hábiles y te escribimos por WhatsApp para acordar día y horario." },
  { p: "¿Cómo puedo pagar?", r: `Con todas las tarjetas a través de Mercado Pago, en 3 cuotas sin interés. Si pagás por transferencia, tenés ${TRANSFER_DISCOUNT * 100}% de descuento.` },
  { p: "¿Cómo sé cuál es mi talle?", r: "Trabajamos del S al XL. Si dudás entre dos talles, escribinos antes de comprar y te ayudamos a elegir según la prenda." },
  { p: "¿Puedo cambiar una prenda?", r: "Sí. Escribinos por WhatsApp con tu número de pedido y coordinamos el cambio por otro talle o producto." },
];

const consulta = { ...wa("Hola! Tengo una consulta sobre la tienda."), ...boton };

// Preguntas que se abren al tocarlas. Queda una sola abierta por vez.
const Lista = () => (
  <Accordion defaultIndex={0} allowToggle borderColor="brand.sand">
    {PREGUNTAS.map(({ p, r }) => (
      <AccordionItem key={p} data-entra borderTopWidth="1px" borderColor="brand.sand" _last={{ borderBottomWidth: "1px" }}>
        {({ isExpanded }) => (
          <>
            <h3>
              <AccordionButton px={0} py={{ base: 4, md: 5 }} minH="60px" gap={4} color="brand.dark" _hover={{ color: "brand.ocean" }} _focusVisible={{ boxShadow: "0 0 0 3px var(--chakra-colors-brand-sky)", borderRadius: "md" }}>
                <Text as="span" flex={1} textAlign="left" fontSize={{ base: "18px", md: "21px" }} fontWeight={700} lineHeight={1.3}>{p}</Text>
                <Box as={Plus} boxSize="26px" flexShrink={0} color="brand.ocean" transform={isExpanded ? "rotate(45deg)" : "none"} transition="transform .2s cubic-bezier(.23,1,.32,1)" aria-hidden />
              </AccordionButton>
            </h3>
            <AccordionPanel px={0} pt={0} pb={6} pr={{ base: 6, md: 14 }} fontSize={{ base: "16px", md: "18px" }} lineHeight={1.65} color="brand.dark" opacity={0.88}>{r}</AccordionPanel>
          </>
        )}
      </AccordionItem>
    ))}
  </Accordion>
);

// Fondo blanco: título y ayuda a la izquierda, preguntas a la derecha.
const FaqSection = () => {
  const ref = useEntrada(true);
  return (
    <Box as="section" aria-label="Preguntas frecuentes" ref={ref} bg="white" py={{ base: 14, md: 24 }} px={{ base: 4, md: 8 }}>
      <Grid templateColumns={{ base: "1fr", lg: "5fr 7fr" }} columnGap={16} rowGap={8} maxW="1300px" mx="auto" alignItems="start">
        <Box position={{ lg: "sticky" }} top="150px">
          <Text fontSize={{ base: "14px", md: "16px" }} fontWeight={700} letterSpacing={{ base: "0.12em", md: "0.2em" }} textTransform="uppercase" color="brand.ocean">Antes de comprar</Text>
          <Text {...titulo} fontSize={{ base: "50px", md: "76px", xl: "92px" }} color="brand.dark" mt={3}>Preguntas frecuentes</Text>
          <Text display={{ base: "none", lg: "block" }} fontSize="18px" lineHeight={1.6} color="brand.muted" maxW="34ch" mt={5}>¿Te quedó otra duda? Escribinos y te respondemos por WhatsApp.</Text>
          <Box {...consulta} display={{ base: "none", lg: "inline-flex" }} mt={7} border="2px solid" borderColor="brand.ocean" color="brand.ocean" _hover={{ bg: "brand.ocean", color: "white" }}><FaWhatsapp size={22} /> Hacer una consulta</Box>
        </Box>
        <Lista />
        <Box {...consulta} display={{ base: "flex", lg: "none" }} border="2px solid" borderColor="brand.ocean" color="brand.ocean"><FaWhatsapp size={22} /> Hacer una consulta</Box>
      </Grid>
    </Box>
  );
};
export default FaqSection;
