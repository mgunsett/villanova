import { useState } from "react";
import { Plus, Pencil, Trash2, MessageCircle, Check, UserCheck, ShieldCheck, Mail } from "lucide-react";
import { useStore, plata, cuando, whatsapp } from "./store";
import { Cab, Btn, Elegir, Buscar, Vacio, Modal, PillPed } from "./piezas";
import { Campo, Llave } from "./form";

const vacio = (registrado) => ({ id: "nuevo", alias: [], nombre: "", email: "", tel: "", dni: "", dir: "", tipo: "persona", registrado, rol: "cliente", h: { ps: [], n: 0 } });

const Editor = ({ base, esNuevo, cerrar }) => {
  const s = useStore(), [c, setC] = useState(base), [ver, setVer] = useState(false), [borrar, setBorrar] = useState(false), [enviando, setEnviando] = useState(false), h = base.h, propia = !!base.userId && base.userId === s.yo, set = (k) => (e) => setC({ ...c, [k]: e.target.value });
  const otro = s.clientes.filter((x) => x.id !== c.id), err = {
    ...(!c.nombre.trim() && { nombre: "Escribí el nombre" }),
    ...(c.registrado && !c.email.trim() ? { email: "Hace falta para que pueda ingresar" } : c.email && !/^\S+@\S+\.\S+$/.test(c.email) ? { email: "Revisá el email" } : c.email && otro.some((x) => x.email.toLowerCase() === c.email.trim().toLowerCase()) && { email: "Ese email ya lo usa otro cliente" }) }, e = ver ? err : {};
  const enviar = async (f) => { setEnviando(true); if (await f()) cerrar(); else setEnviando(false); };
  const guardar = () => (Object.keys(err).length ? setVer(true) : enviar(() => s.guardarCliente({ ...c, nombre: c.nombre.trim(), email: c.email.trim() }, base, esNuevo)));
  if (borrar) return <Modal titulo="Eliminar cliente" onClose={cerrar}><p><b>{base.nombre}</b> se va a quitar de la lista{base.registrado ? " y no va a poder ingresar más con su cuenta" : ""}. {h.ps.length ? "Sus pedidos quedan guardados. " : ""}{base.registrado && "Esto no se puede deshacer."}</p><div className="cbot"><Btn onClick={() => setBorrar(false)}>Volver</Btn><Btn tono="fuerte fallo" icono={Trash2} disabled={enviando} onClick={() => enviar(() => s.borrarCliente(base))}>{enviando ? "Eliminando…" : "Eliminar"}</Btn></div></Modal>;
  return <Modal titulo={esNuevo ? (base.registrado ? "Agregar usuario" : "Agregar cliente") : "Editar cliente"} onClose={cerrar}>
    <Campo l="Nombre y apellido, o comercio" err={e.nombre}><input value={c.nombre} onChange={set("nombre")} /></Campo>
    <div className="dosc"><Campo l="Email" err={e.email}><input type="email" value={c.email} onChange={set("email")} /></Campo><Campo l="WhatsApp"><input inputMode="tel" value={c.tel} onChange={set("tel")} /></Campo><Campo l="DNI o CUIT"><input inputMode="numeric" value={c.dni} onChange={set("dni")} /></Campo><Campo l="Dirección"><input value={c.dir} onChange={set("dir")} /></Campo></div>
    <div className="vop"><h3>Tipo de cliente</h3><Elegir label="Tipo de cliente" valor={c.tipo} set={(tipo) => setC({ ...c, tipo })} ops={[["persona", "Persona"], ["comercio", "Comercio"]]} /></div>
    {(esNuevo || !base.registrado) && <Llave l="Darle una cuenta en la tienda" nota="Le llega un email para crear su contraseña" on={c.registrado} set={(registrado) => setC({ ...c, registrado })} />}
    {c.registrado && !propia && !base.dueno && <div className="vop"><h3>Permisos</h3><Elegir label="Permisos" valor={c.rol} set={(rol) => setC({ ...c, rol })} ops={[["cliente", "Solo comprar"], ["admin", "Administrar la tienda"]]} />{c.rol === "admin" && <p className="nota cobrar">Va a poder entrar a este panel y cambiar todo.</p>}</div>}
    {h.ps.length > 0 && <div className="hist"><h3>Sus pedidos</h3><ul>{h.ps.map((p) => <li key={p.id}><button type="button" onClick={() => { cerrar(); s.ir("pedidos", p.id); }}><span><b>{p.num}</b><span className="sub">{cuando(p.dia)}</span></span><PillPed p={p} /><b className="num">{plata(p.total)}</b></button></li>)}</ul></div>}
    <div className="cbot">{!esNuevo && <Btn icono={Trash2} disabled={base.dueno || propia} onClick={() => setBorrar(true)}>Eliminar</Btn>}<Btn tono="fuerte" icono={Check} disabled={enviando || (base.dueno && !propia)} onClick={guardar}>{enviando ? "Guardando…" : esNuevo ? "Agregar" : "Guardar cambios"}</Btn></div>
    {(base.dueno || propia) && <p className="sub">{base.dueno ? "La cuenta dueña de la tienda no se puede eliminar." : "Es tu cuenta: no la podés eliminar ni cambiarle los permisos."}</p>}</Modal>;
};

