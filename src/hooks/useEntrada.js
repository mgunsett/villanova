import { useLayoutEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@chakra-ui/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Las tarjetas entran una sola vez, al llegar a la sección.
export const useEntrada = (listo) => {
  const ref = useRef(null);
  const quieto = usePrefersReducedMotion();
  useLayoutEffect(() => {
    if (!listo || quieto) return undefined;
    const ctx = gsap.context(() => {
      gsap.from("[data-entra]", { y: 20, opacity: 0, duration: 0.5, stagger: 0.05, ease: "power3.out", clearProps: "transform,opacity", scrollTrigger: { trigger: ref.current, start: "top 85%", once: true } });
    }, ref);
    return () => ctx.revert();
  }, [listo, quieto]);
  return ref;
};
