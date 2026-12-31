import { Box, SimpleGrid } from "@chakra-ui/react";
import { Store, Truck } from "lucide-react";
import { SHIPPING_COSTS } from "../../utils/constants";
import { formatPrice } from "../../utils/formatters";
import Campo from "./Campo";
import Opcion from "./Opcion";

const PROVINCIAS = ["Buenos Aires", "CABA", "Catamarca", "Chaco", "Chubut", "Córdoba", "Corrientes", "Entre Ríos", "Formosa", "Jujuy", "La Pampa", "La Rioja", "Mendoza", "Misiones", "Neuquén", "Río Negro", "Salta", "San Juan", "San Luis", "Santa Cruz", "Santa Fe", "Santiago del Estero", "Tierra del Fuego", "Tucumán"];

// "c" es lo que devuelve useCheckout.
const CamposEntrega = ({ c }) => {
  const elegir = (v) => c.form.setValue("shippingMethod", v, { shouldValidate: c.form.formState.isSubmitted });
  return (
    <Box>
      <SimpleGrid as="fieldset" columns={{ base: 1, sm: 2 }} gap={3}>
        <Box as="legend" srOnly>Forma de entrega</Box>
        <Opcion nombre="entrega" valor="local" elegido={c.metodo} onChange={elegir} icono={Store} titulo="Retiro en el local" texto="Coordinamos día y horario" derecha="Gratis" />
        <Opcion nombre="entrega" valor="delivery" elegido={c.metodo} onChange={elegir} icono={Truck} titulo="Envío a domicilio" texto={`Desde ${formatPrice(SHIPPING_COSTS.nearby)}`} derecha={c.metodo === "delivery" && !c.sinCiudad ? formatPrice(c.envio) : null} />
      </SimpleGrid>
      {c.metodo === "delivery" && (
        <SimpleGrid columns={{ base: 1, sm: 6 }} gap={{ base: 4, md: 5 }} mt={5}>
          <Box gridColumn={{ sm: "1 / -1" }}><Campo form={c.form} name="address" label="Dirección" autoComplete="street-address" /></Box>
          <Box gridColumn={{ sm: "span 2" }}><Campo form={c.form} name="city" label="Ciudad" autoComplete="address-level2" /></Box>
          <Box gridColumn={{ sm: "span 2" }}><Campo form={c.form} name="province" label="Provincia" placeholder="Elegí" autoComplete="address-level1">{PROVINCIAS.map((p) => <option key={p}>{p}</option>)}</Campo></Box>
          <Box gridColumn={{ sm: "span 2" }}><Campo form={c.form} name="zip" label="Código postal" autoComplete="postal-code" /></Box>
        </SimpleGrid>
      )}
    </Box>
  );
};

export default CamposEntrega;
