import { cert, getApps, initializeApp } from "firebase-admin/app";
import { initializeFirestore } from "firebase-admin/firestore";
import { createRemoteJWKSet, decodeJwt, jwtVerify } from "jose";
import { ApiError } from "./http.mjs";

export const OWNER_ROLE = "Propietario";
const ADMIN_ROLES = ["admin", OWNER_ROLE];

/* El código llega al navegador para saber qué corregir en Netlify, sin mostrar el valor */
const configError = (code, detail) => {
  console.error(`FIREBASE_SERVICE_ACCOUNT: ${detail}`);
  return new ApiError(500, code, "Hubo un problema en el servidor. Intentá de nuevo.");
};

/* Acepta el JSON tal cual o en base64. Al pegarlo, los \n de la clave privada
   pueden quedar como saltos de línea reales, que JSON no admite dentro de un texto */
export const readServiceAccount = (raw = process.env.FIREBASE_SERVICE_ACCOUNT) => {
  const value = raw?.trim();
  if (!value) throw configError("FIREBASE_KEY_MISSING", "la variable no está cargada");

  let account;
  try {
    const json = value.startsWith("{") ? value : Buffer.from(value, "base64").toString("utf8");
    account = JSON.parse(json.replace(/"[^"]*"/g, (text) => text.replace(/\r?\n/g, "\\n")));
  } catch {
    throw configError("FIREBASE_KEY_NOT_JSON", "no es el JSON completo de la cuenta de servicio");
  }
  if (!account?.project_id || !account.client_email || !account.private_key) {
    throw configError("FIREBASE_KEY_INCOMPLETE", "al JSON le falta project_id, client_email o private_key");
  }
  return account;
};

let db;

const getApp = () => getApps()[0] || initializeApp({ credential: cert(readServiceAccount()) });

export const getProjectId = () =>
  process.env.FIRESTORE_EMULATOR_HOST ? getApp().options.projectId : readServiceAccount().project_id;

export const getServiceToken = async () => (await getApp().options.credential.getAccessToken()).access_token;

export const getDb = () => {
  // REST arranca más rápido que gRPC en una función, pero el emulador no lo admite
  db ??= initializeFirestore(getApp(), { preferRest: !process.env.FIRESTORE_EMULATOR_HOST });
  return db;
};

/* Los tokens se verifican con jose porque firebase-admin/auth no carga en las funciones
   de Netlify (jwks-rsa hace require() de un módulo ESM) */
const googleKeys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"),
);

export const verifyIdToken = async (token, projectId, keys = googleKeys) => {
  const { payload } = await jwtVerify(token, keys, {
    algorithms: ["RS256"],
    issuer: `https://securetoken.google.com/${projectId}`,
    audience: projectId,
    requiredClaims: ["sub", "exp", "iat"],
  });
  if (!payload.sub) throw new Error("Token sin usuario");
  return payload.sub;
};

/* Devuelve el uid de quien llama, o null si no inició sesión o el token no es válido */
export const getUserId = async (req) => {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return null;

  // Los tokens del emulador no vienen firmados
  const emulated = process.env.FIREBASE_AUTH_EMULATOR_HOST && process.env.FIRESTORE_EMULATOR_HOST;
  if (emulated) return decodeJwt(token).sub || null;

  const projectId = readServiceAccount().project_id;
  try {
    return await verifyIdToken(token, projectId);
  } catch (error) {
    // Si no se pudieron traer las claves de Google no es culpa del token
    if (!error.code?.startsWith("ERR_J") || error.code === "ERR_JWKS_TIMEOUT") {
      console.error("No se pudo verificar la sesión", error);
    }
    return null;
  }
};

export const isAdminUser = async (uid) => {
  if (!uid) return false;
  const snap = await getDb().collection("users").doc(uid).get();
  return ADMIN_ROLES.includes(snap.data()?.role);
};
