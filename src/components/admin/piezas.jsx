/* eslint-disable react-refresh/only-export-components */
import { useEffect, useRef, useState } from "react";
import { Check, Clock, Package, AlertTriangle, X, Minus, Plus, ArrowLeftRight, Store, Boxes, Globe, MessageCircle, Undo2, Search, Phone, MapPin, CreditCard, ArrowDown, ArrowUp, Smartphone, Landmark, Banknote, CircleHelp, Mail, IdCard, Moon, Sun, ChevronLeft } from "lucide-react";
import { useStore, plata, corta, cuando, fecha, u, grupo, variantes, nombreVar, nivel, resumen, whatsapp } from "./store";
import ola from "../../assets/ola_vilanova.png";
import { ESTADO, PAGO, CANAL, DEP, MINIMO, TALLES, depDe, hexDe, nombreCategoria, talle } from "./datos";

export const ICONO = { cobrar: Clock, preparar: Package, listo: Check, fallo: AlertTriangle };
export const ICANAL = { online: Globe, local: Store, mayor: Boxes };
export const IDEP = { tienda: Store, mayor: Boxes };
export const textoEstado = (p) => (p.revisar ? "Hay que revisarlo" : p.enRevision ? "Mercado Pago lo está revisando" : p.estado === "shipped" && /retira/i.test(p.entrega) ? "Retirado" : ESTADO[p.estado] || p.estado);

export const Pill = ({ g, children }) => { const I = ICONO[g]; return <span className={`pill ${g}`}><I size={14} strokeWidth={2.6} aria-hidden />{children}</span>; };
export const PillPed = ({ p }) => <Pill g={grupo(p)}>{textoEstado(p)}</Pill>;
export const Dep = ({ k, largo }) => { const I = IDEP[k]; return <span className={`dep ${k}`}><I size={14} aria-hidden />{largo ? DEP[k].t : DEP[k].corto}</span>; };
export const Canal = ({ c }) => { const I = ICANAL[c]; return <span className="canal"><I size={14} aria-hidden />{CANAL[c]}</span>; };
export const Foto = ({ p, src = p?.fotos?.[0], w = 48 }) => <img className={`foto ${src ? "" : "sinfoto"}`} src={src || ola} alt="" loading="lazy" style={{ width: w, height: w * 1.15 }} />;
export const Punto = ({ c }) => (hexDe(c) ? <i className="punto" style={{ background: hexDe(c) }} aria-hidden /> : null);
/* Muestra el color cuando se conoce, y si no, su nombre */
export const Color = ({ c }) => (hexDe(c) ? <Punto c={c} /> : <small className="ncol">{c}</small>);
export const Btn = ({ tono = "", icono: I, children, ...r }) => <button type="button" className={`btn ${tono}`} {...r}>{I && <I size={18} aria-hidden />}{children}</button>;
export const Paso = ({ n, set, min = 0, max = 9999, label }) => (
  <span className="paso"><button type="button" aria-label={`Restar, ${label}`} disabled={n <= min} onClick={() => set(n - 1)}><Minus size={16} /></button>
    <input inputMode="numeric" aria-label={label} value={n} onFocus={(e) => e.target.select()} onChange={(e) => set(Math.max(min, Math.min(max, parseInt(e.target.value.replace(/\D/g, "")) || 0)))} />
    <button type="button" aria-label={`Sumar, ${label}`} disabled={n >= max} onClick={() => set(n + 1)}><Plus size={16} /></button></span>
);
export const Elegir = ({ valor, set, ops, label }) => <div className="elegir" role="group" aria-label={label}>{ops.map(([k, t]) => <button type="button" key={k} aria-pressed={valor === k} data-k={k} onClick={() => set(k)}>{t}</button>)}</div>;
export const Buscar = ({ valor, set, ph }) => <label className="buscar"><Search size={18} aria-hidden /><input type="search" value={valor} onChange={(e) => set(e.target.value)} placeholder={ph} aria-label={ph} /></label>;
export const Vacio = ({ children }) => <p className="vacio">{children}</p>;

