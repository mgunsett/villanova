import { Box, Flex, Grid, Image, Text } from "@chakra-ui/react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { foco, titulo } from "../../utils/bloques";
import { CATEGORIES } from "../../utils/categories";
import { CATEGORY_PHOTOS } from "../../utils/categoryPhotos";

// Cierre con las categorías, para empezar a comprar.
const Empezar = (props) => (
  <Box as="section" aria-label="Categorías" px={{ base: 4, md: 8 }} py={{ base: 14, md: 24 }} {...props}>
    <Box maxW="1300px" mx="auto">
      <Box {...titulo} fontSize={{ base: "50px", md: "76px" }} mb={{ base: 6, md: 9 }}>Empezá por acá</Box>
      <Grid templateColumns={{ base: "1fr 1fr", lg: "repeat(4, 1fr)" }} gap={{ base: 3, md: 5 }}>
        {CATEGORIES.map((c) => (
          <Box as={Link} key={c.slug} to={`/categoria/${c.slug}`} role="group" position="relative" h={{ base: "170px", md: "280px" }} borderRadius="lg" overflow="hidden" color="white" _focusVisible={foco}>
            <Image src={CATEGORY_PHOTOS[c.slug]} alt="" loading="lazy" w="100%" h="100%" objectFit="cover" objectPosition="50% 35%" transition="transform .4s cubic-bezier(.23,1,.32,1)" sx={{ "@media (hover: hover) and (prefers-reduced-motion: no-preference)": { "[role=group]:hover &": { transform: "scale(1.04)" } } }} />
            <Box position="absolute" inset={0} bgGradient="linear(to-t, rgba(0,0,0,.75), transparent 65%)" />
            <Flex position="absolute" left={{ base: 3, md: 5 }} right={{ base: 3, md: 5 }} bottom={{ base: 3, md: 4 }} align="center" justify="space-between"><Text fontFamily="heading" fontSize={{ base: "28px", md: "40px" }} lineHeight={1}>{c.label}</Text><ArrowRight size={22} aria-hidden /></Flex>
          </Box>
        ))}
      </Grid>
    </Box>
  </Box>
);

export default Empezar;
