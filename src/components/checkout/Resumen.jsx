import { Box, Flex, Text } from "@chakra-ui/react";
import { Link } from "react-router-dom";
import { titulo } from "../../utils/bloques";
import { formatPrice } from "../../utils/formatters";
import CartMini from "../cart/CartMini";
import { Principal } from "../ui/Botones";
import Crestas from "../ui/Crestas";
import MercadoPagoButton from "./MercadoPagoButton";
import WhatsAppTransfer from "./WhatsAppTransfer";

const BLANCO = { bg: "white", color: "brand.deep", _hover: { bg: "brand.sky", color: "brand.dark" } };
const hora = (ms) => new Date(ms).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false });

const Renglon = ({ t, v }) => <Flex justify="space-between" gap={4} fontSize="16px" py={1}><Text>{t}</Text><Text fontWeight={600} textAlign="right">{v}</Text></Flex>;

const envio = (c) => {
  if (c.metodo === "local") return "Gratis";
  return c.sinCiudad ? "Según la ciudad" : formatPrice(c.envio);
};

// Panel azul con los productos, el total y el botón del paso en el que está la compra.
const Resumen = ({ c, panel }) => {
  const transfe = c.pago === "transferencia";
  let texto = "Todavía no se cobra nada.";
  if (c.chat) texto = "Te guardamos el pedido por 48 horas. Por WhatsApp te pasamos los datos para transferir.";
  else if (c.pedido) texto = `Te guardamos el pedido hasta las ${hora(c.pedido.reservedUntil)}.`;

  return (
    <Box ref={panel} as="aside" aria-label="Resumen" position={{ base: "relative", lg: "sticky" }} top={{ lg: "126px" }} overflow="hidden" borderBottomRadius="xl" bg="brand.deep" color="white" px={{ base: 5, md: 8 }} pt={{ base: "76px", md: "96px" }} pb={{ base: 6, md: 7 }}>
      <Crestas color="white" quietas />
      <Box position="relative">
        <Box {...titulo} fontSize="44px" mb={2}>{c.chat ? "Pedido enviado" : c.pedido ? "Último paso" : "Resumen"}</Box>
        {/* Con muchos productos la lista se desliza, para que el botón quede siempre a la vista. */}
        <Box as="ul" listStyleType="none" mb={3} maxH={{ lg: "max(170px, calc(100vh - 620px))" }} overflowY={{ lg: "auto" }} sx={{ scrollbarWidth: "thin", scrollbarColor: "rgba(255,255,255,.5) transparent" }}>
          {c.items.map((i) => <CartMini key={i.key} item={i} />)}
        </Box>
        <Box borderTop="1px solid" borderColor="whiteAlpha.400" pt={3}>
          <Renglon t="Productos" v={formatPrice(c.subtotal)} />
          <Renglon t={c.metodo === "local" ? "Retiro en el local" : "Envío"} v={envio(c)} />
          {transfe && <Renglon t="Descuento por transferencia" v={`- ${formatPrice(c.descuento)}`} />}
        </Box>
        <Flex justify="space-between" align="baseline" mt={2} pt={3} mb={5} borderTop="1px solid" borderColor="whiteAlpha.400">
          <Text fontSize="18px" fontWeight={700}>Total</Text>
          <Text fontSize={{ base: "28px", md: "32px" }} lineHeight={1.1} fontWeight={700} aria-live="polite">{formatPrice(c.aPagar)}</Text>
        </Flex>
        {c.chat && <Principal as={Link} to="/" {...BLANCO}>Seguir mirando</Principal>}
        {!c.chat && c.pedido && (transfe ? <WhatsAppTransfer orderData={c.pedido} onConfirmed={c.enviado} /> : <MercadoPagoButton orderData={c.pedido} />)}
        {!c.pedido && <Principal type="submit" form="compra" isLoading={c.creando} {...BLANCO}>Confirmar pedido</Principal>}
        <Text fontSize="15px" mt={3}>{texto}</Text>
        {c.chat && <Box as="a" href={c.chat} target="_blank" rel="noopener noreferrer" display="inline-block" mt={3} fontSize="16px" fontWeight={700} textDecoration="underline">Abrir WhatsApp de nuevo</Box>}
      </Box>
    </Box>
  );
};

export default Resumen;