export const Modal = ({ titulo, onClose, children, }) => {
  const ref = useRef(), cerrar = useRef(onClose);
  useEffect(() => { cerrar.current = onClose; });
  useEffect(() => { const antes = document.activeElement; ref.current.focus(); const over = document.body.style.overflow; document.body.style.overflow = "hidden"; const k = (e) => e.key === "Escape" && cerrar.current(); addEventListener("keydown", k); return () => { document.body.style.overflow = over; removeEventListener("keydown", k); antes?.focus?.(); }; }, []);
  return <div className={"velo"} onMouseDown={(e) => e.target === e.currentTarget && onClose()}><div className="modal" role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1} ref={ref}><header><h2>{titulo}</h2><button type="button" className="ico" aria-label="Cerrar" onClick={onClose}><X /></button></header><div className="cuerpo">{children}</div></div></div>;
};
export const Aviso = () => { const { aviso, setAviso } = useStore(); return <div aria-live="polite">{aviso && <div className={`aviso ${aviso.mal ? "mal" : ""}`} role={aviso.mal ? "alert" : undefined}>{aviso.mal ? <AlertTriangle size={18} aria-hidden /> : <Check size={18} aria-hidden />}<span>{aviso.texto}</span>{aviso.volver && <button onClick={aviso.volver}><Undo2 size={16} aria-hidden />Deshacer</button>}<button aria-label="Cerrar aviso" onClick={() => setAviso(null)}><X size={16} /></button></div>}</div>; };

export const Tema = ({ cls, texto }) => { const s = useStore(), t = s.oscuro ? "Modo claro" : "Modo oscuro"; return <button type="button" className={cls} aria-label={t} title={t} onClick={s.tema}>{s.oscuro ? <Sun size={21} aria-hidden /> : <Moon size={21} aria-hidden />}{texto && <span>{s.oscuro ? "Claro" : "Oscuro"}</span>}</button>; };
export const Cab = ({ t, sub, volver, children }) => <header className="cab">{volver && <button type="button" className="ico" aria-label="Volver" onClick={volver}><ChevronLeft /></button>}<div><h1>{t}</h1>{sub && <p className="sub">{sub}</p>}</div><div className="cder">{children}</div><Tema cls="ico tmov" /></header>;

