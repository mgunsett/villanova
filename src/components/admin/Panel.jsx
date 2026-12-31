// El panel dice qué hay que hacer y se resuelve de a una cosa.
import { createElement, useState } from "react";
import { ListChecks, ShoppingBag, Shirt, Boxes, BarChart3, Users, ArrowLeftRight, Plus, Receipt, ChevronLeft, ChevronRight, MoreHorizontal, Pencil, Trash2, ExternalLink, LogOut, Eye, EyeOff, Check, ArrowRight } from "lucide-react";
import ola from "../../assets/ola_vilanova.png";
import { Tienda, useStore, plata, cuando, u, grupo, resumen, variantes, nivel, nombreVar, total } from "./store";
import { GRUPO, DEP, MINIMO, UNICO, talle } from "./datos";
import { Cab, Tema, ICONO, IDEP, PillPed, Pill, Dep, Canal, Foto, Punto, Btn, Elegir, Buscar, Vacio, Modal, Detalle, accion, prendas, PasoStock, Salud, Estadisticas, Movimientos, Pasar, Aviso, sugerencias } from "./piezas";
import { FormVenta, VentaModal } from "./venta";
import { Clientes } from "./clientes";
import "./panel.css";
import { useProducto, Campo, Precio, Fotos, Categoria, Talles, Colores, Cantidades, Llave, Ficha, alertaPrecio } from "./form";

const NAV = [["inicio", "Hoy", ListChecks], ["pedidos", "Pedidos", ShoppingBag], ["productos", "Productos", Shirt], ["stock", "Stock", Boxes], ["estadisticas", "Estadísticas", BarChart3], ["clientes", "Clientes", Users], ["movimientos", "Movimientos", ArrowLeftRight]];
const Tarea = ({ p, texto }) => { const s = useStore(), g = grupo(p), I = ICONO[g], a = accion(p, s); return <li className={`tarea ${g}`}><span className="tic"><I size={22} aria-hidden /></span><button type="button" className="tcu" onClick={() => s.ir("pedidos", p.id)}><b>{texto}</b><span className="sub">{prendas(p)} {prendas(p) === 1 ? "prenda" : "prendas"}, {plata(p.total)}. {cuando(p.dia)} {p.hora}</span></button><Btn tono={`fuerte ${g}`} onClick={p.revisar ? () => s.ir("pedidos", p.id) : a.go}>{p.revisar ? "Ver qué pasó" : a.t}</Btn></li>; };
const Bloque = ({ t, n, children }) => n > 0 && <section><h2 className="bt2">{t}</h2><ul className="tareas">{children}</ul></section>;
const Vendido = ({ cls = "" }) => { const s = useStore(); return <section className={`caja hoyv ${cls}`}><span>Vendido hoy</span><b className="gran">{plata(s.hoy.reduce((x, v) => x + v.total, 0))}</b><span className="sub">{s.hoy.length} {s.hoy.length === 1 ? "venta cobrada" : "ventas cobradas"}</span><button type="button" className="link" onClick={() => s.ir("estadisticas")}>Ver estadísticas<ArrowRight size={16} aria-hidden /></button></section>; };

