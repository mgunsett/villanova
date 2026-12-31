// Registrar venta: en compu es una página más; en celular se abre como hoja sobre lo que estabas viendo.
import { useState } from "react";
import { Check, ShoppingBag, X } from "lucide-react";
import { useStore, plata, u, variantes, total, nivel, nombreVar, precio } from "./store";
import { UNICO, depDe, talle } from "./datos";
import { Foto, Color, Btn, Elegir, Buscar, Paso, Dep, Modal, Vacio } from "./piezas";

const igual = (a, b) => a.p === b.p && a.talle === b.talle && a.color === b.color;
export const FormVenta = ({ alTerminar }) => {
  const s = useStore(), [canal, setCanal] = useState("local"), [q, setQ] = useState(""), [pid, setPid] = useState(null), [items, setItems] = useState([]), [pago, setPago] = useState("efectivo"), [cliente, setCliente] = useState(""), [cobro, setCobro] = useState("si"), [enviando, setEnviando] = useState(false);
  const dep = depDe(canal), hay = (i, d = dep) => s.prod(i.p).stock[d][i.talle]?.[i.color] ?? 0, monto = items.reduce((x, i) => x + precio(s.prod(i.p), canal) * i.n, 0), prendas = items.reduce((x, i) => x + i.n, 0);
  const enCarrito = (i) => items.find((x) => igual(x, i))?.n || 0;
  const sumar = (i) => enCarrito(i) < hay(i) && setItems((a) => (a.some((x) => igual(x, i)) ? a.map((x) => (igual(x, i) ? { ...x, n: x.n + 1 } : x)) : [...a, { ...i, n: 1 }]));
  const cambiarCanal = (c) => { setCanal(c); setItems((a) => a.filter((i) => precio(s.prod(i.p), c)).map((i) => ({ ...i, n: Math.min(i.n, hay(i, depDe(c))) })).filter((i) => i.n)); };
  const confirmar = async () => { setEnviando(true); if (await s.venta({ canal, items, pago, cliente: cliente.trim(), cobrada: cobro === "si", total: monto })) alTerminar(); else setEnviando(false); };
  const lista = s.productos.filter((p) => p.nombre.toLowerCase().includes(q.toLowerCase()));
  return <div className="vta">
    <section className="vprod"><div className="vcab"><Elegir label="Tipo de venta" valor={canal} set={cambiarCanal} ops={[["local", "En el local"], ["mayor", "Por mayor"]]} /><p className="sub">Descuenta de <Dep k={dep} largo /></p></div>
      <Buscar valor={q} set={setQ} ph="Buscar producto" />
      <ul>{lista.map((p) => { const on = pid === p.id; return <li key={p.id} className={on ? "on" : ""}><button type="button" className="vfila" aria-expanded={on} onClick={() => setPid(on ? null : p.id)}><Foto p={p} w={52} /><span><b>{p.nombre}</b><span className="sub">{u(total(p, dep))}</span></span>{precio(p, canal) ? <b className="num">{plata(precio(p, canal))}</b> : <span className="sub sinp">Sin precio<br />por mayor</span>}</button>
        {on && !precio(p, canal) && <div className="vvar"><p className="sub">Para venderlo por mayor, cargale el precio por mayor.</p><Btn onClick={() => { s.cerrar(); s.ir("cargar", p.id); }}>Cargar precio</Btn></div>}
        {on && precio(p, canal) && <div className="vvar"><p className="sub">Tocá un talle para agregarlo.</p><div className="vars" role="group" aria-label="Talle y color">{variantes(p, dep).map((v) => { const i = { p: p.id, talle: v.talle, color: v.color }, c = enCarrito(i); return <button type="button" key={v.talle + v.color} disabled={v.n - c <= 0} aria-label={`Agregar ${nombreVar(v)}, quedan ${v.n - c}`} aria-pressed={c > 0} onClick={() => sumar(i)}><b>{talle(v.talle)}</b>{v.color !== UNICO && p.colores.length > 1 && <Color c={v.color} />}<span className={`cant ${nivel(v.n - c, dep)}`}>{v.n - c}</span></button>; })}</div></div>}</li>; })}</ul>{!lista.length && <Vacio>No hay productos con ese nombre.</Vacio>}</section>
    <section className="caja vres"><h2>Detalle de la venta</h2>
      {!items.length ? <div className="vnada"><ShoppingBag size={30} aria-hidden /><p>Elegí un producto y su talle.</p></div> : <ul className="vitems">{items.map((i) => <li key={i.p + i.talle + i.color}><Foto p={s.prod(i.p)} w={44} /><div><b>{s.prod(i.p).nombre}</b><span className="sub">{nombreVar(i)}</span></div><button type="button" className="ico" aria-label={`Quitar ${s.prod(i.p).nombre}, ${nombreVar(i)}`} onClick={() => setItems((a) => a.filter((x) => !igual(x, i)))}><X size={18} /></button><Paso n={i.n} min={1} max={hay(i)} label={`cantidad, ${nombreVar(i)}`} set={(n) => setItems((a) => a.map((x) => (igual(x, i) ? { ...x, n } : x)))} /><b className="num">{plata(precio(s.prod(i.p), canal) * i.n)}</b></li>)}</ul>}
      <label className="campo"><span>{canal === "mayor" ? "Comercio" : "Cliente (opcional)"}</span><input list="lista-clientes" value={cliente} onChange={(e) => setCliente(e.target.value)} placeholder={canal === "mayor" ? "Nombre del comercio" : "Nombre, si querés guardarlo"} /><datalist id="lista-clientes">{[...new Set(s.clientes.map((c) => c.nombre))].map((n) => <option key={n} value={n} />)}</datalist></label>
      <div className="vop"><h3>Forma de pago</h3><Elegir label="Forma de pago" valor={pago} set={setPago} ops={[["efectivo", "Efectivo"], ["mercadopago", "Mercado Pago"], ["transferencia", "Transferencia"]]} /></div>
      <div className="vop"><h3>¿Ya está pago?</h3><Elegir label="Cobro" valor={cobro} set={setCobro} ops={[["si", "Sí, cobrado"], ["no", "Queda por cobrar"]]} /></div>
      <div className="vtot"><span>Total<small>{u(prendas)}</small></span><b>{plata(monto)}</b></div>
      <Btn tono="fuerte ancho" icono={Check} disabled={enviando || !items.length || (canal === "mayor" && !cliente.trim())} onClick={confirmar}>{items.length && canal === "mayor" && !cliente.trim() ? "Falta el nombre del comercio" : enviando ? "Registrando…" : "Registrar venta"}</Btn></section></div>;
};
export const VentaModal = () => { const s = useStore(); return <Modal titulo="Registrar venta" onClose={s.cerrar}><FormVenta alTerminar={s.cerrar} /></Modal>; };
