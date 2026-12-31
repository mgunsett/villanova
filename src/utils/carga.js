const MINIMO = 800; // lo que tarda la ola en llenarse; menos que esto es un parpadeo
const MAXIMO = 4000; // con una conexión floja no se espera la foto para siempre
const SALIDA = 380;

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

// Cierra la pantalla de carga de index.html cuando ya están la foto y las letras del hero.
export const cerrarCarga = async () => {
  const carga = document.getElementById("carga");
  if (!carga || carga.dataset.cerrando) return;
  carga.dataset.cerrando = "si";

  const fotos = [...document.querySelectorAll('main picture img[loading="eager"]')].map((f) => f.decode());
  const letras = ["400 80px 'Bebas Neue'", "500 16px Inter"].map((f) => document.fonts.load(f));
  await Promise.race([Promise.allSettled([...fotos, ...letras]), esperar(MAXIMO)]);

  const desde = performance.getEntriesByType("paint")[0]?.startTime ?? 0;
  await esperar(Math.max(0, MINIMO - (performance.now() - desde)));
  carga.classList.add("lista");
  await esperar(SALIDA);
  carga.remove();
};
