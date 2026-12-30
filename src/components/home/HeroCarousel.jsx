import { Box, Button, Flex, HStack, IconButton, Image, Text } from "@chakra-ui/react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import logo from "../../assets/logo_villanova.webp";
import surfista from "../../assets/hero-surfista.webp";
import Mar from "./Mar";
import Progreso from "./Progreso";
import { SLIDES } from "./heroSlides";
import { useCarrusel } from "../../hooks/useCarrusel";

const control = { variant: "ghost", color: "white", minW: "44px", h: "44px", borderRadius: "full", _hover: { bg: "rgba(255,255,255,0.18)", color: "white" }, _focusVisible: { boxShadow: "0 0 0 3px white" } };

// Foto enmarcada, suelta sobre el agua en movimiento.
const FotoOlas = () => (
  <Box position="absolute" left={{ base: "auto", md: "62%", xl: "56%" }} right={{ base: "16px", md: "auto" }} top={{ base: "82px", md: "15%" }} h={{ base: "min(36%, calc(100% - 510px))", md: "66%" }} maxH="620px" sx={{ aspectRatio: "265 / 347" }} bg="white" p={{ base: "7px", md: "12px" }} boxShadow="0 24px 60px rgba(3,14,34,.45)" display="flex" flexDirection="column">
    <Image src={surfista} alt="Surfista caminando por la playa con una tabla verde" w="100%" sx={{ aspectRatio: "1" }} objectFit="cover" objectPosition="50% 20%" />
    <Flex flex={1} align="center" justify={{ base: "flex-start", md: "flex-end" }}><Image src={logo} alt="" h={{ base: "30px", md: "72%" }} maxH="72px" w="auto" /></Flex>
  </Box>
);

const HeroCarousel = ({ inicial = 0 }) => {
  const navigate = useNavigate();
  const { actual, ir, pausado, setPausado, detenido, quieto, textoRef, gestos } = useCarrusel(SLIDES.length, inicial);
  const slide = SLIDES[actual];

  return (
    <Box as="section" aria-roledescription="carrusel" aria-label="Destacados" position="relative" mt={{ base: "-66px", lg: "-76px" }} h="calc(100svh - 34px)" minH={{ base: "620px", md: "540px" }} maxH="1080px" overflow="hidden" bg="brand.deep" color="white" {...gestos}>
      {SLIDES.map((s, i) => (
        <Box key={s.id} aria-hidden={i !== actual} position="absolute" inset={0} opacity={i === actual ? 1 : 0} transition="opacity .8s ease">
          {s.olas ? (
            <Mar activo={i === actual} zoom={0.66} x={0.34} y={0.47} xMobile={0.36} />
          ) : (
            <picture>
              <source media="(max-width: 47.99em)" srcSet={s.imageMobile} />
              <Image src={s.image} alt="" loading={i === inicial ? "eager" : "lazy"} w="100%" h="100%" objectFit="cover" objectPosition={{ base: "100% 50%", md: "50% 50%" }} />
            </picture>
          )}
        </Box>
      ))}
      {/* Sombra arriba para la navbar y abajo para el texto */}
      <Box position="absolute" inset={0} pointerEvents="none" bg="linear-gradient(to bottom, rgba(5,20,46,.82), rgba(5,20,46,.66) 76px, rgba(5,20,46,0) 26%, rgba(5,20,46,0) 40%, rgba(5,20,46,.86) 92%)" />
      <Box position="absolute" inset={0} pointerEvents="none" display={{ base: "none", md: "block" }} bg="linear-gradient(to right, rgba(5,20,46,.6), rgba(5,20,46,0) 52%)" />
      <Box aria-hidden={!slide.olas} position="absolute" inset={0} opacity={slide.olas ? 1 : 0} transition="opacity .8s ease" pointerEvents="none"><FotoOlas /></Box>

      <Flex position="relative" h="100%" direction="column" justify="flex-end" px={{ base: 5, md: 8, lg: 12 }} maxW="1496px" mx="auto" pointerEvents="none">
        <Box ref={textoRef} key={slide.id} mb={{ base: "88px", md: "96px" }} pointerEvents="auto" w="fit-content">
          <Text as="h1" fontFamily="heading" fontSize={{ base: "clamp(80px, 24vw, 120px)", md: "clamp(112px, min(13vw, 23vh), 210px)" }} lineHeight={0.84} letterSpacing="0" textTransform="uppercase">
            {slide.title.map((l) => <Box as="span" key={l} display="block" overflow="hidden" pt="0.1em" mt="-0.1em"><Box as="span" display="block" data-linea>{l}</Box></Box>)}
          </Text>
          <Flex align={{ base: "flex-start", md: "center" }} direction={{ base: "column", md: "row" }} gap={{ base: 4, md: 7 }} mt={{ base: 4, md: 5 }}>
            <Button data-sube bg="white" color="brand.ocean" h="56px" px={8} fontSize="16px" fontWeight={700} letterSpacing="normal" textTransform="none" borderRadius="full" rightIcon={<ArrowRight size={19} />} transition="transform .16s cubic-bezier(.23,1,.32,1), background-color .16s ease" _hover={{ bg: "brand.sky", color: "brand.dark" }} _active={{ transform: "scale(.97)" }} _focusVisible={{ boxShadow: "0 0 0 3px var(--chakra-colors-brand-sky)" }} onClick={() => navigate(slide.link)}>
              Comprar ahora
            </Button>
            <Box data-sube fontSize={{ base: "15px", md: "17px" }} fontWeight={500} lineHeight={1.45}><Text>{slide.eyebrow}</Text><Text>{slide.nota.text}</Text></Box>
          </Flex>
        </Box>
      </Flex>

      <HStack position="absolute" bottom={{ base: 4, md: 6 }} left={{ base: "56%", md: "50%" }} transform="translateX(-50%)" spacing={1} px={1} bg="rgba(5,20,46,0.6)" borderRadius="full">
        <IconButton {...control} aria-label="Anterior" icon={<ChevronLeft size={22} />} onClick={() => ir(actual - 1)} />
        {SLIDES.map((s, i) => (
          <Box as="button" key={s.id} aria-label={`Ver ${s.title.join(" ")}`} aria-current={i === actual} w={i === actual ? "64px" : "30px"} h="44px" px="4px" onClick={() => ir(i)} _focusVisible={{ outline: "3px solid white" }}>
            <Progreso activo={i === actual} detenido={detenido} quieto={quieto} alTerminar={() => ir(actual + 1)} />
          </Box>
        ))}
        <IconButton {...control} aria-label="Siguiente" icon={<ChevronRight size={22} />} onClick={() => ir(actual + 1)} />
        {!quieto && <IconButton {...control} aria-label={pausado ? "Reproducir" : "Pausar"} icon={pausado ? <Play size={17} /> : <Pause size={17} />} onClick={() => setPausado(!pausado)} />}
      </HStack>
    </Box>
  );
};

export default HeroCarousel;
