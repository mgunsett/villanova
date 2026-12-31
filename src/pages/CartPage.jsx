import { useEffect } from "react";
import { Box, Flex, Grid, Text } from "@chakra-ui/react";
import CarritoVacio from "../components/cart/CarritoVacio";
import CartItem from "../components/cart/CartItem";
import CamposDatos from "../components/checkout/CamposDatos";
import CamposEntrega from "../components/checkout/CamposEntrega";
import OpcionesPago from "../components/checkout/OpcionesPago";
import Resumen from "../components/checkout/Resumen";
import { Enlace, Principal } from "../components/ui/Botones";
import { useCheckout } from "../hooks/useCheckout";
import { usePosicion } from "../hooks/usePosicion";
import { useVisto } from "../hooks/useVisto";
import { titulo } from "../utils/bloques";
import { formatPrice } from "../utils/formatters";

const Bloque = ({ nombre, children }) => (
  <Box as="section" aria-label={nombre} pt={{ base: 9, md: 12 }}>
    <Box {...titulo} fontSize={{ base: "36px", md: "46px" }} mb={{ base: 4, md: 5 }}>{nombre}</Box>
    {children}
  </Box>
);

const Confirmado = ({ c }) => {
  const { payer } = c.pedido;
  return (
    <Bloque nombre="Tus datos">
      <Text fontSize="17px" sx={{ overflowWrap: "anywhere" }}>{payer.name} {payer.lastName}, {payer.email}</Text>
      <Text fontSize="17px">{payer.shippingMethod === "local" ? "Retiro en el local" : `Envío a ${payer.address}, ${payer.city}`}</Text>
      {!c.chat && <Enlace onClick={c.editar}>Cambiar datos o productos</Enlace>}
    </Bloque>
  );
};

// Productos, datos, entrega y pago en una sola página, con el resumen en azul a la derecha.
const Compra = ({ c }) => {
  const [panel, visto] = useVisto("0px");
  const barra = visto === false && !c.pedido;

  // Al confirmar, la página cambia de largo: se muestra lo que sigue.
  useEffect(() => {
    if (!c.pedido) return;
    if (window.innerWidth < 992) panel.current?.scrollIntoView({ block: "center", behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, [c.pedido, panel]);

  return (
    <Box bg="white" color="brand.dark">
      <Grid maxW="1300px" mx="auto" px={{ base: 4, md: 8 }} pt={{ base: 8, md: 12 }} pb={{ base: 14, md: 24 }} templateColumns={{ base: "minmax(0,1fr)", lg: "minmax(0,1fr) 420px" }} columnGap={{ lg: 10, xl: 16 }} rowGap={10} alignItems="start">
        <Box as="form" id="compra" noValidate onSubmit={c.confirmar}>
          <Box {...titulo} as="h1" fontSize={{ base: "54px", md: "84px" }} mb={2}>Tu compra</Box>
          {/* Con el pedido confirmado, los productos quedan solo en el resumen. */}
          {!c.pedido && <Box as="ul" listStyleType="none">{c.items.map((i) => <CartItem key={i.key} item={i} />)}</Box>}
          {c.pedido ? <Confirmado c={c} /> : (
            <>
              <Bloque nombre="Tus datos"><CamposDatos form={c.form} /></Bloque>
              <Bloque nombre="Entrega"><CamposEntrega c={c} /></Bloque>
            </>
          )}
          {!c.chat && <Bloque nombre="Pago"><OpcionesPago c={c} /></Bloque>}
        </Box>
        <Resumen c={c} panel={panel} />
      </Grid>
      {/* En celular, el total y el botón quedan a mano hasta llegar al resumen. */}
      <Flex display={{ base: "flex", lg: "none" }} position="fixed" left={0} right={0} bottom={0} zIndex={998} align="center" justify="space-between" gap={3} pl={4} pr={{ base: "88px", md: "104px" }} minH="90px" bg="white" boxShadow="0 -6px 24px rgba(13,71,161,.16)" transform={barra ? "none" : "translateY(110%)"} visibility={barra ? "visible" : "hidden"} transition="transform .25s cubic-bezier(.23,1,.32,1), visibility .25s">
        <Box><Text fontSize="15px">Total</Text><Text fontSize="20px" fontWeight={700}>{formatPrice(c.aPagar)}</Text></Box>
        <Principal type="submit" form="compra" w="auto" h="50px" px={5} fontSize="16px" isLoading={c.creando}>Confirmar</Principal>
      </Flex>
    </Box>
  );
};

const CartPage = () => {
  const c = useCheckout();
  usePosicion(true);
  if (!c.items.length) return <Box bg="white" color="brand.dark" minH="70vh"><CarritoVacio /></Box>;
  return <Compra c={c} />;
};

export default CartPage;
