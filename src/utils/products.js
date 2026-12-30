import {
  getSizeTotalsFromVariantStock,
  normalizeColorList,
  normalizeSizeTotals,
  normalizeVariantStock,
} from "./inventory";

/* Precio que paga el cliente. Lo usan la tienda y el servidor */
export const getProductPrice = (product) => product.salePrice || product.price;

/* Normaliza un documento de Firestore para que siempre tenga la forma esperada */
export const normalizeProduct = (raw) => ({
  ...raw,
  name:        raw.name        || "Sin nombre",
  price:       Number(raw.price) || 0,
  salePrice:   raw.salePrice != null ? Number(raw.salePrice) : null,
  category:    raw.category    || "",
  description: raw.description || "",
  images:      Array.isArray(raw.images) ? raw.images : raw.image ? [raw.image] : [],
  colors:      normalizeColorList(
                 Array.isArray(raw.colors)
                   ? raw.colors
                   : typeof raw.color === "string" && raw.color.trim()
                     ? [raw.color.trim()]
                     : []
               ),
  variantStock: normalizeVariantStock(
                  raw.variantStock,
                  (raw.sizes && typeof raw.sizes === "object" && !Array.isArray(raw.sizes))
                    ? raw.sizes
                    : Array.isArray(raw.sizes)
                      ? Object.fromEntries(raw.sizes.map((s) => [s, 99]))
                      : {},
                  raw.colors
                ),
  sizes:       getSizeTotalsFromVariantStock(
                 normalizeVariantStock(
                   raw.variantStock,
                   (raw.sizes && typeof raw.sizes === "object" && !Array.isArray(raw.sizes))
                     ? raw.sizes
                     : Array.isArray(raw.sizes)
                       ? Object.fromEntries(raw.sizes.map((s) => [s, 99]))
                       : {},
                   raw.colors
                 ),
                 normalizeSizeTotals(raw.sizes)
               ),
  featured:    raw.featured === true,
  active:      raw.active !== false,
});
