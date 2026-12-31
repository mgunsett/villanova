import { Box, Flex } from "@chakra-ui/react";
import { Landmark, Wallet } from "lucide-react";
import { formatPrice } from "../../utils/formatters";
import Opcion from "./Opcion";

const OpcionesPago = ({ c }) => (
  <Flex as="fieldset" direction="column" gap={3}>
    <Box as="legend" srOnly>Forma de pago</Box>
    {c.hayMP && <Opcion nombre="pago" valor="mp" elegido={c.pago} onChange={c.setPago} icono={Wallet} titulo="Mercado Pago" texto="Tarjetas en 3 cuotas sin interés, débito o dinero en cuenta" derecha={formatPrice(c.total)} />}
    <Opcion nombre="pago" valor="transferencia" elegido={c.pago} onChange={c.setPago} icono={Landmark} titulo="Transferencia" texto="10% de descuento en los productos" derecha={formatPrice(c.transferencia)} />
  </Flex>
);

export default OpcionesPago;
