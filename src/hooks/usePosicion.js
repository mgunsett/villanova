import { useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const lugares = new Map();

// Las páginas nuevas abren desde arriba. Al volver atrás, cuando "listo" es true, se retoma el lugar donde se había quedado.
export const usePosicion = (listo) => {
  const { key } = useLocation();
  const volver = useRef(useNavigationType() === "POP");
  const ubicado = useRef(false);
  useLayoutEffect(() => { if (!volver.current) window.scrollTo({ top: 0, behavior: "instant" }); }, []);
  useLayoutEffect(() => {
    if (!listo || ubicado.current) return;
    ubicado.current = true;
    if (volver.current && lugares.has(key)) window.scrollTo({ top: lugares.get(key), behavior: "instant" });
  }, [listo, key]);
  // Con useLayoutEffect deja de escuchar antes de que la página siguiente suba el scroll.
  useLayoutEffect(() => {
    const guardar = () => { if (ubicado.current) lugares.set(key, window.scrollY); };
    window.addEventListener("scroll", guardar, { passive: true });
    return () => window.removeEventListener("scroll", guardar);
  }, [key]);
};
