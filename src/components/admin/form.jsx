/* eslint-disable react-refresh/only-export-components */
import { useRef, useState } from "react";
import { ImagePlus, X, Star, Plus, Check } from "lucide-react";
import { useStore, plata } from "./store";
import { uploadImage } from "../../services/firebase/storage";
import { CATEGORIAS, COLORES, TALLES, TALLE_UNICO, UNICO, DEP, colorApi, talle } from "./datos";
import { Punto, Paso } from "./piezas";

export const nuevo = () => ({ nombre: "", categoria: "", precio: "", oferta: "", mayor: "", desc: "", fotos: [], colores: [], talles: [], stock: { tienda: {}, mayor: {} }, activo: true, destacado: false });
const num = (v) => (v === "" || v == null ? null : Number(v));
export const errores = (f) => ({
  ...(!f.fotos.length && { fotos: "Agregá al menos una foto" }), ...(!f.nombre.trim() && { nombre: "Escribí el nombre" }), ...(!f.categoria && { categoria: "Elegí una categoría" }),
  ...(!num(f.precio) && { precio: "Poné el precio" }), ...(num(f.oferta) && num(f.oferta) >= num(f.precio) && { oferta: "La oferta tiene que ser menor al precio" }), ...(!f.talles.length && { talles: "Elegí al menos un talle" }),
});
export const useProducto = (base) => {
  const [f, setF] = useState(() => (base ? { ...base, oferta: base.oferta ?? "", mayor: base.mayor ?? "" } : nuevo())), [ver, setVer] = useState(false), [subiendo, setSubiendo] = useState(0), [enviando, setEnviando] = useState(false), s = useStore(), err = errores(f);
  const set = (k, v) => setF((a) => ({ ...a, [k]: v })), cols = f.colores.length ? f.colores : [UNICO];
  const cant = (dep, t, c) => f.stock[dep][t]?.[c] ?? 0;
  const setCant = (dep, t, c, n) => setF((a) => ({ ...a, stock: { ...a.stock, [dep]: { ...a.stock[dep], [t]: { ...a.stock[dep][t], [c]: n } } } }));
  const todos = (dep, n) => setF((a) => ({ ...a, stock: { ...a.stock, [dep]: Object.fromEntries(a.talles.map((t) => [t, Object.fromEntries(cols.map((c) => [c, n]))])) } }));
  const suma = (dep) => f.talles.reduce((x, t) => x + cols.reduce((y, c) => y + cant(dep, t, c), 0), 0);
  /* Solo viajan las cantidades que cambiaron, con el valor que se veía al abrir */
  const cambios = (dep) => f.talles.flatMap((t) => cols.map((c) => ({ size: t, color: colorApi(c), from: base?.stock[dep][t]?.[c] ?? 0, to: cant(dep, t, c) }))).filter((x) => x.from !== x.to);
  const guardar = async () => {
    setVer(true);
    if (Object.keys(err).length) return s.avisar("Falta completar lo marcado en rojo", null, true);
    setEnviando(true);
    const bien = await s.guardarProducto({
      id: base?.id, name: f.nombre.trim(), category: f.categoria, description: f.desc.trim(), price: num(f.precio), salePrice: num(f.oferta), wholesalePrice: num(f.mayor),
      images: f.fotos, colors: f.colores.filter((c) => c !== UNICO), sizes: f.talles, active: f.activo, featured: f.destacado, stock: { store: cambios("tienda"), wholesale: cambios("mayor") },
    });
    if (bien) s.ir("productos"); else setEnviando(false);
  };
  const subir = async (archivos) => {
    const fotos = [...archivos].filter((x) => x.type.startsWith("image/"));
    setSubiendo((n) => n + fotos.length);
    for (const x of fotos) {
      try { const url = await uploadImage(x, `products/${Date.now()}_${x.name}`); setF((a) => ({ ...a, fotos: [...a.fotos, url] })); }
      catch (e) { console.error("[Panel] No se pudo subir la foto", e); s.avisar(`No se pudo subir ${x.name}. Probá de nuevo`, null, true); }
      setSubiendo((n) => n - 1);
    }
  };
  /* El primer color se queda con las unidades que estaban cargadas sin color */
  const tocarColor = (x) => setF((a) => {
    const c = a.colores.filter((y) => y !== UNICO), sale = c.includes(x), colores = sale ? c.filter((y) => y !== x) : [...c, x];
    if (sale || c.length) return { ...a, colores };
    const pasar = (st) => Object.fromEntries(Object.entries(st).map(([t, fila]) => [t, { ...fila, [x]: fila[x] || fila[UNICO] || 0 }]));
    return { ...a, colores, stock: { tienda: pasar(a.stock.tienda), mayor: pasar(a.stock.mayor) } };
  });
  return { f, set, err: ver ? err : {}, faltan: err, setVer, cols, cant, setCant, todos, suma, guardar, subir, subiendo, tocarColor, enviando };
};
export const Campo = ({ l, err, ayuda, children }) => <label className={`campo ${err ? "mal" : ""}`}><span>{l}</span>{children}{(err || ayuda) && <small>{err || ayuda}</small>}</label>;
export const Precio = ({ l, k, h, ayuda }) => <Campo l={l} err={h.err[k]} ayuda={ayuda}><span className="conpeso"><i>$</i><input inputMode="numeric" value={h.f[k] === "" || h.f[k] == null ? "" : Number(h.f[k]).toLocaleString("es-AR")} placeholder="0" onChange={(e) => h.set(k, e.target.value.replace(/\D/g, ""))} /></span></Campo>;
export const alertaPrecio = (f) => (num(f.precio) && num(f.precio) < 1000 ? `${plata(f.precio)} parece muy bajo. ¿Falta algún cero?` : num(f.oferta) && num(f.oferta) < num(f.precio) * 0.4 ? `La oferta es ${Math.round((1 - f.oferta / f.precio) * 100)}% más barata. ¿Está bien?` : null);
export const Fotos = ({ h }) => {
  const ref = useRef(), { f, set, err, subir: sumar, subiendo } = h;
  return <div className="fotos">
    <button type="button" className={`subir ${err.fotos ? "mal" : ""}`} onClick={() => ref.current.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); sumar(e.dataTransfer.files); }}><ImagePlus size={28} aria-hidden /><b>Agregar fotos</b><span>{err.fotos || "Sacá una con el celular o arrastralas acá"}</span></button>
    <input ref={ref} type="file" accept="image/*" multiple hidden onChange={(e) => { sumar(e.target.files); e.target.value = ""; }} />
    {f.fotos.map((x, i) => <figure key={x + i}><img src={x} alt={`Foto ${i + 1}`} />{i === 0 ? <figcaption>Portada</figcaption> : <button type="button" className="port" onClick={() => set("fotos", [x, ...f.fotos.filter((_, j) => j !== i)])}><Star size={14} aria-hidden />Portada</button>}<button type="button" className="quitar" aria-label={`Quitar foto ${i + 1}`} onClick={() => set("fotos", f.fotos.filter((_, j) => j !== i))}><X size={16} /></button></figure>)}
    {subiendo > 0 && <p className="subiendo" role="status"><i className="gira" aria-hidden />Subiendo {subiendo} {subiendo === 1 ? "foto" : "fotos"}…</p>}
  </div>;
};
export const Categoria = ({ h }) => <div className={`chips ${h.err.categoria ? "mal" : ""}`} role="group" aria-label="Categoría">{CATEGORIAS.map(([k, c]) => <button type="button" key={k} aria-pressed={h.f.categoria === k} onClick={() => h.set("categoria", k)}>{c}</button>)}{h.err.categoria && <small>{h.err.categoria}</small>}</div>;
export const Talles = ({ h }) => { const t = h.f.talles; return <div className={`chips ${h.err.talles ? "mal" : ""}`} role="group" aria-label="Talles">{TALLES.map((x) => <button type="button" key={x} aria-pressed={t.includes(x)} onClick={() => h.set("talles", x === TALLE_UNICO ? (t.includes(x) ? [] : [x]) : TALLES.filter((y) => y !== TALLE_UNICO && (y === x ? !t.includes(y) : t.includes(y))))}>{talle(x)}</button>)}{h.err.talles && <small>{h.err.talles}</small>}</div>; };
export const Colores = ({ h }) => {
  const [otro, setOtro] = useState(""), c = h.f.colores, lista = [...new Set([...Object.keys(COLORES), ...c.filter((x) => x !== UNICO)])], tocar = h.tocarColor;
  const sumar = () => { const x = otro.trim(); if (x && !c.some((y) => y.toLowerCase() === x.toLowerCase())) tocar(x[0].toUpperCase() + x.slice(1)); setOtro(""); };
  return <div className="chips" role="group" aria-label="Colores">{lista.map((x) => <button type="button" key={x} aria-pressed={c.includes(x)} onClick={() => tocar(x)}><Punto c={x} />{x}</button>)}<span className="otro"><input value={otro} onChange={(e) => setOtro(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), sumar())} placeholder="Otro color" aria-label="Otro color" /><button type="button" aria-label="Agregar color" onClick={sumar}><Plus size={16} /></button></span></div>;
};
export const Cantidades = ({ h, dep }) => {
  const [n, setN] = useState(5);
  if (!h.f.talles.length) return <p className="sub">Elegí los talles para cargar las cantidades.</p>;
  return <div className="cants"><div className="rapido"><span>Poner</span><Paso n={n} set={setN} label={`cantidad para todos, ${DEP[dep].corto}`} /><button type="button" className="btn" onClick={() => h.todos(dep, n)}>en todos</button></div>
    <div className="desliza"><table><thead><tr><th scope="col">Talle</th>{h.cols.map((c) => <th scope="col" key={c}><Punto c={c} />{c === UNICO ? "Cantidad" : c}</th>)}</tr></thead><tbody>{h.f.talles.map((t) => <tr key={t}><th scope="row">{talle(t)}</th>{h.cols.map((c) => <td key={c}><input inputMode="numeric" aria-label={`${DEP[dep].corto}, talle ${talle(t)}, ${c}`} value={h.cant(dep, t, c)} onFocus={(e) => e.target.select()} onChange={(e) => h.setCant(dep, t, c, parseInt(e.target.value.replace(/\D/g, "")) || 0)} /></td>)}</tr>)}</tbody></table></div></div>;
};
export const Llave = ({ l, nota, on, set }) => <button type="button" role="switch" aria-checked={on} className="llave" onClick={() => set(!on)}><span><b>{l}</b><small>{nota}</small></span><i>{on && <Check size={12} strokeWidth={4} />}</i></button>;
export const Ficha = ({ h }) => { const { f } = h, of = num(f.oferta) && num(f.oferta) < num(f.precio); return <div className="ficha"><div className="ff">{f.fotos[0] ? <img src={f.fotos[0]} alt="" /> : <ImagePlus size={40} aria-hidden />}{of && <em>{Math.round((1 - f.oferta / f.precio) * 100)}% OFF</em>}</div><b>{f.nombre || "Nombre del producto"}</b><p>{of && <s>{plata(f.precio)}</s>} <strong>{f.precio ? plata(of ? f.oferta : f.precio) : "$0"}</strong></p><div className="fc">{f.colores.filter((c) => c !== UNICO).map((c) => <Punto key={c} c={c} />)}<span>{f.talles.map(talle).join("  ")}</span></div></div>; };
