import { useId, useState } from "react";
import { Box, Flex, FormControl, FormHelperText, FormLabel, Grid, Input, SimpleGrid, Text } from "@chakra-ui/react";
import { Landmark, Store, Truck, Wallet } from "lucide-react";
import Opcion from "../components/checkout/Opcion";
import Empezar from "../components/products/Empezar";
import Crestas from "../components/ui/Crestas";
import { LINEA, titulo } from "../utils/bloques";
import { SHIPPING_COSTS, TRANSFER_DISCOUNT } from "../utils/constants";
import { formatPrice } from "../utils/formatters";
import { getShippingCost } from "../utils/shipping";

const DESC = `${TRANSFER_DISCOUNT * 100}% de descuento`;

const Pregunta = ({ children, texto }) => <Box as="fieldset" mt={{ base: 9, md: 12 }}><Box {...titulo} as="legend" fontSize={{ base: "36px", md: "46px" }} mb={{ base: 4, md: 5 }}>{texto}</Box>{children}</Box>;

// Los costos y el descuento salen de constants.js, igual que en el carrito.
// Dos preguntas arman los pasos: según cómo lo recibe y cómo paga, el panel azul muestra lo que va a pasar.
const HowToBuyPage = () => {
  const id = useId();
  const [entrega, setEntrega] = useState("local");
  const [pago, setPago] = useState("mp");
  const [ciudad, setCiudad] = useState("");
  const conCiudad = ciudad.trim().length > 1;
  const costo = conCiudad ? formatPrice(getShippingCost("delivery", ciudad)) : null;
  const envio = entrega === "envio";
  const pasos = [
    ["Agregá al carrito lo que te guste", "Marcá el talle y el color en cada producto. Trabajamos del S al XL."],
    envio ? ["Completá tus datos y tu dirección", costo ? `El envío a ${ciudad.trim()} cuesta ${costo} y se suma al total.` : "El envío se suma al total según tu ciudad."] : ["Completá tus datos", "Elegí retiro en el local. Es gratis."],
    pago === "mp" ? ["Confirmá y pagá con Mercado Pago", "Tenés una hora para pagar. Mientras tanto te guardamos el pedido."] : ["Confirmá y pedinos los datos para transferir", `Se abre WhatsApp con tu pedido y el ${DESC} aplicado. Te lo guardamos por 48 horas.`],
    envio ? ["Recibilo en tu casa", "Con el pago acreditado lo preparamos y coordinamos la entrega por WhatsApp."] : ["Pasá a buscarlo", "Está listo en 24 a 48 horas hábiles. Te escribimos para acordar día y horario."],
  ];
  return (
    <Box bg="white" color="brand.dark">
      <Grid maxW="1300px" mx="auto" px={{ base: 4, md: 8 }} pt={{ base: 8, md: 12 }} pb={{ base: 14, md: 24 }} templateColumns={{ base: "minmax(0,1fr)", lg: "minmax(0,8fr) minmax(0,7fr)" }} columnGap={{ lg: 12, xl: 16 }} rowGap={10} alignItems="start">
        <Box>
          <Box {...titulo} as="h1" fontSize={{ base: "60px", md: "96px", xl: "116px" }}>¿Cómo comprar?</Box>
          <Text fontSize={{ base: "17px", md: "20px" }} lineHeight={1.55} mt={4} maxW="40ch">Contanos cómo preferís comprar y te mostramos los pasos.</Text>
          <Pregunta texto="¿Cómo lo querés recibir?">
            <SimpleGrid columns={{ base: 1, md: 2, lg: 1, xl: 2 }} spacing={3}>
              <Opcion nombre={`${id}e`} valor="local" elegido={entrega} onChange={setEntrega} icono={Store} titulo="Retiro en el local" texto="Coordinamos día y horario" derecha="Gratis" />
              <Opcion nombre={`${id}e`} valor="envio" elegido={entrega} onChange={setEntrega} icono={Truck} titulo="Envío a domicilio" texto={`Desde ${formatPrice(SHIPPING_COSTS.nearby)}`} derecha={costo || ""} />
            </SimpleGrid>
            {envio && (
              <FormControl mt={4}>
                <FormLabel fontSize="16px" fontWeight={600}>¿A qué ciudad?</FormLabel>
                <Input value={ciudad} onChange={(e) => setCiudad(e.target.value)} autoComplete="address-level2" placeholder="Por ejemplo, Santo Tomé" h="52px" px={4} fontSize="16px" bg="white" border="2px solid" borderColor={LINEA} borderRadius="md" _placeholder={{ color: "brand.muted" }} />
                <FormHelperText fontSize="15px" color="brand.muted" aria-live="polite">{costo ? `Envío: ${costo}` : "Te decimos cuánto cuesta el envío."}</FormHelperText>
              </FormControl>
            )}
          </Pregunta>
          <Pregunta texto="¿Cómo querés pagar?">
            <Flex direction="column" gap={3}>
              <Opcion nombre={`${id}p`} valor="mp" elegido={pago} onChange={setPago} icono={Wallet} titulo="Mercado Pago" texto="Tarjetas en 3 cuotas sin interés, débito o dinero en cuenta" />
              <Opcion nombre={`${id}p`} valor="transferencia" elegido={pago} onChange={setPago} icono={Landmark} titulo="Transferencia" texto={`${DESC} en los productos`} />
            </Flex>
          </Pregunta>
        </Box>
        <Box as="section" aria-label="Tus pasos" position={{ base: "relative", lg: "sticky" }} top={{ lg: "126px" }} overflow="hidden" borderBottomRadius="xl" bg="brand.deep" color="white" px={{ base: 5, md: 9 }} pt={{ base: "82px", md: "124px" }} pb={{ base: 7, md: 9 }}>
          <Crestas color="white" quietas />
          <Box position="relative">
            <Box {...titulo} fontSize={{ base: "46px", md: "60px" }} mb={{ base: 3, md: 4 }}>Tus pasos</Box>
            <Box as="ol" listStyleType="none" aria-live="polite">
              {pasos.map(([t, d], i) => (
                <Flex as="li" key={i} gap={{ base: 4, md: 5 }} py={{ base: 4, md: 5 }} borderTop="1px solid" borderColor="whiteAlpha.400">
                  <Text aria-hidden fontFamily="heading" fontSize={{ base: "44px", md: "56px" }} lineHeight={0.9} w={{ base: "24px", md: "32px" }} flexShrink={0} color="brand.sky">{i + 1}</Text>
                  <Box><Text fontSize={{ base: "18px", md: "21px" }} fontWeight={700} lineHeight={1.3}>{t}</Text><Text fontSize={{ base: "16px", md: "17px" }} lineHeight={1.55} mt={1} sx={{ overflowWrap: "anywhere" }}>{d}</Text></Box>
                </Flex>
              ))}
            </Box>
          </Box>
        </Box>
      </Grid>
      <Empezar bg="brand.light" />
    </Box>
  );
};
export default HowToBuyPage;
