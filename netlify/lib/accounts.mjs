import { randomBytes } from "node:crypto";
import { getProjectId, getServiceToken } from "./firebase.mjs";
import { ApiError } from "./http.mjs";

/* Cuentas de acceso, por la API REST de Firebase: firebase-admin/auth no carga en las funciones de Netlify */
const ERRORS = {
  EMAIL_EXISTS: "Ya hay una cuenta con ese email",
  INVALID_EMAIL: "Revisá el email",
};

const call = async (path, body) => {
  const emulator = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  const host = emulator ? `http://${emulator}/identitytoolkit.googleapis.com` : "https://identitytoolkit.googleapis.com";
  const res = await fetch(`${host}/v1/projects/${getProjectId()}/accounts${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${emulator ? "owner" : await getServiceToken()}` },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (res.ok) return data;

  const code = data.error?.message?.split(" ")[0];
  if (ERRORS[code]) throw new ApiError(409, code, ERRORS[code]);
  throw Object.assign(new Error(`Firebase no pudo guardar la cuenta: ${code || res.status}`), { code });
};

export const accounts = {
  /* La contraseña al azar no la conoce nadie: la persona crea la suya desde el email */
  create: async ({ email, displayName }) =>
    (await call("", { email, displayName, password: randomBytes(24).toString("base64url") })).localId,

  update: (localId, { email, displayName }) => call(":update", { localId, email, displayName }),

  remove: async (localId) => {
    try {
      await call(":delete", { localId });
    } catch (err) {
      if (err.code !== "USER_NOT_FOUND") throw err;
    }
  },
};
