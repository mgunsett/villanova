import { FormControl, FormErrorMessage, FormLabel, Input, Select, Text } from "@chakra-ui/react";
import { LINEA } from "../../utils/bloques";

const campo = { h: "52px", bg: "white", color: "brand.dark", border: "2px solid", borderColor: LINEA, borderRadius: "md", fontSize: "16px", _hover: { borderColor: "brand.ocean" }, _focusVisible: { borderColor: "brand.ocean", boxShadow: "0 0 0 3px var(--chakra-colors-brand-sky)" }, _invalid: { borderColor: "#B42318", boxShadow: "none" }, _placeholder: { color: "brand.muted" }, scrollMarginTop: "190px", scrollMarginBottom: "130px" };
const Campo = ({ form, name, label, ayuda, children, ...props }) => {
  const error = form.formState.errors[name];
  return (
    <FormControl isInvalid={Boolean(error)}>
      <FormLabel fontSize="16px" fontWeight={600} mb={1.5} color="inherit">{label}</FormLabel>
      {children ? <Select {...campo} {...form.register(name)} {...props} sx={{ paddingInlineStart: "16px" }}>{children}</Select> : <Input {...campo} px={4} {...form.register(name)} {...props} />}
      {ayuda && !error && <Text fontSize="15px" color="brand.muted" mt={1.5}>{ayuda}</Text>}
      <FormErrorMessage fontSize="15px" fontWeight={600} color="#B42318">{error?.message}</FormErrorMessage>
    </FormControl>
  );
};

export default Campo;