const Hoy = () => {
  const s = useStore(), sug = sugerencias(s).slice(0, 3), hacer = s.por.fallo.filter((p) => p.revisar).length + s.por.cobrar.filter((p) => p.estado === "transfer_pending").length + s.por.preparar.length;
  const transf = s.por.cobrar.filter((p) => p.estado === "transfer_pending"), esp = s.por.cobrar.filter((p) => p.estado === "pending"), rev = s.por.fallo.filter((p) => p.revisar);
  return <><Vendido cls="solomov" />
    <Cab t={hacer ? `Tenés ${hacer} ${hacer === 1 ? "cosa" : "cosas"} para resolver` : "Está todo al día"} sub={new Date().toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" })} />
    <div className="dos"><div className="pila">
      <Bloque t="Urgente" n={rev.length}>{rev.map((p) => <Tarea key={p.id} p={p} texto={`Revisá el pedido de ${p.cliente}: ${p.revisar[0].toLowerCase()}${p.revisar.slice(1)}`} />)}</Bloque>
      <Bloque t="Fijate si entró la transferencia" n={transf.length}>{transf.map((p) => <Tarea key={p.id} p={p} texto={p.cliente} />)}</Bloque>
      <Bloque t="Prepará estos pedidos, ya están pagos" n={s.por.preparar.length}>{s.por.preparar.map((p) => <Tarea key={p.id} p={p} texto={`${p.cliente}, ${/retira/i.test(p.entrega) ? "retira en el local" : p.entrega.split(", ")[1] || p.entrega}`} />)}</Bloque>
      <Bloque t="Esperan que el cliente pague" n={esp.length}>{esp.map((p) => <Tarea key={p.id} p={p} texto={p.cliente} />)}</Bloque>
      <Bloque t="Reponé la tienda con lo que hay por mayor" n={sug.length}>{sug.map((v) => <li className="tarea repo" key={v.p.id + v.talle + v.color}><Foto p={v.p} w={44} /><div className="tcu"><b>{v.p.nombre}</b><span className="sub">{nombreVar(v)}: {v.n ? `quedan ${v.n}` : "no queda"} en {DEP[v.dep].corto}, hay {v.hay} en {DEP[v.otro].corto}</span></div><Btn icono={ArrowLeftRight} onClick={() => s.abrir({ tipo: "pasar", pid: v.p.id, v: { talle: v.talle, color: v.color }, de: v.otro })}>Pasar</Btn></li>)}</Bloque>
    </div>
    <aside className="pila">
      <Vendido />
      {["tienda", "mayor"].map((k) => { const I = IDEP[k]; return <section key={k} className={`caja depo ${k}`}><header><I size={22} aria-hidden /><div><h3>{DEP[k].t}</h3><span className="sub">{DEP[k].nota}</span></div><b>{s.dep[k].u.toLocaleString("es-AR")}<small> u.</small></b></header><Salud k={k} /></section>; })}
    </aside></div></>;
};

const Pedidos = () => {
  const s = useStore(), [q, setQ] = useState(""), [g, setG] = useState("todos"), [mas, setMas] = useState(0), id = s.ruta.id;
  const L = (k) => s.por[k].filter((p) => (p.cliente + p.num + p.email + p.tel).toLowerCase().includes(q.toLowerCase())).sort((a, b) => !!b.revisar - !!a.revisar), tope = (k) => mas + (k === "fallo" && g === "todos" ? 6 : 30), ks = ["fallo", "cobrar", "preparar", "listo"].filter((k) => g === "todos" || g === k), n = ks.reduce((x, k) => x + L(k).length, 0);
  const sel = s.pedidos.find((p) => p.id === id), ver = sel || L(ks.find((k) => L(k).length) || "listo")[0];
  return <><Cab t="Pedidos" /><div className="filtros"><Buscar valor={q} set={setQ} ph="Buscar por cliente o número" /><div className="chips estado">{[["todos", "Todos"], ...["cobrar", "preparar", "listo", "fallo"].map((k) => [k, GRUPO[k].t])].map(([k, t]) => <button type="button" key={k} data-k={k} aria-pressed={g === k} onClick={() => setG(k)}>{t}{k !== "todos" && <b>{s.por[k].length}</b>}</button>)}</div></div>
    <div className="partido"><div className="plista">{ks.map((k) => L(k).length > 0 && <section key={k}><h2 className={`ghead ${k}`}>{GRUPO[k].t}<span>{GRUPO[k].nota}</span></h2><ul>{L(k).slice(0, tope(k)).map((p) => <li key={p.id}><button type="button" className={`pfila ${k}`} aria-current={ver?.id === p.id} onClick={() => s.ir("pedidos", p.id)}><span><b>{p.cliente}</b><span className="sub">{p.num}, {cuando(p.dia).toLowerCase()} {p.hora}</span></span><span className="der"><b>{plata(p.total)}</b><Canal c={p.canal} /></span></button></li>)}</ul>{L(k).length > tope(k) && <Btn tono="mas-pedidos" onClick={() => setMas(mas + 60)}>Ver más ({L(k).length - tope(k)})</Btn>}</section>)}{!n && <Vacio>{q ? "No hay pedidos con esa búsqueda." : "Todavía no hay pedidos acá."}</Vacio>}</div>
      {ver && <div className={`pdet caja ${sel ? "abierto" : ""}`}><button type="button" className="btn soloc" onClick={() => s.ir("pedidos")}><ChevronLeft size={18} aria-hidden />Volver a pedidos</button><Detalle key={ver.id} p={ver} /></div>}</div></>;
};

const Productos = () => {
  const s = useStore(), [q, setQ] = useState(""), f = s.productos.filter((p) => p.nombre.toLowerCase().includes(q.toLowerCase()));
  return <><Cab t="Productos" sub={`${s.productos.filter((p) => p.activo).length} a la venta`}><Btn tono="fuerte" icono={Plus} onClick={() => s.ir("cargar")}>Cargar producto</Btn></Cab><div className="filtros"><Buscar valor={q} set={setQ} ph="Buscar producto" /></div>
    <ul className="agrid">{f.map((p) => <li key={p.id} className={`caja aprod ${p.activo ? "" : "off"}`}><Foto p={p} w={92} /><div className="apd"><b>{p.nombre}</b><span className="precio">{plata(p.oferta || p.precio)}{p.oferta && <s>{plata(p.precio)}</s>}</span><span className="sub">{p.mayor ? `Por mayor ${plata(p.mayor)}` : "Sin precio por mayor"}</span>{!p.activo && <span className="sub"><EyeOff size={14} aria-hidden /> Oculto en la tienda</span>}</div>
      <div className="apst">{["tienda", "mayor"].map((k) => { const r = resumen(p, k); return <div key={k}><Dep k={k} /><b>{r.t}</b><Pill g={r.nv}>{r.texto}</Pill></div>; })}</div>
      <div className="apac"><Btn icono={Pencil} onClick={() => s.ir("cargar", p.id)}>Editar</Btn><Btn icono={Boxes} onClick={() => s.ir("stock", p.id)}>Stock</Btn><Btn icono={p.activo ? EyeOff : Eye} onClick={() => s.activo(p)}>{p.activo ? "Ocultar" : "Mostrar"}</Btn></div></li>)}</ul>{!f.length && <Vacio>{q ? "No hay productos con ese nombre." : "Todavía no cargaste productos."}</Vacio>}</>;
};

const PASOS = [["Fotos", ["fotos"], "¿Qué fotos tiene?", "La primera es la portada en la tienda."], ["Datos", ["nombre", "categoria"], "¿Qué producto es?", ""], ["Precio", ["precio", "oferta"], "¿Cuánto sale?", ""], ["Talles", ["talles"], "¿En qué talles y colores viene?", ""], ["Stock", [], "¿Cuántas unidades hay?", "Cada stock se cuenta por separado."], ["Listo", [], "Así se va a ver", "Revisalo y publicalo."]];
const Cargar = () => {
  const s = useStore(), [base] = useState(() => s.productos.find((p) => p.id === s.ruta.id)), h = useProducto(base), [borrar, setBorrar] = useState(false), [n, setN] = useState(0), [, claves, t, sub] = PASOS[n], falta = claves.some((k) => h.faltan[k]), al = alertaPrecio(h.f);
  const sigue = () => { if (falta) return h.setVer(true); h.setVer(false); setN(n + 1); window.scrollTo(0, 0); };
  return <><Cab t={base ? "Editar producto" : "Cargar producto"} volver={() => s.ir("productos")} />
    <ol className="wpasos">{PASOS.map(([x], i) => <li key={x}><button type="button" className={i < n ? "hecho" : ""} aria-current={i === n ? "step" : undefined} disabled={i > n && !base} onClick={() => setN(i)}><i>{i < n ? <Check size={15} strokeWidth={3.5} /> : i + 1}</i>{x}</button></li>)}</ol>
    <section className="caja wiz"><h2>{t}</h2>{sub && <p className="sub">{sub}</p>}
      {n === 0 && <Fotos h={h} />}
      {n === 1 && <><Campo l="Nombre" err={h.err.nombre}><input value={h.f.nombre} onChange={(e) => h.set("nombre", e.target.value)} placeholder="Ej: Buzo Vans clásico" /></Campo><h3>Categoría</h3><Categoria h={h} /><Campo l="Descripción (opcional)"><textarea rows={3} value={h.f.desc} onChange={(e) => h.set("desc", e.target.value)} placeholder="Tela, calce, detalles" /></Campo></>}
      {n === 2 && <><div className="tres"><Precio h={h} l="Precio" k="precio" ayuda="Tienda online y local" /><Precio h={h} l="Precio de oferta" k="oferta" ayuda="Dejalo vacío si no hay" /><Precio h={h} l="Precio por mayor" k="mayor" ayuda="Dejalo vacío si no lo vendés por mayor" /></div>{al && <p className="nota cobrar">{al}</p>}</>}
      {n === 3 && <><h3>Talles</h3><Talles h={h} /><h3>Colores</h3><Colores h={h} /></>}
      {n === 4 && <div className="doscol">{["tienda", "mayor"].map((k) => <div key={k} className={`depcol ${k}`}><header><Dep k={k} largo /><b>{h.suma(k)} u.</b></header><Cantidades h={h} dep={k} /></div>)}</div>}
      {n === 5 && <div className="fin"><Ficha h={h} /><div><ul className="chequeo"><li><Check size={18} aria-hidden />{u(h.suma("tienda"))} en Tienda y online</li><li><Check size={18} aria-hidden />{u(h.suma("mayor"))} en Por mayor</li><li><Check size={18} aria-hidden />{h.f.fotos.length} {h.f.fotos.length === 1 ? "foto" : "fotos"}</li></ul><Llave l="Mostrar en la tienda" nota="Los clientes lo ven apenas guardes" on={h.f.activo} set={(v) => h.set("activo", v)} /><Llave l="Destacar en el inicio" nota="Aparece entre los primeros" on={h.f.destacado} set={(v) => h.set("destacado", v)} /></div></div>}
      <footer>{n > 0 && <Btn icono={ChevronLeft} onClick={() => setN(n - 1)}>Atrás</Btn>}{n < 5 ? <Btn tono="fuerte" disabled={h.subiendo > 0} onClick={sigue}>{h.subiendo ? "Subiendo fotos…" : "Seguir"}</Btn> : <Btn tono="fuerte listo" icono={Check} disabled={h.enviando || h.subiendo > 0} onClick={h.guardar}>{h.enviando ? "Guardando…" : base ? "Guardar cambios" : h.f.activo ? "Publicar producto" : "Guardar sin publicar"}</Btn>}</footer></section>
    {base && <button type="button" className="link rojo pborrar" onClick={() => setBorrar(true)}><Trash2 size={17} aria-hidden />Eliminar producto</button>}
    {borrar && <Modal titulo="Eliminar producto" onClose={() => setBorrar(false)}><p><b>{base.nombre}</b> se borra de la tienda con sus dos stocks. Esto no se puede deshacer. Si querés dejar de mostrarlo por un tiempo, ocultalo.</p><div className="cbot"><Btn onClick={() => setBorrar(false)}>Volver</Btn><Btn tono="fuerte fallo" icono={Trash2} onClick={async () => { setBorrar(false); if (await s.borrarProducto(base)) s.ir("productos"); }}>Eliminar</Btn></div></Modal>}</>;
};

const Producto = () => { const s = useStore(); return s.ruta.id && !s.prod(s.ruta.id) ? <><Cab t="Editar producto" volver={() => s.ir("productos")} /><Vacio>Este producto ya no existe.</Vacio></> : <Cargar />; };

const Stock = () => {
  const s = useStore(), sel = s.productos.find((p) => p.id === s.ruta.id), p = sel || s.productos[0], [q, setQ] = useState("");
  if (!p) return <><Cab t="Stock" /><Vacio>Cuando cargues productos, vas a ver acá sus dos stocks.</Vacio></>;
  return <><Cab t="Stock"><Btn icono={ArrowLeftRight} onClick={() => s.abrir({ tipo: "pasar" })}>Pasar entre stocks</Btn></Cab>
    <div className="partido st"><div className="plista"><Buscar valor={q} set={setQ} ph="Buscar producto" /><ul>{s.productos.filter((x) => x.nombre.toLowerCase().includes(q.toLowerCase())).map((x) => <li key={x.id}><button type="button" className="sfila" aria-current={p.id === x.id} onClick={() => s.ir("stock", x.id)}><Foto p={x} w={46} /><span><b>{x.nombre}</b><span className="mini">{["tienda", "mayor"].map((k) => { const r = resumen(x, k), I = ICONO[r.nv]; return <span key={k} className={`chapa ${r.nv}`}><I size={13} strokeWidth={2.8} aria-label={r.texto} />{DEP[k].corto} {r.t}</span>; })}</span></span><ChevronRight size={18} aria-hidden /></button></li>)}</ul></div>
      <div className={`pdet caja ${sel ? "abierto" : ""}`}><button type="button" className="btn soloc" onClick={() => s.ir("stock")}><ChevronLeft size={18} aria-hidden />Volver a stock</button>
        <div className="fila izq"><Foto p={p} w={64} /><div><h2>{p.nombre}</h2><p className="sub">{u(total(p, "tienda") + total(p, "mayor"))} entre los dos stocks</p></div></div>
        <div className="doscol">{["tienda", "mayor"].map((k) => <section key={k} className={`depcol ${k}`}><header><Dep k={k} largo /><b>{total(p, k)} u.</b></header><ul>{variantes(p, k).map((v) => <li key={p.id + v.talle + v.color}><span className="vn"><b>{talle(v.talle)}</b>{v.color !== UNICO && <span className="sub"><Punto c={v.color} />{v.color}</span>}</span><Pill g={nivel(v.n, k)}>{v.n === 0 ? "Sin stock" : v.n <= MINIMO[k] ? "Poco" : "Bien"}</Pill><PasoStock p={p} k={k} v={v} /></li>)}</ul></section>)}</div></div></div></>;
};

const Vender = () => { const s = useStore(); return <><Cab t="Registrar venta" sub="Se descuenta del stock apenas la guardás" /><FormVenta alTerminar={() => s.ir("pedidos")} /></>; };
const VISTAS = { inicio: Hoy, pedidos: Pedidos, productos: Productos, cargar: Producto, stock: Stock, estadisticas: () => <><Cab t="Estadísticas" /><Estadisticas /></>, clientes: () => <Clientes />, venta: () => <Vender />, movimientos: () => <><Cab t="Movimientos de stock" sub="Todo lo que entró y salió" /><Movimientos /></> };
/* Volver a la tienda y cerrar sesión */
const Salidas = () => { const s = useStore(); return <><button type="button" onClick={() => window.open("/", "_blank")}><ExternalLink size={21} aria-hidden /><span>Ver tienda</span></button><button type="button" onClick={s.salir}><LogOut size={21} aria-hidden /><span>Salir</span></button></>; };
const Marco = () => {
  const s = useStore(), V = VISTAS[s.ruta.sec] || Hoy, [mas, setMas] = useState(false), act = s.ruta.sec === "cargar" ? "productos" : s.ruta.sec, cuenta = { pedidos: s.por.cobrar.filter((p) => p.estado === "transfer_pending").length + s.por.preparar.length + s.por.fallo.filter((p) => p.revisar).length };
  const boton = ([k, t, I], onClick) => <button key={k} type="button" aria-current={act === k ? "page" : undefined} onClick={() => { if (onClick) return onClick(); setMas(false); s.ir(k); }}>{createElement(I, { size: 22, "aria-hidden": true })}<span>{t}</span>{cuenta[k] > 0 && <em>{cuenta[k]}</em>}</button>;
  return <div className="marco"><nav className="alat" aria-label="Secciones"><img src={ola} alt="Vilanova" /><button type="button" className="avta" aria-current={act === "venta" ? "page" : undefined} onClick={s.vender}><Receipt size={22} aria-hidden /><span>Vender</span></button>{NAV.map((x) => boton(x))}<Tema cls="atema" texto /><Salidas /></nav>
    <main key={s.ruta.sec + (s.ruta.sec === "cargar" ? s.ruta.id : "")}><V /></main>
    <nav className="abajo" aria-label="Secciones">{NAV.slice(0, 2).map((x) => boton(x))}<button type="button" className="mas" onClick={s.vender}><i><Plus size={26} /></i><span>Venta</span></button>{boton(NAV[3])}{boton(["x", "Más", MoreHorizontal], () => setMas(true))}</nav>
    {mas && <Modal titulo="Más" onClose={() => setMas(false)}><div className="menum">{[NAV[2], ["cargar", "Cargar producto", Plus], ...NAV.slice(4)].map((x) => boton(x))}<Salidas /></div></Modal>}</div>;
};

/* key: al abrir otra ventana, arranca de cero */
const Ventanas = () => { const { modal } = useStore(), M = { venta: VentaModal, pasar: Pasar }[modal?.tipo]; return <>{M && <M key={modal.tipo + (modal.pid || "") + (modal.de || "")} />}<Aviso /></>; };
const Contenido = () => {
  const s = useStore();
  return <div className={`panel ${s.oscuro ? "oscuro" : ""}`}>{s.enviando && <i className="barra" role="status" aria-label="Guardando" />}
    {s.listo ? <><Marco /><Ventanas /></> : <div className="espera">{s.error ? <><h1>No pudimos cargar el panel</h1><p className="sub">{s.error}</p><Btn tono="fuerte" onClick={s.reintentar}>Probar de nuevo</Btn></> : <><img src={ola} alt="" /><p className="sub" role="status">Cargando el panel…</p></>}</div>}</div>;
};
const Panel = () => <Tienda><Contenido /></Tienda>;
export default Panel;
