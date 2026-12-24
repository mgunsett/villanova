import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { initializeFirestore } from "firebase-admin/firestore";

const ADMIN_ROLES = ["admin", "Propietario"];

/* FIREBASE_SERVICE_ACCOUNT acepta el JSON tal cual o codificado en base64 */
const readServiceAccount = () => {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
  if (!raw) throw new Error("Falta la variable FIREBASE_SERVICE_ACCOUNT");
  return JSON.parse(raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8"));
};

let db;

const getApp = () => getApps()[0] || initializeApp({ credential: cert(readServiceAccount()) });

export const getDb = () => {
  // REST arranca más rápido que gRPC en una función, pero el emulador no lo admite
  db ??= initializeFirestore(getApp(), { preferRest: !process.env.FIRESTORE_EMULATOR_HOST });
  return db;
};

/* Devuelve el uid de quien llama, o null si no inició sesión o el token no es válido */
export const getUserId = async (req) => {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return null;
  try {
    return (await getAuth(getApp()).verifyIdToken(token)).uid;
  } catch {
    return null;
  }
};

export const isAdminUser = async (uid) => {
  if (!uid) return false;
  const snap = await getDb().collection("users").doc(uid).get();
  return ADMIN_ROLES.includes(snap.data()?.role);
};
