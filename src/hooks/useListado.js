import { useMemo, useState } from "react";
import { SIZES } from "../utils/constants";
import { getProductSizeTotals } from "../utils/inventory";
import { getProductPrice } from "../utils/products";

// Filtro por talle con stock y orden por precio. Los productos ya vienen del más nuevo al más viejo.
export const useListado = (productos) => {
  const [talle, setTalle] = useState(null);
  const [orden, setOrden] = useState("nuevo");
  const talles = useMemo(() => SIZES.filter((s) => productos.some((p) => getProductSizeTotals(p)[s.key] > 0)), [productos]);
  const lista = useMemo(() => {
    const l = talle ? productos.filter((p) => getProductSizeTotals(p)[talle] > 0) : [...productos];
    if (orden !== "nuevo") l.sort((a, b) => (orden === "menor" ? 1 : -1) * (getProductPrice(a) - getProductPrice(b)));
    return l;
  }, [productos, talle, orden]);
  return { lista, talles, talle, orden, setOrden, elegirTalle: (t) => setTalle((x) => (x === t ? null : t)) };
};
