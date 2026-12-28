import { useLayoutEffect, useRef } from "react";
import { Box, Grid, Text, usePrefersReducedMotion } from "@chakra-ui/react";
import { keyframes } from "@emotion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Package, CreditCard, ShieldCheck, Truck } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

const TRUST_ITEMS = [
  { icon: Truck,       title: "Envíos a todo el país", desc: "Cualquier punto de Argentina" },
  { icon: CreditCard,  title: "Todas las tarjetas",    desc: "3 cuotas sin interés" },
  { icon: ShieldCheck, title: "Compra segura",         desc: "Tus datos siempre protegidos" },
  { icon: Package,     title: "Empaque cuidado",       desc: "Cada prenda llega perfecta a tu puerta" },
];

const oleaje = keyframes`from { transform: translateX(0); } to { transform: translateX(-50%); }`;
// Dos períodos iguales: al correrse la mitad, el dibujo empalma solo.
const OLA = "M0 30C180 30 180 6 360 6S540 30 720 30 900 6 1080 6 1260 30 1440 30 1620 6 1800 6 1980 30 2160 30 2340 6 2520 6 2700 30 2880 30V48H0Z";

const Ola = ({ opacity, segundos }) => (
  <Box as="svg" viewBox="0 0 2880 48" preserveAspectRatio="none" position="absolute" left={0} bottom="-1px" w={{ base: "400%", md: "200%" }} h="100%" fill="brand.light" opacity={opacity} animation={`${oleaje} ${segundos}s linear infinite`} sx={{ "@media (prefers-reduced-motion: reduce)": { animation: "none" } }}>
    <path d={OLA} />
  </Box>
);

// Dos olas a distinta velocidad. Arriba van dadas vuelta.
const Borde = ({ arriba = false }) => (
  <Box aria-hidden position="absolute" insetX={0} top={arriba ? 0 : "auto"} bottom={arriba ? "auto" : 0} h={{ base: "30px", md: "44px" }} transform={arriba ? "rotate(180deg)" : "none"} pointerEvents="none">
    <Ola opacity={0.35} segundos={19} />
    <Ola opacity={1} segundos={28} />
  </Box>
);

// Bloque azul entre los más vendidos y el destacado, con olas en los dos bordes.
const TrustBanner = () => {
  const ref = useRef(null);
  const quieto = usePrefersReducedMotion();

  useLayoutEffect(() => {
    if (quieto) return undefined;
    const ctx = gsap.context(() => {
      gsap.from("[data-item]", {
        y: 16, opacity: 0, duration: 0.5, stagger: 0.06, ease: "power3.out", clearProps: "transform,opacity",
        scrollTrigger: { trigger: ref.current, start: "top 90%", once: true },
      });
    }, ref);
    return () => ctx.revert();
  }, [quieto]);

  return (
    <Box as="section" aria-label="Por qué comprar en Vilanova" ref={ref} position="relative" overflow="hidden" bg="brand.ocean" color="white">
      <Borde arriba />
      <Grid as="ul" listStyleType="none" templateColumns={{ base: "1fr", md: "1fr 1fr", xl: "1.1fr 1fr 1fr 1.15fr" }} columnGap={10} rowGap={{ base: 5, md: 8 }} maxW="1400px" mx="auto" px={{ base: 5, md: 8, xl: 12 }} py={{ base: "68px", md: "96px" }}>
        {TRUST_ITEMS.map((item) => (
          <Box as="li" key={item.title} data-item display="flex" alignItems="flex-start" gap={4}>
            <Box flexShrink={0} pt="1px"><item.icon size={34} strokeWidth={1.5} /></Box>
            <Box>
              <Text fontFamily="heading" fontSize={{ base: "27px", md: "31px" }} lineHeight={1} letterSpacing="0.01em">{item.title}</Text>
              <Text fontSize="16px" lineHeight={1.45} mt={1.5}>{item.desc}</Text>
            </Box>
          </Box>
        ))}
      </Grid>
      <Borde />
    </Box>
  );
};

export default TrustBanner;