export const Clientes = () => {
  const s = useStore(), [ver, setVer] = useState("compras"), [q, setQ] = useState(""), [ed, setEd] = useState(null);
  const todos = s.clientes.map((c) => ({ c, h: c.h })), G = { compras: todos.filter((x) => x.h.n), usuarios: todos.filter((x) => x.c.registrado), todos }, f = G[ver].filter(({ c }) => (c.nombre + c.email + c.tel).toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.h.v - a.h.v || a.c.nombre.localeCompare(b.c.nombre)), us = ver === "usuarios";
  return <><Cab t="Clientes"><Btn tono="fuerte" icono={Plus} onClick={() => setEd({ base: vacio(us), esNuevo: true })}>{us ? "Agregar usuario" : "Agregar cliente"}</Btn></Cab>
    <div className="filtros"><Elegir label="Ver" valor={ver} set={setVer} ops={[["compras", `Compraron (${G.compras.length})`], ["usuarios", `Registrados (${G.usuarios.length})`], ["todos", `Todos (${todos.length})`]]} /><Buscar valor={q} set={setQ} ph="Nombre, email o teléfono" /></div>
    <ul className="caja lista clis">{f.map(({ c, h }) => <li key={c.id}><span className="ini">{c.nombre.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
      <div className="cda"><b>{c.nombre}</b><span className="sub">{[c.email, c.tel].filter(Boolean).join(", ") || "Sin datos de contacto"}</span><span className="cet">{c.registrado && <span className="et2"><UserCheck size={14} aria-hidden />Registrado</span>}{c.rol === "admin" && <span className="et2 adm"><ShieldCheck size={14} aria-hidden />Administra</span>}{c.tipo === "comercio" && <span className="et2">Comercio</span>}</span></div>
      <div className="der"><b>{h.n ? plata(h.v) : "Sin compras"}</b>{h.n > 0 && <span className="sub">{h.n} {h.n === 1 ? "compra" : "compras"}, la última {cuando(h.ult).toLowerCase()}</span>}</div>
      <div className="cac"><button type="button" className="ico" aria-label={`Escribir a ${c.nombre}`} title={c.tel ? "WhatsApp" : "Email"} disabled={!c.tel && !c.email} onClick={() => (c.tel ? whatsapp(c.tel, `¡Hola, ${c.nombre.split(" ")[0]}! Soy de Vilanova.`) : window.open(`mailto:${c.email}`, "_self"))}>{c.tel || !c.email ? <MessageCircle size={19} /> : <Mail size={19} />}</button><button type="button" className="ico" aria-label={`Editar ${c.nombre}`} title="Editar" onClick={() => setEd({ base: c })}><Pencil size={18} /></button></div></li>)}</ul>
    {!f.length && <Vacio>{q ? "No hay clientes con esa búsqueda." : ver === "compras" ? "Todavía no hay compras cobradas." : "Todavía no hay nadie en esta lista."}</Vacio>}{ed && <Editor key={ed.base.id} {...ed} cerrar={() => setEd(null)} />}</>;
};
