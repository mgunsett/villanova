import { collection, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "./config";

const LAST_MOVEMENTS = 300;

const SOURCES = {
  products: () => collection(db, "products"),
  users: () => collection(db, "users"),
  orders: () => query(collection(db, "orders"), orderBy("createdAt", "desc")),
  movements: () => query(collection(db, "stockMovements"), orderBy("createdAt", "desc"), limit(LAST_MOVEMENTS)),
};

/* Mantiene el panel al día: después de la primera carga, Firestore solo manda lo que cambia */
export const subscribeToPanel = (onData, onError) => {
  const stops = Object.entries(SOURCES).map(([key, source]) => onSnapshot(
    source(),
    (snap) => onData(key, snap.docs.map((d) => ({ ...d.data({ serverTimestamps: "estimate" }), id: d.id }))),
    onError,
  ));
  return () => stops.forEach((stop) => stop());
};
