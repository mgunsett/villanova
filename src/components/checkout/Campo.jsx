import { useState } from "react";
import { Flex, FormControl, FormErrorMessage, FormLabel, Input, InputGroup, InputRightElement, Select, Text } from "@chakra-ui/react";
import { Eye, EyeOff } from "lucide-react";
import { foco, LINEA } from "../../utils/bloques";

const campo = { h: "52px", bg: "white", color: "brand.dark", border: "2px solid", borderColor: LINEA, borderRadius: "md", fontSize: "16px", _hover: { borderColor: "brand.ocean" }, _focusVisible: { borderColor: "brand.ocean", boxShadow: "0 0 0 3px var(--chakra-colors-brand-sky)" }, _invalid: { borderColor: "#B42318", boxShadow: "none" }, _placeholder: { color: "brand.muted" }, scrollMarginTop: "190px", scrollMarginBottom: "130px" };

// Contraseña con botón para verla.
const Clave = ({ campos }) => {
  const [visible, setVisible] = useState(false);
  return (
    <InputGroup>
      <Input {...campo} pl={4} pr="56px" {...campos} type={visible ? "text" : "password"} />
      <InputRightElement h="52px" w="52px">
        <Flex as="button" type="button" align="center" justify="center" boxSize="44px" borderRadius="md" color="brand.dark" aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"} onClick={() => setVisible(!visible)} _hover={{ color: "brand.ocean" }} _focusVisible={foco}>{visible ? <EyeOff size={21} /> : <Eye size={21} />}</Flex>
      </InputRightElement>
    </InputGroup>
  );
};

const Campo = ({ form, name, label, ayuda, children, ...props }) => {
  const error = form.formState.errors[name];
  return (
    <FormControl isInvalid={Boolean(error)}>
      <FormLabel fontSize="16px" fontWeight={600} mb={1.5} color="inherit">{label}</FormLabel>
      {children ? <Select {...campo} {...form.register(name)} {...props} sx={{ paddingInlineStart: "16px" }}>{children}</Select> : props.type === "password" ? <Clave campos={{ ...form.register(name), ...props }} /> : <Input {...campo} px={4} {...form.register(name)} {...props} />}
      {ayuda && !error && <Text fontSize="15px" color="brand.muted" mt={1.5}>{ayuda}</Text>}
      <FormErrorMessage fontSize="15px" fontWeight={600} color="#B42318">{error?.message}</FormErrorMessage>
    </FormControl>
  );
};

export default Campo;
