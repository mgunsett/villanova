import { Box, Flex, SimpleGrid, useDisclosure } from "@chakra-ui/react";
import { useAuth } from "../../context/AuthContext";
import AuthModal from "../auth/AuthModal";
import { Enlace } from "../ui/Botones";
import Campo from "./Campo";

const Ingresar = () => {
  const { user } = useAuth();
  const m = useDisclosure();
  if (user) return null;
  return <Flex align="center" gap={2} wrap="wrap" mt={-2} mb={3} fontSize="16px">¿Ya tenés cuenta? <Enlace onClick={m.onOpen}>Ingresá y completamos tus datos</Enlace><AuthModal isOpen={m.isOpen} onClose={m.onClose} /></Flex>;
};

const CamposDatos = ({ form }) => (
  <><Ingresar /><SimpleGrid columns={{ base: 1, sm: 2 }} gap={{ base: 4, md: 5 }}>
    <Campo form={form} name="name" label="Nombre" autoComplete="given-name" />
    <Campo form={form} name="lastName" label="Apellido" autoComplete="family-name" />
    <Campo form={form} name="dni" label="DNI" inputMode="numeric" ayuda="Sin puntos" />
    <Campo form={form} name="phone" label="WhatsApp" type="tel" autoComplete="tel" ayuda="Para coordinar la entrega" />
    <Box gridColumn={{ sm: "1 / -1" }}><Campo form={form} name="email" label="Email" type="email" autoComplete="email" /></Box>
  </SimpleGrid></>
);

export default CamposDatos;
