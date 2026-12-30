import { SignJWT, UnsecuredJWT, generateKeyPair } from "jose";
import { expect, test } from "vitest";
import { readServiceAccount, verifyIdToken } from "../netlify/lib/firebase.mjs";

const PROJECT = "demo-vilanova";
const { publicKey, privateKey } = await generateKeyPair("RS256");
const other = await generateKeyPair("RS256");

const sign = ({ project = PROJECT, aud = project, sub = "ana", exp = "1h", key = privateKey } = {}) =>
  new SignJWT({}).setProtectedHeader({ alg: "RS256" }).setIssuedAt().setSubject(sub)
    .setIssuer(`https://securetoken.google.com/${project}`).setAudience(aud).setExpirationTime(exp).sign(key);

test("acepta un token válido y devuelve el uid", async () => {
  expect(await verifyIdToken(await sign(), PROJECT, publicKey)).toBe("ana");
});

test.each([
  ["de otro proyecto", { project: "otro" }],
  ["con otra audiencia", { aud: "otro" }],
  ["vencido", { exp: "-1m" }],
  ["firmado con otra clave", { key: other.privateKey }],
  ["sin usuario", { sub: "" }],
])("rechaza un token %s", async (_, options) => {
  await expect(verifyIdToken(await sign(options), PROJECT, publicKey)).rejects.toThrow();
});

test("rechaza un token sin firma", async () => {
  const token = new UnsecuredJWT({}).setSubject("ana").setIssuedAt().setExpirationTime("1h")
    .setIssuer(`https://securetoken.google.com/${PROJECT}`).setAudience(PROJECT).encode();
  await expect(verifyIdToken(token, PROJECT, publicKey)).rejects.toThrow();
});

const account = { project_id: PROJECT, client_email: "a@x.test", private_key: "-----BEGIN-----\nabc\n-----END-----\n" };
const pretty = JSON.stringify(account, null, 2);

test.each([
  ["en JSON", pretty],
  ["en base64", Buffer.from(pretty).toString("base64")],
  ["con saltos de línea reales en la clave", pretty.replaceAll("\\n", "\n")],
])("lee la cuenta de servicio %s", (_, raw) => {
  expect(readServiceAccount(raw)).toEqual(account);
});

test.each([
  ["FIREBASE_KEY_MISSING", " "],
  ["FIREBASE_KEY_NOT_JSON", "-----BEGIN PRIVATE KEY-----"],
  ["FIREBASE_KEY_INCOMPLETE", '{"apiKey":"x"}'],
])("avisa %s", (code, raw) => {
  expect(() => readServiceAccount(raw)).toThrow(expect.objectContaining({ code }));
});
