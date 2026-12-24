import { FieldValue } from "firebase-admin/firestore";
import { DEFAULT_COLOR_KEY, applyVariantEdits, buildInventoryPayload } from "../../src/utils/inventory";
import { normalizeProduct } from "../../src/utils/products";
import { ApiError } from "./http.mjs";

/*
 * Stock de los productos de un pedido dentro de una transacción.
 * Firestore exige leer todo antes de escribir: load() primero, save() al final.
 */
export const loadStock = async (tx, db, items) => {
  const ids = [...new Set(items.map((i) => i.productId))];
  const refs = ids.map((id) => db.collection("products").doc(id));
  const snaps = refs.length ? await tx.getAll(...refs) : [];
  const products = new Map(snaps.map((snap) => [
    snap.id,
    snap.exists ? normalizeProduct({ id: snap.id, ...snap.data() }) : null,
  ]));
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

    /* Descuenta todas las unidades o lanza OUT_OF_STOCK */
    take: (lines) => {
      lines.forEach((line) => {
        const variant = getVariant(line);
        if (!variant || !(variant.current >= line.quantity)) {
          const name = variant?.product.name || line.name || "un producto";
          const detail = [line.size && `talle ${line.size}`, line.color].filter(Boolean).join(", ");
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
        tx.update(db.collection("products").doc(id), {
          colors, variantStock, sizes, updatedAt: FieldValue.serverTimestamp(),
        });
      });
    },
  };
};

export const addMovements = (tx, db, items, type, reason) => {
  items.forEach((item) => {
    tx.set(db.collection("stockMovements").doc(), {
      productId: item.productId,
      productName: item.name,
      sizeKey: item.size,
      colorKey: item.color || null,
      quantity: item.quantity,
      type,
      reason,
      createdAt: FieldValue.serverTimestamp(),
    });
  });
};
