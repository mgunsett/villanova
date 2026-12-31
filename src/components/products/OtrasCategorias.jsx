import { Box, Flex, Image, Text } from "@chakra-ui/react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { CATEGORIES } from "../../utils/categories";
import ola from "../../assets/hero-ola.webp";

const lugares = (n, c) => (c - (n % c)) % c;

// Completa la última fila con las otras categorías.
const OtrasCategorias = ({ total, cat }) => {
  const [c2, c3, c4] = [2, 3, 4].map((c) => lugares(total, c));
  const span = (n) => (n ? `span ${n}` : "auto");
  return (
    <Flex data-entra position="relative" direction="column" justify="flex-end" borderRadius="lg" overflow="hidden" bg="brand.deep" color="white" p={{ base: 4, md: 6 }} minH={{ base: "240px", md: "340px" }} display={{ base: c2 ? "flex" : "none", md: c3 ? "flex" : "none", lg: c4 ? "flex" : "none" }} gridColumn={{ base: span(c2), md: span(c3), lg: span(c4) }}>
      <Image src={ola} alt="" loading="lazy" position="absolute" inset={0} w="100%" h="100%" objectFit="cover" />
      <Box aria-hidden position="absolute" inset={0} bg="linear-gradient(0deg, rgba(13,71,161,.94) 45%, rgba(13,71,161,.35))" />
      <Text position="relative" fontFamily="heading" fontSize={{ base: "32px", md: "46px" }} lineHeight={0.95} mb={{ base: 3, md: 5 }}>Seguí mirando</Text>
      {CATEGORIES.filter((c) => c.slug !== cat.slug).map((c) => <Flex as={Link} position="relative" key={c.slug} to={`/categoria/${c.slug}`} align="center" justify="space-between" minH="50px" fontSize="17px" fontWeight={600} borderTop="1px solid rgba(255,255,255,.35)" _hover={{ textDecoration: "underline" }} _focusVisible={{ boxShadow: "0 0 0 3px var(--chakra-colors-brand-sky)" }}>{c.label}<ArrowRight size={18} /></Flex>)}
    </Flex>
  );
};

export default OtrasCategorias;
