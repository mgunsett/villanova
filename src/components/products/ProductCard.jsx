import { Box, Button, Flex, HStack, Image, Text } from "@chakra-ui/react";
import { ArrowRight } from "lucide-react";
import { formatPrice } from "../../utils/formatters";
import { isProductOutOfStock } from "../../utils/inventory";
import { SIZES } from "../../utils/constants";

const HOVER = "@media (hover: hover) and (pointer: fine)";
const CURVA = "cubic-bezier(.23,1,.32,1)";

const Etiqueta = (props) => <Text px={2.5} h="26px" display="inline-flex" alignItems="center" borderRadius="md" fontSize="13px" fontWeight={700} color="white" {...props} />;

const ProductCard = ({ product, onClick }) => {
  const total = Object.values(product.sizes || {}).reduce((s, v) => s + (Number(v) || 0), 0);
  const agotado = isProductOutOfStock(product);
  const oferta = product.salePrice && product.salePrice < product.price;
  const descuento = oferta ? Math.round((1 - product.salePrice / product.price) * 100) : 0;
  const talles = SIZES.map((s) => (typeof s === "object" ? s : { key: s, label: s })).filter((s) => s.key in (product.sizes || {}));
  const [frente, dorso] = product.images || [];

  return (
    <Flex as="article" direction="column" h="100%" cursor="pointer" onClick={onClick} sx={{ [HOVER]: { "&:hover .foto": { transform: "scale(1.04)" }, "&:hover .dorso": { opacity: 1 } } }}>
      <Box position="relative" overflow="hidden" borderRadius="lg" bg="brand.sand" h={{ base: "260px", sm: "300px", md: "340px" }} flexShrink={0}>
        <Box className="foto" position="absolute" inset={0} transition={`transform .5s ${CURVA}`}>
          {frente && <Image src={frente} alt={product.name} loading="lazy" w="100%" h="100%" objectFit="cover" />}
          {dorso && <Image className="dorso" src={dorso} alt="" loading="lazy" position="absolute" inset={0} w="100%" h="100%" objectFit="cover" opacity={0} transition="opacity .25s ease" />}
        </Box>
        <HStack position="absolute" top={3} left={3} right={3} spacing={2} flexWrap="wrap">
          {agotado && <Etiqueta bg="brand.muted">Sin stock</Etiqueta>}
          {oferta && !agotado && <Etiqueta bg="brand.ocean">{descuento}% off</Etiqueta>}
          {!agotado && total <= 10 && <Etiqueta bg="white" color="brand.dark">{total <= 4 ? "Últimas unidades" : "Stock bajo"}</Etiqueta>}
        </HStack>
      </Box>

      <Flex direction="column" flex={1} pt={3}>
        <Text as="h3" fontWeight={600} fontSize={{ base: "15px", md: "16px" }} lineHeight={1.3} color="brand.dark" noOfLines={2} sx={{ "&::first-letter": { textTransform: "uppercase" } }}>{product.name}</Text>
        <HStack spacing={2} align="baseline" mt={1} flexWrap="wrap">
          <Text fontWeight={700} fontSize={{ base: "16px", md: "18px" }} color="brand.dark">{formatPrice(product.salePrice || product.price)}</Text>
          {oferta && <Text as="s" fontSize="14px" color="brand.muted">{formatPrice(product.price)}</Text>}
        </HStack>
        <HStack as="ul" aria-label="Talles" listStyleType="none" spacing={3} mt={1} mb={2.5} fontSize="14px" fontWeight={600}>
          {talles.map((t) => {
            const hay = Number(product.sizes[t.key]) > 0;
            return <Text as="li" key={t.key} color={hay ? "brand.dark" : "brand.muted"} textDecoration={hay ? "none" : "line-through"} aria-label={hay ? t.label : `${t.label}, sin stock`}>{t.label}</Text>;
          })}
        </HStack>
        <Button mt="auto" w="100%" h="40px" flexShrink={0} bg="brand.ocean" color="white" fontSize="15px" fontWeight={700} letterSpacing="normal" textTransform="none" borderRadius="md" rightIcon={agotado ? undefined : <ArrowRight size={17} />} isDisabled={agotado} aria-label={agotado ? undefined : `Comprar ${product.name}`} transition={`transform .16s ${CURVA}, background-color .16s ease`} _hover={{ bg: "brand.deep" }} _active={{ transform: "scale(.98)" }} _focusVisible={{ boxShadow: "0 0 0 3px var(--chakra-colors-brand-sky)" }} onClick={(e) => { e.stopPropagation(); onClick?.(); }}>
          {agotado ? "Sin stock" : "Comprar"}
        </Button>
      </Flex>
    </Flex>
  );
};

export default ProductCard;
