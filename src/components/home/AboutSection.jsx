import { useLayoutEffect, useRef } from "react";
import { Box, Flex, Grid, Image, Text, usePrefersReducedMotion } from "@chakra-ui/react";
import { keyframes } from "@emotion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import local1 from "../../assets/local-1.webp";
import local2 from "../../assets/local-2.webp";
import local3 from "../../assets/local-3.webp";

gsap.registerPlugin(ScrollTrigger);

const TEXTOS = [
  "En Vilanova creemos que vestirse bien va más allá de las tendencias. Vendemos indumentaria masculina de primeras marcas, línea surf y skate, para quienes buscan comodidad sin perder estilo.",
  "Vestirse bien tiene que estar al alcance de todos, por eso ofrecemos productos de calidad a precios accesibles.",
];

const DATOS = [
  { num: "100%", label: "Calidad" },
  { num: "+4500", label: "Seguidores" },
  { num: "+3", label: "Años de experiencia" },
];

// Por ahora son recortes de la misma foto. Para cambiarlas, reemplazar los archivos local-1, 2 y 3.
const FOTOS = [
  { src: local1, alt: "El local de Vilanova por dentro, con el mostrador y los percheros" },
  { src: local2, alt: "Perchero de remeras y mostrador del local" },
  { src: local3, alt: "Perchero de buzos y camperas del local" },
];

const pasar = keyframes`to { transform: translateX(-50%); }`;

// Borde de agua, bajo y lento. Dos tramos iguales: al correr la mitad, el dibujo se repite sin cortes.
const Ola = ({ color, alto, dur, fase = 0 }) => (
  <Box aria-hidden position="absolute" left={0} right={0} bottom="-1px" h={alto} overflow="hidden" pointerEvents="none">
    <Box as="svg" viewBox="0 0 2400 100" preserveAspectRatio="none" w={{ base: "400%", md: "200%" }} h="100%" display="block" color={color} animation={`${pasar} ${dur}s linear infinite`} sx={{ animationDelay: `-${fase}s`, "@media (prefers-reduced-motion: reduce)": { animation: "none" } }}>
      <path fill="currentColor" d="M0 50C200 0 400 0 600 50S1000 100 1200 50C1400 0 1600 0 1800 50S2200 100 2400 50V101H0Z" />
    </Box>
  </Box>
);

// Posición de cada foto dentro de la composición. La grande va atrás y las chicas la pisan.
const LUGARES = [
  { top: 0, right: 0, w: { base: "74%", md: "68%" }, h: "88%" },
  { top: "13%", left: 0, w: { base: "42%", md: "40%" }, h: "36%" },
  { bottom: 0, left: { base: "10%", md: "12%" }, w: { base: "50%", md: "46%" }, h: "40%" },
];

// Texto a la izquierda y las tres fotos superpuestas a la derecha, con un leve desfase al bajar.
const AboutSection = () => {
  const ref = useRef(null);
  const quieto = usePrefersReducedMotion();

  useLayoutEffect(() => {
    if (quieto) return undefined;
    const ctx = gsap.context(() => {
      gsap.utils.toArray("[data-foto]").forEach((el, i) => {
        const y = [0, 34, 18][i];
        if (y) gsap.fromTo(el, { y }, { y: -y, ease: "none", scrollTrigger: { trigger: "[data-fotos]", start: "top bottom", end: "bottom top", scrub: 0.8 } });
      });
    }, ref);
    return () => ctx.revert();
  }, [quieto]);

  return (
    <Box id="about" as="section" aria-label="Quiénes somos" ref={ref} position="relative" bg="brand.deep" color="white" overflow="hidden">
      <Grid templateColumns={{ base: "1fr", lg: "1fr 1.1fr" }} gap={{ base: 10, lg: 12 }} maxW="1364px" mx="auto" px={{ base: 4, md: 8 }} pt={{ base: 14, md: 24 }} pb={{ base: "92px", md: "150px" }} alignItems="center">
        <Box>
          <Text fontSize={{ base: "14px", md: "16px" }} fontWeight={700} letterSpacing={{ base: "0.12em", md: "0.2em" }} textTransform="uppercase">Quiénes somos</Text>
          <Text as="h2" fontFamily="heading" fontWeight={400} fontSize={{ base: "clamp(40px, 12.5vw, 54px)", md: "84px", xl: "104px" }} lineHeight={0.92} letterSpacing="0.01em" mt={3}>Surf, skate & <Text as="span" color="brand.sky">estilo</Text></Text>
          <Box fontSize={{ base: "17px", md: "18px" }} lineHeight={1.7} maxW="52ch" mt={{ base: 5, md: 7 }}>{TEXTOS.map((t, i) => <Text key={t} mt={i ? 4 : 0}>{t}</Text>)}</Box>
          <Flex as="ul" listStyleType="none" columnGap={{ base: 6, md: 10 }} mt={{ base: 7, md: 9 }}>
            {DATOS.map((d) => (
              <Box as="li" key={d.label}>
                <Text fontFamily="heading" fontSize={{ base: "38px", md: "52px" }} lineHeight={1} color="brand.sky">{d.num}</Text>
                <Text fontSize={{ base: "14px", md: "16px" }} lineHeight={1.3} mt={1}>{d.label}</Text>
              </Box>
            ))}
          </Flex>
        </Box>
        <Box data-fotos position="relative" h={{ base: "430px", md: "640px" }} w="100%" maxW="680px" mx="auto">
          {FOTOS.map((f, i) => (
            <Box key={f.src} data-foto position="absolute" {...LUGARES[i]} borderRadius="xl" overflow="hidden" boxShadow={i ? { base: "0 0 0 6px var(--chakra-colors-brand-deep)", md: "0 0 0 10px var(--chakra-colors-brand-deep)" } : "none"}>
              <Image src={f.src} alt={f.alt} w="100%" h="100%" objectFit="cover" objectPosition={i ? "50% 45%" : "50% 40%"} loading="lazy" />
            </Box>
          ))}
        </Box>
      </Grid>
      <Ola color="brand.ocean" alto={{ base: "38px", md: "58px" }} dur={70} fase={20} />
      <Ola color="brand.light" alto={{ base: "24px", md: "36px" }} dur={55} />
    </Box>
  );
};

export default AboutSection;