/* ── Pedido ── */
export const accion = (p, s) => {
  if (p.revisar) return { t: "Ya lo resolví", go: () => s.estado(p, p.estado) };
  if (p.estado === "transfer_pending") return { t: "Confirmar pago", go: () => s.estado(p, "approved") };
  if (p.estado === "pending" && (p.canal !== "online" || !p.tel)) return { t: "Marcar cobrado", go: () => s.estado(p, "approved") };
  if (p.estado === "pending") return { t: "Recordar por WhatsApp", wa: true, go: () => whatsapp(p.tel, `¡Hola, ${p.cliente.split(" ")[0]}! Soy de Vilanova. Tu pedido #${p.num} por ${plata(p.total)} quedó esperando el pago. ¿Te ayudo a terminarlo?`) };
  if (p.estado === "approved") return { t: /retira/i.test(p.entrega) ? "Marcar retirado" : "Marcar enviado", go: () => s.estado(p, "shipped") };
  return null;
};
export const prendas = (p) => p.items.reduce((n, i) => n + i.n, 0);
export const Detalle = ({ p }) => {
  const s = useStore(), a = accion(p, s), g = grupo(p), dep = depDe(p.canal);
  const n = p.estado === "shipped" ? 3 : p.estado === "approved" ? 2 : 1, retira = /retira/i.test(p.entrega);
  return (
    <article className="detalle">
      <div className="dcab"><div><h2>{p.cliente}</h2><p className="sub">Pedido {p.num}, {cuando(p.dia).toLowerCase()} a las {p.hora}</p></div><PillPed p={p} /></div>
      {p.estado !== "cancelled" && <ol className={`etapas ${g}`}>{["Pedido", "Pagado", retira ? "Retirado" : "Enviado"].map((t, i) => <li key={t} className={i < n ? "si" : i === n ? "sigue" : ""}><i>{i < n && <Check size={13} strokeWidth={3.5} />}</i>{t}</li>)}</ol>}
      {(p.revisar || p.motivo) && <p className="nota fallo"><AlertTriangle size={18} aria-hidden /><span>{p.revisar || p.motivo}{p.faltaStock && " Podés pasar unidades del otro stock o avisarle al cliente."}</span></p>}
      <div className="dacc">{a && <Btn tono={`fuerte ${g}`} icono={a.wa ? MessageCircle : Check} onClick={a.go}>{a.t}</Btn>}
        {p.faltaStock && s.prod(p.items[0]?.p) && <Btn icono={ArrowLeftRight} onClick={() => s.abrir({ tipo: "pasar", pid: p.items[0].p, v: p.items[0], de: dep === "tienda" ? "mayor" : "tienda" })}>Pasar unidades</Btn>}
        {!p.revisar && a?.wa && <Btn icono={Check} onClick={() => s.estado(p, "approved")}>Marcar pagado</Btn>}
        {p.tel && !a?.wa && <Btn icono={MessageCircle} onClick={() => whatsapp(p.tel, `¡Hola, ${p.cliente.split(" ")[0]}! Soy de Vilanova. Te escribo por tu pedido #${p.num}.`)}>WhatsApp</Btn>}</div>
      <ul className="items">{p.items.map((i, k) => <li key={k}><Foto src={i.foto || s.prod(i.p)?.fotos[0]} /><div><b>{i.nombre}</b><span className="sub">{nombreVar(i)}, {u(i.n)}</span></div><b className="num">{plata(i.precio * i.n)}</b></li>)}</ul>
      <dl className="cuenta"><div><dt>Prendas</dt><dd>{plata(p.sub)}</dd></div>{p.desc > 0 && <div><dt>{p.pago === "transferencia" ? "Descuento por transferencia" : "Descuento"}</dt><dd>−{plata(p.desc)}</dd></div>}{p.envio > 0 && <div><dt>Envío</dt><dd>{plata(p.envio)}</dd></div>}<div className="tot"><dt>Total</dt><dd>{plata(p.total)}</dd></div></dl>
      <ul className="datos"><li><CreditCard size={17} aria-hidden />{PAGO[p.pago] || "Todavía no eligió cómo pagar"}{p.mp && <span className="sub"> {p.mp}</span>}</li><li><MapPin size={17} aria-hidden />{p.entrega}</li>{p.tel && <li><Phone size={17} aria-hidden />{p.tel}</li>}{p.email && <li><Mail size={17} aria-hidden />{p.email}</li>}{p.dni && <li><IdCard size={17} aria-hidden />DNI {p.dni}</li>}<li>{(() => { const I = IDEP[dep]; return <I size={17} aria-hidden />; })()}Sale del stock {dep === "mayor" ? "por mayor" : "de tienda y online"}</li></ul>
      <div className="dpie">{p.estado === "shipped" && <button type="button" className="link" onClick={() => s.estado(p, "approved")}>Todavía no se entregó</button>}
      {p.estado === "approved" && !p.revisar && <button type="button" className="link" onClick={() => s.estado(p, p.pago === "transferencia" ? "transfer_pending" : "pending")}>Todavía no está pago</button>}
      {p.estado !== "cancelled" ? <button type="button" className="link rojo" onClick={() => s.estado(p, "cancelled")}>Cancelar pedido y devolver el stock</button> : <button type="button" className="link" onClick={() => s.estado(p, "pending")}>Reactivar pedido</button>}</div>
    </article>
  );
};

