/* Datos del producto para la vista previa del enlace en WhatsApp, Instagram, etc. */

const ENTIDADES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapar = (texto) => String(texto).replace(/[&<>"']/g, (c) => ENTIDADES[c]);
const pesos = (n) => `$ ${Math.round(n).toLocaleString("es-AR")}`;
const numero = (campo) => Number(campo?.integerValue ?? campo?.doubleValue ?? campo?.stringValue) || 0;

// Lee un documento de la API REST de Firestore. Devuelve null si no se puede mostrar.
export const leerProducto = (doc) => {
  const f = doc?.fields;
  const nombre = f?.name?.stringValue?.trim();
  if (!nombre || f.active?.booleanValue === false) return null;
  const lista = numero(f.price);
  const oferta = numero(f.salePrice);
  return {
    nombre: nombre[0].toUpperCase() + nombre.slice(1),
    precio: oferta || lista,
    antes: oferta && oferta < lista ? lista : 0,
    descripcion: f.description?.stringValue?.replace(/\s+/g, " ").trim() || "",
    foto: f.images?.arrayValue?.values?.[0]?.stringValue || f.image?.stringValue || "",
  };
};

// Cambia el título y las etiquetas "og:" del index.html por las del producto.
export const conVistaPrevia = (html, producto, url) => {
  const { origin, pathname } = new URL(url);
  const precio = producto.precio ? pesos(producto.precio) + (producto.antes ? ` (antes ${pesos(producto.antes)})` : "") : "";
  const descripcion = [precio, producto.descripcion].filter(Boolean).join(" · ") || "Mirá talles y colores en la tienda.";
  // WhatsApp acepta fotos de hasta 600 KB: Netlify la achica y la pasa a JPG.
  const foto = producto.foto && `${origin}/.netlify/images?url=${encodeURIComponent(producto.foto)}&w=1000&h=1000&fit=cover&fm=jpg&q=75`;
  const meta = (clave, valor) => `<meta property="${clave}" content="${escapar(valor)}" />`;
  const etiquetas = [
    `<title>${escapar(producto.nombre)} · Vilanova Surf &amp; Skate</title>`,
    `<meta name="description" content="${escapar(descripcion)}" />`,
    `<link rel="canonical" href="${escapar(origin + pathname)}" />`,
    meta("og:type", "product"),
    meta("og:site_name", "Vilanova Surf & Skate"),
    meta("og:title", producto.nombre),
    meta("og:description", descripcion),
    meta("og:url", origin + pathname),
    ...(foto ? [meta("og:image", foto), meta("og:image:type", "image/jpeg"), meta("og:image:width", 1000), meta("og:image:height", 1000)] : []),
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].join("\n    ");
  return html
    .replace(/\s*<title>[\s\S]*?<\/title>/, "")
    .replace(/\s*<meta (?:name="(?:description|twitter:[^"]*)"|property="og:[^"]*")[^>]*>/g, "")
    .replace("</head>", () => `  ${etiquetas}\n  </head>`);
};
