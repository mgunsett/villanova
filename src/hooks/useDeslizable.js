import { useCallback, useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@chakra-ui/react";

// Lista con scroll horizontal: indica si está en una punta y avanza de a un elemento.
export const useDeslizable = () => {
  const ref = useRef(null);
  const quieto = usePrefersReducedMotion();
  const [puntas, setPuntas] = useState({ inicio: true, fin: false });

  const medir = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const inicio = el.scrollLeft < 8;
    const fin = el.scrollLeft + el.clientWidth > el.scrollWidth - 8;
    setPuntas((p) => (p.inicio === inicio && p.fin === fin ? p : { inicio, fin }));
  }, []);

  useEffect(() => {
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [medir]);

  const mover = (dir) => {
    const el = ref.current;
    const [a, b] = el.children;
    el.scrollBy({ left: dir * (b.offsetLeft - a.offsetLeft), behavior: quieto ? "auto" : "smooth" });
  };

  return { ref, medir, mover, ...puntas };
};