/* ── Ventanas: registrar venta y mover stock ── */
const ElegirVar = ({ p, dep, v, set, todo }) => <div className="vars" role="group" aria-label="Talle y color">{variantes(p, dep).map((x) => <button type="button" key={x.talle + x.color} aria-label={`${nombreVar(x)}, hay ${x.n}`} disabled={!todo && !x.n} aria-pressed={v?.talle === x.talle && v?.color === x.color} onClick={() => set(x)}><b>{talle(x.talle)}</b>{p.colores.length > 1 && <Color c={x.color} />}<span className={`cant ${nivel(x.n, dep)}`}>{x.n}</span></button>)}</div>;
const ElegirProd = ({ pid, set, dep }) => { const { productos } = useStore(); return <div className="prods" role="group" aria-label="Producto">{productos.map((p) => { const r = resumen(p, dep); return <button type="button" key={p.id} aria-pressed={p.id === pid} onClick={() => set(p.id)}><Foto p={p} w={40} /><span><b>{p.nombre}</b><span className="sub">{u(r.t)}</span></span></button>; })}</div>; };
export const Pasar = () => {
  const s = useStore(), m = s.modal, [de, setDe] = useState(m.de || "mayor"), [pid, setPid] = useState(m.pid), [v, setV] = useState(m.v), [n, setN] = useState(1);
  const a = de === "tienda" ? "mayor" : "tienda", p = s.prod(pid), val = (d) => (v && p ? p.stock[d][v.talle]?.[v.color] ?? 0 : 0), hay = val(de);
  return <Modal titulo="Pasar entre stocks" onClose={s.cerrar}>
    <div className="depasa"><div className={de}><span>Sale de</span><b>{DEP[de].t}</b></div><button type="button" className="ico" aria-label="Invertir" onClick={() => { setDe(a); setN(1); }}><ArrowLeftRight /></button><div className={a}><span>Entra en</span><b>{DEP[a].t}</b></div></div>
    {!m.pid ? <><h3>Producto</h3><ElegirProd pid={pid} set={(k) => { setPid(k); setV(); setN(1); }} dep={de} /></> : <div className="fila izq"><Foto p={p} /><b>{p.nombre}</b></div>}
    {p && <><h3>Talle y color</h3><ElegirVar p={p} dep={de} v={v} set={(x) => { setV(x); setN(1); }} /></>}
    {v && <><div className="fila"><h3>Cantidad</h3><Paso n={Math.min(n, hay)} set={setN} min={hay ? 1 : 0} max={hay} label="cantidad a pasar" /></div>
      <p className="queda">Van a quedar <b>{hay - Math.min(n, hay)}</b> en {DEP[de].corto} y <b>{val(a) + Math.min(n, hay)}</b> en {DEP[a].corto}.</p></>}
    <Btn tono="fuerte ancho" disabled={!v || !hay} onClick={() => { s.pasar(pid, de, v, Math.min(n, hay)); s.cerrar(); }}>{v && !hay ? `No hay unidades en ${DEP[de].corto}` : "Pasar unidades"}</Btn>
  </Modal>;
};
/* Contador de unidades que guarda solo cuando se deja de tocar, para no mandar un cambio por cada toque */
export const PasoStock = ({ p, k, v }) => {
  const s = useStore(), [meta, setMeta] = useState(null), ref = useRef({}), n = meta ?? v.n;
  useEffect(() => { Object.assign(ref.current, { hay: v.n, ajustar: s.ajustar }); });
  useEffect(() => { const r = ref.current; return () => { if (r.reloj) { clearTimeout(r.reloj); r.guardar(); } }; }, []);
  const poner = (x) => {
    const r = ref.current; clearTimeout(r.reloj); clearTimeout(r.fin); setMeta(x);
    r.guardar = async () => {
      r.reloj = null; const cambio = x - r.hay;
      const bien = !cambio || await r.ajustar(p.id, k, v, cambio);
      // La base avisa el número nuevo un instante después de responder
      if (!r.reloj) r.fin = setTimeout(() => setMeta(null), bien ? 1000 : 0);
    };
    r.reloj = setTimeout(() => r.guardar(), 800);
  };
  return <Paso n={n} label={`${DEP[k].corto}, ${nombreVar(v)}`} set={poner} />;
};

