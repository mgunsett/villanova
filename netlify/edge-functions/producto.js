import { conVistaPrevia, leerProducto } from "../lib/vista-previa.mjs";

const PROYECTO = "villanova-32129";

/* WhatsApp y las redes no ejecutan la app: leen la foto, el nombre y el precio de este HTML */
export default async (req, context) => {
  const respuesta = await context.next();
  if (respuesta.status !== 200 || !respuesta.headers.get("content-type")?.includes("text/html")) return respuesta;

  const original = respuesta.clone();
  try {
    const id = new URL(req.url).pathname.split("/")[2];
    const consulta = await fetch(
      `https://firestore.googleapis.com/v1/projects/${PROYECTO}/databases/(default)/documents/products/${encodeURIComponent(decodeURIComponent(id))}`,
      { signal: AbortSignal.timeout(2000) },
    );
    const producto = consulta.ok ? leerProducto(await consulta.json()) : null;
    if (!producto) return original;

    const headers = new Headers(respuesta.headers);
    headers.delete("etag");
    headers.delete("content-length");
    headers.set("cache-control", "public, max-age=0, must-revalidate");
    headers.set("netlify-cdn-cache-control", "public, s-maxage=300, stale-while-revalidate=3600");
    return new Response(conVistaPrevia(await respuesta.text(), producto, req.url), { headers });
  } catch (err) {
    // Sin vista previa, pero la página del producto abre igual
    console.error("No se pudo armar la vista previa", err);
    return original;
  }
};

export const config = { path: "/producto/:id", cache: "manual", onError: "bypass" };
