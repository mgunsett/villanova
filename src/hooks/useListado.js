import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { SIZES } from "../utils/constants";
import { getProductSizeTotals } from "../utils/inventory";
import { getProductPrice } from "../utils/products";

// Filtro por talle con stock y orden por precio. Se guardan en la dirección, para no perderlos al volver de un producto. Los productos ya vienen del más nuevo al más viejo.
export const useListado = (productos) => {
  const [params, setParams] = useSearchParams();
  const talle = SIZES.find((s) => s.key === params.get("talle"))?.key || null;
  const orden = ["menor", "mayor"].includes(params.get("orden")) ? params.get("orden") : "nuevo";
  const poner = (clave, valor) => setParams((p) => { if (valor) p.set(clave, valor); else p.delete(clave); return p; }, { replace: true });
  const talles = useMemo(() => SIZES.filter((s) => productos.some((p) => getProductSizeTotals(p)[s.key] > 0)), [productos]);
  const lista = useMemo(() => {
    const l = talle ? productos.filter((p) => getProductSizeTotals(p)[talle] > 0) : [...productos];
    if (orden !== "nuevo") l.sort((a, b) => (orden === "menor" ? 1 : -1) * (getProductPrice(a) - getProductPrice(b)));
    return l;
  }, [productos, talle, orden]);
  return { lista, talles, talle, orden, setOrden: (o) => poner("orden", o === "nuevo" ? null : o), elegirTalle: (t) => poner("talle", t === talle ? null : t) };
};
