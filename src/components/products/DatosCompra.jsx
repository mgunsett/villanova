import { Accordion, AccordionButton, AccordionItem, AccordionPanel, Box, Text } from "@chakra-ui/react";
import { Plus } from "lucide-react";
import { foco } from "../../utils/bloques";
import { SHIPPING_COSTS, TRANSFER_DISCOUNT } from "../../utils/constants";
import { formatPrice } from "../../utils/formatters";

const DATOS = [
  ["Envíos y retiro", `A Santa Fe, Santo Tomé, Rincón y Colastiné cuesta ${formatPrice(SHIPPING_COSTS.nearby)}, y al resto del país ${formatPrice(SHIPPING_COSTS.far)}. Retirar en el local es gratis.`],
  ["Medios de pago", `Todas las tarjetas con Mercado Pago, en 3 cuotas sin interés. Por transferencia tenés ${TRANSFER_DISCOUNT * 100}% de descuento.`],
  ["Cambios", "Escribinos por WhatsApp con tu número de pedido y coordinamos el cambio por otro talle o producto."],
];

// Envíos, pagos y cambios, plegados debajo de la compra.
const DatosCompra = (props) => (
  <Accordion allowToggle borderColor="brand.sand" {...props}>
    {DATOS.map(([t, d]) => (
      <AccordionItem key={t} borderColor="brand.sand">{({ isExpanded }) => (
        <>
          <h3><AccordionButton px={0} minH="56px" fontSize="17px" fontWeight={700} _hover={{ color: "brand.ocean" }} _focusVisible={foco}><Text as="span" flex={1} textAlign="left">{t}</Text><Box as={Plus} boxSize="22px" color="brand.ocean" transform={isExpanded ? "rotate(45deg)" : "none"} transition="transform .2s cubic-bezier(.23,1,.32,1)" aria-hidden /></AccordionButton></h3>
          <AccordionPanel px={0} pt={0} pb={5} fontSize="16px" lineHeight={1.6}>{d}</AccordionPanel>
        </>
      )}</AccordionItem>
    ))}
  </Accordion>
);

export default DatosCompra;
