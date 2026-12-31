import { STORE_WHATSAPP } from "./phone";

// Piezas que comparten Preguntas frecuentes y Venta por mayor.
export const wa = (texto) => ({ as: "a", href: `https://wa.me/${STORE_WHATSAPP}?text=${encodeURIComponent(texto)}`, target: "_blank", rel: "noopener noreferrer" });
export const boton = {
  display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 3, minH: { base: "54px", md: "58px" }, px: { base: 6, md: 8 }, borderRadius: "md", fontSize: "17px", fontWeight: 700,
  transition: "background .2s ease, color .2s ease, transform .16s cubic-bezier(.23,1,.32,1)", _active: { transform: "scale(.98)" }, _focusVisible: { boxShadow: "0 0 0 3px var(--chakra-colors-brand-sky)" },
};
export const titulo = { as: "h2", fontFamily: "heading", fontWeight: 400, lineHeight: 0.94, letterSpacing: "0.01em" };

export const foco = { boxShadow: "0 0 0 3px var(--chakra-colors-brand-sky)" };

// Borde de campos y botones de cantidad.
export const LINEA = "#C9D2DC";