/* ── Gráficos ── */
export const serie = (ventas, dias) => {
  const paso = dias > 31 ? 7 : 1, cant = Math.ceil(dias / paso), r = Array.from({ length: cant }, (_, i) => ({ v: 0, n: 0, t: paso === 7 ? `Semana del ${fecha((cant - 1 - i) * 7 + 6)}` : cuando(cant - 1 - i), c: fecha((cant - 1 - i) * paso + (paso - 1)) }));
  ventas.forEach((x) => { const i = cant - 1 - Math.floor(x.dia / paso); if (i >= 0) { r[i].v += x.total; r[i].n++; } });
  return r;
};
export const Linea = ({ datos, alto = 220 }) => {
  const ref = useRef(), [w, setW] = useState(600), [i, setI] = useState(null);
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(ref.current); return () => ro.disconnect(); }, []);
  const max = Math.max(...datos.map((d) => d.v), 0) || 1e4, base = 10 ** Math.floor(Math.log10(max)), tope = Math.ceil(max / base / 0.5) * base * 0.5, L = 70, B = 26, T = 10;
  const x = (k) => L + (k * (w - L - 12)) / Math.max(1, datos.length - 1), y = (v) => T + (1 - v / tope) * (alto - T - B), pts = datos.map((d, k) => `${x(k)},${y(d.v)}`).join(" ");
  const cada = Math.ceil(datos.length / Math.max(2, Math.floor((w - L) / 74))), mover = (e) => { const r = ref.current.getBoundingClientRect(); setI(Math.max(0, Math.min(datos.length - 1, Math.round(((e.clientX - r.left - L) / (w - L - 12)) * (datos.length - 1))))); };
  const d = i != null && datos[i];
  return <div className="graf" style={{ height: alto }} ref={ref} tabIndex={0} role="img" aria-label={`Ventas, máximo ${plata(Math.max(...datos.map((d) => d.v)))}`} onPointerMove={mover} onPointerLeave={() => setI(null)} onBlur={() => setI(null)} onKeyDown={(e) => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); setI((a) => Math.max(0, Math.min(datos.length - 1, (a ?? datos.length - 1) + k))); } }}>
    <svg height={alto} aria-hidden>{[0, 0.5, 1].map((f) => <g key={f}><line className="guia" x1={L} x2={w - 12} y1={y(tope * f)} y2={y(tope * f)} /><text x={L - 8} y={y(tope * f) + 4} textAnchor="end">{f ? corta(tope * f) : "$0"}</text></g>)}
      {datos.map((p, k) => (datos.length - 1 - k) % cada === 0 && <text key={k} x={x(k)} y={alto - 6} textAnchor={k === datos.length - 1 ? "end" : "middle"}>{p.c}</text>)}
      <polygon className="area" points={`${x(0)},${y(0)} ${pts} ${x(datos.length - 1)},${y(0)}`} /><polyline className="linea" points={pts} />
      {d && <><line className="cruz" x1={x(i)} x2={x(i)} y1={T} y2={y(0)} /><circle className="dot" cx={x(i)} cy={y(d.v)} r="5" /></>}</svg>
    {d && <div className="tip" style={{ left: x(i), top: y(d.v), "--corre": `${Math.max(0, 84 - x(i)) - Math.max(0, x(i) - (w - 84))}px` }}><b>{plata(d.v)}</b><span>{d.t}, {d.n} {d.n === 1 ? "venta" : "ventas"}</span></div>}
  </div>;
};
export const Barras = ({ filas, fmt = (n) => n }) => { if (!filas.length) return <p className="sub">No hay ventas en este período.</p>; const m = Math.max(...filas.map((f) => f.v), 1); return <ul className="barras">{filas.map((f) => <li key={f.k || f.t}><span className="bt">{f.icono}{f.t}</span><b className="num">{fmt(f.v)}</b><i><em style={{ width: `${(f.v / m) * 100}%` }} className={f.cls || ""} /></i></li>)}</ul>; };
export const Mezcla = ({ partes }) => { const t = partes.reduce((s, p) => s + p.n, 0) || 1; return <div className="mezcla" role="img" aria-label={partes.map((p) => `${p.t}: ${p.n}`).join(", ")}>{partes.filter((p) => p.n).map((p) => <i key={p.k} className={p.k} style={{ flexGrow: p.n }} title={`${p.t}: ${p.n} (${Math.round((p.n / t) * 100)}%)`} />)}</div>; };
export const Salud = ({ k }) => { const { dep } = useStore(), d = dep[k]; const P = [["listo", "Bien", d.bien], ["cobrar", "Queda poco", d.poco.length], ["fallo", "Sin stock", d.sin.length]]; return <div className="salud"><Mezcla partes={P.map(([kk, t, n]) => ({ k: kk, t, n }))} /><ul>{P.map(([kk, t, n]) => <li key={kk}><i className={`cuad ${kk}`} /><b>{n}</b> {t.toLowerCase()}</li>)}</ul></div>; };

