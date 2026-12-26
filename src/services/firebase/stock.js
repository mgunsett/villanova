import { collection, doc, runTransaction, serverTimestamp } from "firebase/firestore";
import { db } from "./config";
import {
  DEFAULT_COLOR_KEY,
  applyVariantEdits,
  buildInventoryPayload,
} from "../../utils/inventory";
import { normalizeProduct } from "../../utils/products";

const readProduct = async (transaction, ref) => {
  const snap = await transaction.get(ref);
  if (!snap.exists()) throw new Error("El producto ya no existe");
  return normalizeProduct({ id: snap.id, ...snap.data() });
};

/* Guarda solo las variantes editadas, sobre el stock vigente en la base */
export const saveStockEdits = (productId, edits) => {
  const ref = doc(db, "products", productId);

  return runTransaction(db, async (transaction) => {
    const { variantStock, colors } = await readProduct(transaction, ref);
    const inventory = buildInventoryPayload({
      variantStock: applyVariantEdits(variantStock, colors, edits),
      colors,
    });
    transaction.update(ref, { ...inventory, updatedAt: serverTimestamp() });
    return inventory;
  });
};

/* Suma o resta stock y registra el movimiento en la misma transacción */
export const registerStockMovement = (productId, { sizeKey, colorKey, quantity, type, reason }) => {
  const ref = doc(db, "products", productId);
  const movementRef = doc(collection(db, "stockMovements"));

  return runTransaction(db, async (transaction) => {
    const product = await readProduct(transaction, ref);
    const stockKey = colorKey || DEFAULT_COLOR_KEY;
    const current = applyVariantEdits(product.variantStock, product.colors)[sizeKey]?.[stockKey];

    if (current == null) throw new Error("La variante cambió. Recargá la página e intentá de nuevo");
    if (type === "out" && quantity > current) {
      throw new Error(`Solo hay ${current} unidades para descontar`);
    }

    const inventory = buildInventoryPayload({
      variantStock: applyVariantEdits(product.variantStock, product.colors, {
        [sizeKey]: { [stockKey]: type === "in" ? current + quantity : current - quantity },
      }),
      colors: product.colors,
    });

    transaction.update(ref, { ...inventory, updatedAt: serverTimestamp() });
    transaction.set(movementRef, {
      productId,
      productName: product.name,
      sizeKey,
      colorKey: colorKey || null,
      quantity,
      type,
      reason,
      createdAt: serverTimestamp(),
    });
    return inventory;
  });
};
