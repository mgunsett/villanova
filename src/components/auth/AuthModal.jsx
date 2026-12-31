import { Box, Flex, Modal, ModalBody, ModalCloseButton, ModalContent, ModalHeader, ModalOverlay, Text } from "@chakra-ui/react";
import { useIngreso } from "../../hooks/useIngreso";
import { foco, titulo } from "../../utils/bloques";
import Crestas from "../ui/Crestas";
import FormIngreso from "./FormIngreso";

const PESTANAS = [["ingresar", "Ingresar"], ["crear", "Crear cuenta"]];

// Aparte del modal para que los campos queden vacíos cada vez que se cierra.
const Contenido = ({ onClose }) => {
  const i = useIngreso(onClose);
  const recuperar = i.vista === "recuperar";
  return (
    <>
      <Box position="relative" bg="brand.deep" color="white" px={{ base: 5, md: 8 }} pt={8} pb={{ base: "62px", md: "84px" }}>
        <ModalHeader {...titulo} position="relative" zIndex={1} p={0} pr={10} fontSize={{ base: "44px", md: "52px" }}>{recuperar ? "Recuperá tu contraseña" : "Mi cuenta"}</ModalHeader>
        <Box position="absolute" left={0} right={0} bottom="-1px" h={{ base: "84px", md: "128px" }} transform="scaleY(-1)" overflow="hidden"><Crestas color="white" quietas /></Box>
      </Box>
      <ModalBody px={{ base: 5, md: 8 }} pt={2} pb={{ base: 6, md: 8 }}>
        {recuperar && !i.enviado && <Text fontSize="16px" lineHeight={1.55} mb={4}>Escribí tu email y te mandamos un enlace para crear una nueva.</Text>}
        {!recuperar && (
          <Flex bg="brand.sand" borderRadius="md" p={1} mb={5}>
            {PESTANAS.map(([clave, texto]) => {
              const activa = i.vista === clave;
              return <Box as="button" type="button" key={clave} flex={1} h="46px" borderRadius="sm" fontSize="16px" fontWeight={700} aria-pressed={activa} bg={activa ? "white" : "transparent"} color={activa ? "brand.ocean" : "brand.dark"} boxShadow={activa ? "0 1px 4px rgba(13,71,161,.2)" : "none"} transition="background .16s ease" onClick={() => i.ir(clave)} _focusVisible={foco}>{texto}</Box>;
            })}
          </Flex>
        )}
        <FormIngreso i={i} />
      </ModalBody>
      <ModalCloseButton boxSize="44px" top={3} right={3} fontSize="14px" borderRadius="full" color="white" _hover={{ bg: "whiteAlpha.300" }} _focusVisible={foco} zIndex={2} />
    </>
  );
};

const AuthModal = ({ isOpen, onClose }) => (
  <Modal isOpen={isOpen} onClose={onClose} isCentered scrollBehavior="outside">
    <ModalOverlay bg="rgba(10,30,70,.62)" />
    <ModalContent mx={4} my={6} maxW="460px" bg="white" color="brand.dark" borderRadius="xl" overflow="hidden"><Contenido onClose={onClose} /></ModalContent>
  </Modal>
);

export default AuthModal;