export const useStats = (dias, canal, pago = "todos") => {
  const { vendidos } = useStore(), base = vendidos.filter((v) => canal === "todos" || v.canal === canal), f = base.filter((v) => pago === "todos" || v.pago === pago), act = f.filter((v) => v.dia < dias), ant = f.filter((v) => v.dia >= dias && v.dia < dias * 2);
  const S = (a) => a.reduce((s, v) => s + v.total, 0), U = (a) => a.reduce((s, v) => s + v.items.reduce((n, i) => n + i.n, 0), 0), dif = (a, b) => (b ? Math.round((a / b - 1) * 100) : null);
  const junta = (k) => { const m = {}; act.forEach((v) => v.items.forEach((i) => { m[i[k]] = (m[i[k]] || 0) + i.n; })); return m; };
  return { base, dif, act, S, U, junta, k: [["Vendido", plata(S(act)), dif(S(act), S(ant))], ["Ventas", act.length, dif(act.length, ant.length)], ["Prendas", U(act), dif(U(act), U(ant))], ["Promedio por venta", plata(act.length ? S(act) / act.length : 0), dif(S(act) / (act.length || 1), S(ant) / (ant.length || 1))]] };
};
export const Delta = ({ n }) => (n == null ? null : <span className={`delta ${n >= 0 ? "listo" : "fallo"}`}>{n >= 0 ? <ArrowUp size={14} aria-hidden /> : <ArrowDown size={14} aria-hidden />}{Math.abs(n)}%<span className="sr"> {n >= 0 ? "más" : "menos"} que el período anterior</span></span>);
const IPAGO = { mercadopago: Smartphone, transferencia: Landmark, efectivo: Banknote, sin: CircleHelp };
const Pagos = ({ x, dias, pago, set }) => {
  const act = x.base.filter((v) => v.dia < dias), ant = x.base.filter((v) => v.dia >= dias && v.dia < dias * 2), T = x.S(act) || 1;
  const f = Object.keys(IPAGO).filter((k) => k !== "sin" || act.some((v) => v.pago === k)).map((k) => { const a = act.filter((v) => v.pago === k), v = x.S(a); return { k, v, n: a.length, pc: Math.round((v / T) * 100), d: x.dif(v, x.S(ant.filter((y) => y.pago === k))) }; }).sort((a, b) => b.v - a.v);
  return <section className="caja g-ancha pagos"><h3>Formas de pago</h3><ul>{f.map((p) => { const I = IPAGO[p.k]; return <li key={p.k}><button type="button" aria-pressed={pago === p.k} onClick={() => set(pago === p.k ? "todos" : p.k)}><span className="pcab"><I size={20} aria-hidden /><b>{PAGO[p.k]}</b><Delta n={p.d} /></span><span className="ppc">{p.pc}%</span><i><em style={{ width: `${p.pc}%` }} /></i><span className="ppie"><b className="num">{plata(p.v)}</b><span className="sub">{p.n} {p.n === 1 ? "venta" : "ventas"}</span></span></button></li>; })}</ul><p className="sub chico">Porcentaje de la plata cobrada. Tocá una forma de pago para ver todas las estadísticas solo con ella.</p></section>;
};
export const Estadisticas = () => {
  const [dias, setDias] = useState(30), [canal, setCanal] = useState("todos"), [pago, setPago] = useState("todos"), s = useStore(), x = useStats(dias, canal, pago), datos = serie(x.act, dias), pp = x.junta("p"), tt = x.junta("talle");
  const nombre = {}; x.act.forEach((v) => v.items.forEach((i) => { nombre[i.p] ??= i.nombre; }));
  const cat = {}; Object.entries(pp).forEach(([id, n]) => { const c = nombreCategoria(s.prod(id)?.categoria); cat[c] = (cat[c] || 0) + n; });
  return <div className="stats">
    <div className="filtros"><Elegir label="Período" valor={dias} set={setDias} ops={[[7, "7 días"], [30, "30 días"], [90, "3 meses"]]} /><Elegir label="Canal" valor={canal} set={setCanal} ops={[["todos", "Todo"], ["online", "Online"], ["local", "Local"], ["mayor", "Mayor"]]} /><Elegir label="Forma de pago" valor={pago} set={setPago} ops={[["todos", "Todos los pagos"], ["mercadopago", "Mercado Pago"], ["transferencia", "Transferencia"], ["efectivo", "Efectivo"]]} /></div>
    <div className="kpis">{x.k.map(([t, v, d]) => <div key={t} className="caja kpi"><span>{t}</span><b>{v}</b><Delta n={d} /></div>)}</div>
    <section className="caja g-ancha"><h3>Ventas {dias > 31 ? "por semana" : "por día"}</h3><Linea datos={datos} /><details><summary>Ver en tabla</summary><div className="tablita"><table><tbody>{[...datos].reverse().map((d, i) => <tr key={i}><td>{d.t}</td><td className="num">{d.n}</td><td className="num">{plata(d.v)}</td></tr>)}</tbody></table></div></details></section>
    <Pagos x={x} dias={dias} pago={pago} set={setPago} />
    <section className="caja"><h3>De dónde vienen</h3><Barras fmt={corta} filas={["online", "local", "mayor"].map((c) => { const I = ICANAL[c]; return { t: CANAL[c], icono: <I size={16} aria-hidden />, v: x.S(x.act.filter((v) => v.canal === c)) }; }).filter((f) => f.v)} /></section>
    <section className="caja"><h3>Lo más vendido</h3><Barras fmt={(n) => `${n} u.`} filas={Object.entries(pp).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, v]) => ({ k: id, t: s.prod(id)?.nombre || nombre[id], v }))} /></section>
    <section className="caja"><h3>Por talle</h3><Barras fmt={(n) => `${n} u.`} filas={[...new Set([...TALLES, ...Object.keys(tt)])].filter((t) => tt[t]).map((t) => ({ t: talle(t), v: tt[t] }))} /></section>
    <section className="caja"><h3>Por categoría</h3><Barras fmt={(n) => `${n} u.`} filas={Object.entries(cat).sort((a, b) => b[1] - a[1]).map(([t, v]) => ({ t, v }))} /></section>
    <p className="sub chico">Cada porcentaje compara con el período anterior de la misma duración.</p>
  </div>;
};

