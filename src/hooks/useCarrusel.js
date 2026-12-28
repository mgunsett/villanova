import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@chakra-ui/react";
import { gsap } from "gsap";

// El avance lo marca la animación de la barra de progreso (onAnimationEnd => siguiente).
export const useCarrusel = (total, inicial = 0) => {
  const [actual, setActual] = useState(inicial);
  const [pausado, setPausado] = useState(false);
  const [encima, setEncima] = useState(false);
  const textoRef = useRef(null);
  const quieto = usePrefersReducedMotion();

  const ir = useCallback((i) => setActual((i + total) % total), [total]);

  useLayoutEffect(() => {
    if (quieto) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo("[data-linea]", { yPercent: 105 }, { yPercent: 0, duration: 0.8, stagger: 0.09, ease: "power4.out", clearProps: "transform" });
      gsap.fromTo("[data-sube]", { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, stagger: 0.06, delay: 0.15, ease: "power3.out", clearProps: "transform,opacity" });
    }, textoRef);
    return () => ctx.revert();
  }, [actual, quieto]);

  // Deslizar con el dedo
  const x0 = useRef(null);
  const gestos = {
    onTouchStart: (e) => { x0.current = e.touches[0].clientX; },
    onTouchEnd: (e) => {
      if (x0.current === null) return;
      const dx = e.changedTouches[0].clientX - x0.current;
      x0.current = null;
      if (Math.abs(dx) > 50) ir(actual + (dx < 0 ? 1 : -1));
    },
    onMouseEnter: () => setEncima(true),
    onMouseLeave: () => setEncima(false),
  };

  return { actual, ir, pausado, setPausado, detenido: pausado || encima, quieto, textoRef, gestos };
};
