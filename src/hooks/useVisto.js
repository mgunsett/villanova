import { useEffect, useRef, useState } from "react";

// true si el elemento toca la pantalla, agrandada con "margen". null hasta la primera medición.
export const useVisto = (margen) => {
  const ref = useRef(null);
  const [visto, setVisto] = useState(null);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisto(e.isIntersecting), { rootMargin: margen });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [margen]);
  return [ref, visto];
};