/* ── Movimientos ── */
export const Movimientos = () => {
  const s = useStore(), [d, setD] = useState("todos"), f = s.movs.filter((m) => d === "todos" || m.dep === d);
  return <><div className="filtros"><Elegir label="Stock" valor={d} set={setD} ops={[["todos", "Todos"], ["tienda", "Tienda y online"], ["mayor", "Por mayor"]]} /></div>
    <ul className="caja lista movs">{f.map((m) => <li key={m.id}><span className={`signo ${m.n > 0 ? "listo" : "fallo"}`}>{m.n > 0 ? "+" : "−"}{Math.abs(m.n)}</span><div><b>{m.nombre}</b><span className="sub">{nombreVar(m)}. {m.motivo}</span></div><div className="der"><Dep k={m.dep} /><span className="sub">{cuando(m.dia)}, {m.hora}</span></div></li>)}</ul>{!f.length && <Vacio>Todavía no hay movimientos.</Vacio>}{s.movs.length >= 300 && <p className="sub chico">Se ven los últimos 300 movimientos.</p>}</>;
};
/* Unidades que faltan en Tienda y sobran en Por mayor, o al revés */
export const sugerencias = (s) => ["tienda", "mayor"].flatMap((dep) => { const o = dep === "tienda" ? "mayor" : "tienda"; return [...s.dep[dep].sin, ...s.dep[dep].poco].filter((v) => v.p.activo).map((v) => ({ ...v, dep, otro: o, hay: v.p.stock[o][v.talle]?.[v.color] ?? 0 })); }).filter((v) => v.hay > MINIMO[v.otro] + 2).sort((a, b) => (a.dep === "mayor") - (b.dep === "mayor") || a.n - b.n);
