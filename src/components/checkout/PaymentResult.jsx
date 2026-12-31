import { Box, Flex, Grid, Spinner, Text } from "@chakra-ui/react";
import { FaWhatsapp } from "react-icons/fa6";
import { Link } from "react-router-dom";
import { useEstadoPago } from "../../hooks/useEstadoPago";
import { titulo, wa } from "../../utils/bloques";
import { formatPrice } from "../../utils/formatters";
import { getOrderLines } from "../../utils/lastOrder";
import CartMini from "../cart/CartMini";
import { Principal } from "../ui/Botones";
import Crestas from "../ui/Crestas";
import { getEstadoPago } from "./estadosPago";

const getNumero = (pedido) => pedido.orderId.slice(0, 8).toUpperCase();

// Panel azul con los productos, el envío y el total del pedido.
const Pedido = ({ pedido, envio, pago }) => (
  <Box as="aside" aria-label="Tu pedido" position="relative" overflow="hidden" borderBottomRadius="xl" bg="brand.deep" color="white" px={{ base: 5, md: 8 }} pt={{ base: "76px", md: "96px" }} pb={{ base: 6, md: 7 }}>
    <Crestas color="white" quietas />
    <Box position="relative">
      <Box {...titulo} fontSize="44px">Tu pedido</Box>
      <Text fontSize="16px" mt={1} mb={2}>Número {getNumero(pedido)}</Text>
      <Box as="ul" listStyleType="none" mb={3}>{getOrderLines(pedido).map((i) => <CartMini key={i.key} item={i} />)}</Box>
      <Flex justify="space-between" gap={4} fontSize="16px" py={3} borderTop="1px solid" borderColor="whiteAlpha.400"><Text>{envio ? "Envío" : "Retiro en el local"}</Text><Text fontWeight={600}>{envio ? formatPrice(pedido.totals.shippingCost) : "Gratis"}</Text></Flex>
      <Flex justify="space-between" align="baseline" pt={3} borderTop="1px solid" borderColor="whiteAlpha.400"><Text fontSize="18px" fontWeight={700}>{pago ? "Pagaste" : "Total"}</Text><Text fontSize={{ base: "28px", md: "32px" }} lineHeight={1.1} fontWeight={700}>{formatPrice(pedido.totals.total)}</Text></Flex>
    </Box>
  </Box>
);

// Página a la que vuelve el cliente después de pagar. En celular, el ícono y el título van centrados.
const PaymentResult = ({ failed = false }) => {
  const { estado, pedido } = useEstadoPago(failed);
  const envio = pedido?.shippingMethod === "delivery";
  const e = getEstadoPago(estado, envio);
  // Los pedidos creados antes de guardar el total no muestran el panel.
  const conPanel = Boolean(pedido?.totals && pedido.items?.length);
  const consulta = pedido ? `Hola! Tengo una consulta por mi pedido #${getNumero(pedido)}.` : "Hola! Tengo una consulta sobre mi pago.";

  return (
    <Box bg="white" color="brand.dark" minH="70vh">
      <Grid maxW="1300px" mx="auto" px={{ base: 4, md: 8 }} pt={{ base: 8, md: 14 }} pb={{ base: 14, md: 24 }} templateColumns={{ base: "minmax(0,1fr)", lg: conPanel ? "minmax(0,1fr) 420px" : "minmax(0,1fr)" }} columnGap={{ lg: 12, xl: 20 }} rowGap={10} alignItems="start">
        <Box>
          <Flex direction="column" align={{ base: "center", md: "flex-start" }} textAlign={{ base: "center", md: "left" }} aria-live="polite">
            <Flex aria-hidden align="center" justify="center" boxSize={{ base: "72px", md: "64px" }} borderRadius="full" bg={e.tono} color="white">
              {e.icono ? <Box as={e.icono} boxSize="52%" strokeWidth={3} /> : <Spinner size="lg" thickness="4px" />}
            </Flex>
            <Box {...titulo} as="h1" fontSize={{ base: "60px", md: "104px" }} lineHeight={0.9} mt={5} sx={{ textWrap: "balance" }}>{e.titulo}</Box>
            <Text fontSize={{ base: "18px", md: "21px" }} lineHeight={1.5} mt={4} maxW="38ch">{e.texto}</Text>
          </Flex>
          {e.pasos.length > 0 && (
            <Box as="ul" listStyleType="none" mt={{ base: 7, md: 9 }} maxW="620px">
              {e.pasos.map(([t, d]) => (
                <Box as="li" key={t} py={4} borderTop="1px solid" borderColor="brand.sand"><Text fontSize={{ base: "18px", md: "20px" }} fontWeight={700}>{t}</Text><Text fontSize={{ base: "16px", md: "17px" }} lineHeight={1.55} mt={0.5}>{d}</Text></Box>
              ))}
            </Box>
          )}
          {e.boton && (
            <Flex gap={3} direction={{ base: "column", sm: "row" }} mt={5}>
              <Principal as={Link} to={e.boton[1]} w={{ base: "100%", sm: "auto" }}>{e.boton[0]}</Principal>
              <Principal {...wa(consulta)} w={{ base: "100%", sm: "auto" }} bg="transparent" color="brand.ocean" border="2px solid" borderColor="currentColor" _hover={{ bg: "brand.light" }} leftIcon={<FaWhatsapp size={22} />}>{pedido ? "Consultar por el pedido" : "Escribinos"}</Principal>
            </Flex>
          )}
        </Box>
        {conPanel && <Pedido pedido={pedido} envio={envio} pago={estado === "aprobado"} />}
      </Grid>
    </Box>
  );
};

export default PaymentResult;
