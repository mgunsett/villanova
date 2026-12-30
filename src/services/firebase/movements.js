import {
  collection, getDocs, query, orderBy,
  where, limit,
} from "firebase/firestore";
import { db } from "./config";

const MOVEMENTS_COL = "stockMovements";

export const getMovements = async (filters = {}) => {
  const constraints = [];
  if (filters.productId) constraints.push(where("productId", "==", filters.productId));
  if (filters.type) constraints.push(where("type", "==", filters.type));
  constraints.push(orderBy("createdAt", "desc"));
  if (filters.limit) constraints.push(limit(filters.limit));

  const snap = await getDocs(query(collection(db, MOVEMENTS_COL), ...constraints));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};
