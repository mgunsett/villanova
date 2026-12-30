import { useState } from "react";
import { useCart } from "../context/CartContext";
import { SIZES } from "../utils/constants";
import { getAvailableColorsForSize, getProductSizeTotals, getTotalStock, getVariantStock } from "../utils/inventory";

// Talle, color y stock del destacado. El botón siempre responde: si falta elegir algo, lo dice.
export const useCompra = (product) => {
  const [talle, setTalle] = useState(null);
  const [color, setColor] = useState(null);
  const [aviso, setAviso] = useState("");
  const { addItem } = useCart();

  const totales = getProductSizeTotals(product);
  const conStock = talle ? getAvailableColorsForSize(product, talle).map((c) => c.value) : null;
  const talles = SIZES.filter((s) => s.key in totales).map((s) => ({ value: s.key, label: s.label, hay: totales[s.key] > 0 }));
  const colores = (product?.colors || []).map((c) => ({ value: c, label: c, hay: conStock ? conStock.includes(c) : Object.keys(totales).some((t) => getAvailableColorsForSize(product, t).some((x) => x.value === c)) }));
  const total = getTotalStock(product);
  const elegido = talle && (color || !colores.length) ? getVariantStock(product, talle, color) : null;

  let stock = "";
  if (elegido !== null && elegido <= 5) stock = elegido === 1 ? "Queda 1 de esta combinación" : `Quedan ${elegido} de esta combinación`;
  else if (elegido === null && total > 0 && total <= 10) stock = `Quedan ${total} en total`;

  const elegirTalle = (t) => {
    setTalle(t);
    setAviso("");
    if (color && !getAvailableColorsForSize(product, t).some((c) => c.value === color)) setColor(null);
  };
  const elegirColor = (c) => { setColor(c); setAviso(""); };
  const comprar = () => {
    if (!talle) return setAviso("Elegí un talle para comprar");
    if (colores.length && !color) return setAviso("Elegí un color para comprar");
    return addItem(product, talle, color);
  };

  return { talle, color, talles, colores, stock, aviso, agotado: total === 0, elegirTalle, elegirColor, comprar };
};
