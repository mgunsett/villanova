import { Box, Button } from "@chakra-ui/react";
import { foco } from "../../utils/bloques";

const CURVA = "cubic-bezier(.23,1,.32,1)";

export const Principal = (props) => <Button w="100%" h="56px" px={7} flexShrink={0} bg="brand.ocean" color="white" fontSize="17px" fontWeight={700} letterSpacing="normal" textTransform="none" borderRadius="md" transition={`transform .16s ${CURVA}, background-color .16s ease`} _hover={{ bg: "brand.deep" }} _active={{ transform: "scale(.98)" }} _focusVisible={foco} {...props} />;
export const Enlace = (props) => <Box as="button" type="button" minH="44px" fontSize="16px" fontWeight={700} color="brand.ocean" _hover={{ textDecoration: "underline" }} _focusVisible={foco} borderRadius="md" {...props} />;
