import { Avatar, Box, Flex, IconButton, Text } from "@chakra-ui/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useDeslizable } from "../../hooks/useDeslizable";
import { useEntrada } from "../../hooks/useEntrada";
import Estrellas from "./Estrellas";

const REVIEWS = [
  { id: 1, name: "Pablo G.", rating: 4.5, product: "Remera Urban", text: "Excelente calidad, llegó rapidísimo. Me lo puse el mismo día que llegó. ¡100% recomendado!" },
  { id: 2, name: "Luciano M.", rating: 5, product: "Buzo Drop Invernal", text: "Muy buena atención. El talle perfecto y las calidades excelentes, voy a volver a comprar." },
  { id: 3, name: "Nico P.", rating: 5, product: "Bermuda Streetwear", text: "Me encantó todo. El empaque llegó perfecto y el producto superó mis expectativas." },
  { id: 4, name: "Matías R.", rating: 5, product: "Campera Invierno", text: "Primera vez que compro online ropa y no me arrepentí. Stock real, talle correcto. Muchísimas gracias chicos!" },
];

// El promedio sale de las reseñas que se muestran.
const promedio = REVIEWS.reduce((total, r) => total + r.rating, 0) / REVIEWS.length;

const Tarjeta = ({ review }) => (
  <Flex as="li" data-entra direction="column" flex={{ base: "0 0 86%", sm: "0 0 340px", md: "none" }} bg="white" borderRadius="xl" border="1px solid" borderColor="brand.sand" boxShadow="sm" p={{ base: 5, md: 6 }} sx={{ scrollSnapAlign: "start" }}>
    <Estrellas valor={review.rating} size={20} />
    <Text as="blockquote" fontSize="17px" fontStyle="italic" lineHeight={1.6} color="brand.dark" mt={4} mb={6}>“{review.text}”</Text>
    <Flex align="center" gap={3} mt="auto">
      <Avatar name={review.name} boxSize="44px" bg="brand.ocean" color="white" fontWeight={700} aria-hidden />
      <Box>
        <Text fontWeight={700} fontSize="16px" color="brand.dark">{review.name}</Text>
        <Text fontSize="15px" color="brand.muted">{review.product}</Text>
      </Box>
    </Flex>
  </Flex>
);

const Flecha = (props) => (
  <IconButton
    variant="outline" minW="44px" h="44px" borderRadius="full" bg="white" borderColor="brand.ocean" color="brand.ocean"
    _hover={{}} _active={{ transform: "scale(.96)" }} _disabled={{ opacity: 0.4, cursor: "default" }} _focusVisible={{ boxShadow: "0 0 0 3px var(--chakra-colors-brand-sky)" }} transition="transform .16s, opacity .2s"
    {...props}
  />
);

const ReviewsSection = () => {
  const ref = useEntrada(true);
  const { ref: listaRef, medir, mover, inicio, fin } = useDeslizable();

  return (
    <Box as="section" aria-label="Reseñas" ref={ref} bg="brand.light" py={{ base: 14, md: 20 }} overflow="hidden">
      <Box textAlign="center" px={4} mb={{ base: 7, md: 10 }}>
        <Text fontSize={{ base: "14px", md: "16px" }} fontWeight={700} letterSpacing={{ base: "0.12em", md: "0.2em" }} textTransform="uppercase" color="brand.ocean">Lo que dicen nuestros clientes</Text>
        <Text as="h2" fontFamily="heading" fontWeight={400} fontSize={{ base: "46px", md: "64px" }} lineHeight={0.95} letterSpacing="0.02em" color="brand.dark" mt={3}>+500 clientes satisfechos</Text>
        <Flex align="center" justify="center" flexWrap="wrap" columnGap={3} rowGap={1} mt={4}>
          <Estrellas valor={promedio} size={24} />
          <Text fontSize="17px" fontWeight={600} color="brand.dark">{promedio.toLocaleString("es-AR", { maximumFractionDigits: 1 })} de 5 en {REVIEWS.length} reseñas</Text>
        </Flex>
      </Box>

      {/* En celular se deslizan; desde tablet van en grilla */}
      <Box
        as="ul" ref={listaRef} onScroll={medir} listStyleType="none" position="relative"
        display={{ base: "flex", md: "grid" }} gridTemplateColumns={{ md: "1fr 1fr", xl: "repeat(4, 1fr)" }} gap={{ base: 3, md: 6 }}
        maxW={{ md: "1364px" }} mx="auto" px={{ base: 4, md: 8 }} pb={2} overflowX={{ base: "auto", md: "visible" }}
        sx={{ scrollSnapType: "x mandatory", scrollPaddingInline: "16px", scrollbarWidth: "none", "&::-webkit-scrollbar": { display: "none" } }}
      >
        {REVIEWS.map((review) => <Tarjeta key={review.id} review={review} />)}
      </Box>

      <Flex display={{ base: "flex", md: "none" }} justify="center" gap={3} mt={4}>
        <Flecha icon={<ChevronLeft size={20} />} aria-label="Reseña anterior" isDisabled={inicio} onClick={() => mover(-1)} />
        <Flecha icon={<ChevronRight size={20} />} aria-label="Reseña siguiente" isDisabled={fin} onClick={() => mover(1)} />
      </Flex>
    </Box>
  );
};

export default ReviewsSection;
