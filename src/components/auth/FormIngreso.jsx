import { Box, Flex, SimpleGrid, Text } from "@chakra-ui/react";
import Campo from "../checkout/Campo";
import { Enlace, Principal } from "../ui/Botones";

const BOTON = { ingresar: "Ingresar", crear: "Crear cuenta", recuperar: "Enviar enlace" };
// Con mouse se puede empezar a escribir al abrir. En celular no, para que no salte el teclado.
const conMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

// "i" es lo que devuelve useIngreso.
const FormIngreso = ({ i }) => {
  const crear = i.vista === "crear";
  if (i.enviado) {
    return (
      <Box role="status">
        <Text fontSize="17px" lineHeight={1.6} mb={5} sx={{ overflowWrap: "anywhere" }}>Si {i.enviado} tiene una cuenta, en unos minutos te llega el enlace. Revisá también el correo no deseado.</Text>
        <Principal onClick={() => i.ir("ingresar")}>Volver a ingresar</Principal>
      </Box>
    );
  }
  return (
    <Box as="form" noValidate onSubmit={i.enviar}>
      <Flex direction="column" gap={4}>
        {crear && (
          <SimpleGrid columns={2} spacing={3} alignItems="start">
            <Campo form={i.form} name="name" label="Nombre" autoComplete="given-name" />
            <Campo form={i.form} name="lastName" label="Apellido" autoComplete="family-name" />
          </SimpleGrid>
        )}
        <Campo form={i.form} name="email" label="Email" type="email" autoComplete="email" autoFocus={conMouse} />
        {i.vista !== "recuperar" && <Campo key={i.vista} form={i.form} name="password" label={crear ? "Contraseña, 6 caracteres o más" : "Contraseña"} type="password" autoComplete={crear ? "new-password" : "current-password"} />}
      </Flex>
      {i.vista === "ingresar" && <Enlace mt={1} onClick={() => i.ir("recuperar")}>Olvidé mi contraseña</Enlace>}
      {i.error && <Text role="alert" fontSize="16px" fontWeight={600} mt={crear ? 4 : 2} color="#B42318">{i.error}</Text>}
      <Principal type="submit" mt={i.vista === "ingresar" ? 3 : 5} isLoading={i.cargando}>{BOTON[i.vista]}</Principal>
      {i.vista === "recuperar" && <Enlace display="block" mx="auto" mt={3} onClick={() => i.ir("ingresar")}>Volver a ingresar</Enlace>}
    </Box>
  );
};

export default FormIngreso;
