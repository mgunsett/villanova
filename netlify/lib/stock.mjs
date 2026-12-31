import { FieldValue } from "firebase-admin/firestore";
import { DEFAULT_COLOR_KEY, applyVariantEdits, buildInventoryPayload, syncVariantStockShape } from "../../src/utils/inventory";
import { getSizeLabel } from "../../src/utils/constants";
import { normalizeProduct } from "../../src/utils/products";
import { ApiError } from "./http.mjs";

/* Los dos stocks: "store" lo comparten el local y la web, "wholesale" es el de venta por mayor.
   El mayorista va en su propia colección porque los productos se leen sin iniciar sesión */
export const DEPOTS = ["store", "wholesale"];
export const depotOf = (order) => (order.channel === "wholesale" ? "wholesale" : "store");

const toWholesale = (product, data = {}) => ({
  ...product,
  price: Number(data.price) || 0,
  salePrice: null,
  variantStock: syncVariantStockShape(data.variantStock, Object.keys(product.variantStock), product.colors),
});

/*
 * Stock de los productos de un pedido dentro de una transacción.
 * Firestore exige leer todo antes de escribir: load() primero, save() al final.
 */
export const loadStock = async (tx, db, items, depot = "store") => {
  const ids = [...new Set(items.map((i) => i.productId))];
  const refs = ids.map((id) => db.collection("products").doc(id));
  const snaps = refs.length ? await tx.getAll(...refs) : [];
  const wholesale = depot === "wholesale";
  const wholesaleRef = (id) => db.collection("wholesale").doc(id);
  const extras = new Map(wholesale && ids.length
    ? (await tx.getAll(...ids.map(wholesaleRef))).map((snap) => [snap.id, snap.data()])
    : []);
  const products = new Map(snaps.map((snap) => {
    if (!snap.exists) return [snap.id, null];
    const product = normalizeProduct({ id: snap.id, ...snap.data() });
    return [snap.id, wholesale ? toWholesale(product, extras.get(snap.id)) : product];
  }));
  const touched = new Set();

  const getVariant = ({ productId, size, color }) => {
    const product = products.get(productId);
    if (!product) return null;

    const colorKey = product.colors.length ? color : DEFAULT_COLOR_KEY;
    if (product.colors.length ? !product.colors.includes(color) : color) return null;

    const variantStock = applyVariantEdits(product.variantStock, product.colors);
    return { product, colorKey, current: variantStock[size]?.[colorKey] };
  };

  const setVariant = ({ product, colorKey }, size, value) => {
    products.set(product.id, {
      ...product,
      ...buildInventoryPayload({
        variantStock: applyVariantEdits(product.variantStock, product.colors, { [size]: { [colorKey]: value } }),
        colors: product.colors,
      }),
    });
    touched.add(product.id);
  };

  return {
    getProduct: (id) => products.get(id),

    /* El producto, si todavía tiene esa variante */
    requireVariant: (line) => {
      const variant = getVariant(line);
      if (variant?.current == null) throw new ApiError(409, "VARIANT_CHANGED", "Ese talle o color ya no existe en el producto");
      return variant.product;
    },

    /* Descuenta todas las unidades o lanza OUT_OF_STOCK */
    take: (lines) => {
      lines.forEach((line) => {
        const variant = getVariant(line);
        if (!variant || !(variant.current >= line.quantity)) {
          const name = variant?.product.name || line.name || "un producto";
          const detail = [line.size && `talle ${getSizeLabel(line.size)}`, line.color].filter(Boolean).join(", ");
          throw new ApiError(409, "OUT_OF_STOCK", `No queda stock suficiente de ${name} (${detail})`);
        }
        setVariant(variant, line.size, variant.current - line.quantity);
      });
    },

    /* Devuelve las unidades. Si la variante ya no existe, no hay dónde devolverlas */
    giveBack: (lines) => {
      lines.forEach((line) => {
        const variant = getVariant(line);
        if (!variant) {
          console.warn("No se pudo devolver stock: la variante ya no existe", line);
          return;
        }
        setVariant(variant, line.size, (variant.current || 0) + line.quantity);
      });
    },

    save: () => {
      touched.forEach((id) => {
        const { colors, variantStock, sizes } = products.get(id);
        if (wholesale) {
          tx.set(wholesaleRef(id), { variantStock, updatedAt: FieldValue.serverTimestamp() }, { mergeFields: ["variantStock", "updatedAt"] });
          return;
        }
        tx.update(db.collection("products").doc(id), {
          colors, variantStock, sizes, updatedAt: FieldValue.serverTimestamp(),
        });
      });
    },
  };
};

export const addMovements = (tx, db, items, type, reason, depot = "store") => {
  items.forEach((item) => {
    tx.set(db.collection("stockMovements").doc(), {
      productId: item.productId,
      productName: item.name,
      sizeKey: item.size,
      colorKey: item.color || null,
      quantity: item.quantity,
      type,
      reason,
      depot,
      createdAt: FieldValue.serverTimestamp(),
    });
  });
};
