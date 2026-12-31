/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { panelAction, updateOrderStatus } from "../../services/api";
import { logoutUser, resetPassword } from "../../services/firebase/auth";
import { subscribeToPanel } from "../../services/firebase/panel";
import { buildCustomers } from "../../utils/customers";
import { toWhatsAppNumber } from "../../utils/phone";
import { DEP, MINIMO, PAGO_API, UNICO, aCliente, aMovimiento, aPedido, aProducto, colorApi, depDe, talle } from "./datos";

export const plata = (n) => `$${Math.round(n || 0).toLocaleString("es-AR")}`;
export const corta = (n) => (n >= 1e6 ? `$${(n / 1e6).toLocaleString("es-AR", { maximumFractionDigits: 1 })} M` : n >= 1e4 ? `$${Math.round(n / 1e3)} mil` : plata(n));
export const fecha = (dia) => { const d = new Date(); d.setDate(d.getDate() - dia); return d.toLocaleDateString("es-AR", { day: "numeric", month: "short", ...(dia > 300 && { year: "numeric" }) }); };
export const cuando = (dia) => (dia === 0 ? "Hoy" : dia === 1 ? "Ayer" : fecha(dia));
export const u = (n) => `${n} ${Math.abs(n) === 1 ? "unidad" : "unidades"}`;

export const pagado = (p) => ["approved", "shipped"].includes(p.estado);
export const grupo = (p) => (p.revisar || p.estado === "cancelled" ? "fallo" : p.estado === "approved" ? "preparar" : p.estado === "shipped" ? "listo" : "cobrar");
export const variantes = (p, dep) => p.talles.flatMap((t) => p.colores.map((color) => ({ talle: t, color, n: p.stock[dep][t]?.[color] ?? 0 })));
export const total = (p, dep) => variantes(p, dep).reduce((s, v) => s + v.n, 0);
export const nivel = (n, dep) => (n === 0 ? "fallo" : n <= MINIMO[dep] ? "cobrar" : "listo");
export const resumen = (p, dep) => {
  const v = variantes(p, dep), sin = v.filter((x) => x.n === 0).length, poco = v.filter((x) => x.n > 0 && x.n <= MINIMO[dep]).length, t = total(p, dep);
  return { t, sin, poco, nv: t === 0 ? "fallo" : sin + poco ? "cobrar" : "listo", texto: t === 0 ? "Sin stock" : sin ? `${sin} ${sin === 1 ? "agotada" : "agotadas"}` : poco ? `${poco} por agotarse` : "Bien" };
};
export const nombreVar = (v) => `Talle ${talle(v.talle)}${v.color !== UNICO ? `, ${v.color.toLowerCase()}` : ""}`;
export const precio = (p, canal) => (canal === "mayor" ? p.mayor : p.oferta || p.precio);
export const whatsapp = (tel, texto) => window.open(`https://wa.me/${toWhatsAppNumber(tel)}?text=${encodeURIComponent(texto)}`, "_blank", "noopener");

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

/* Cada sección tiene su dirección: se puede volver atrás, recargar y guardar en favoritos */
const RUTA = { inicio: "", venta: "/vender", cargar: "/productos/nuevo" };
const leerRuta = (path) => {
  const [sec = "", id] = path.replace(/^\/admin\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  if (sec === "productos" && id) return { sec: "cargar", id: id === "nuevo" ? undefined : id };
  return { sec: { "": "inicio", vender: "venta", ordenes: "pedidos" }[sec] || sec, id };
};
const direccion = (sec, id) => `/admin${sec === "cargar" && id ? `/productos/${encodeURIComponent(id)}` : `${RUTA[sec] ?? `/${sec}`}${id ? `/${encodeURIComponent(id)}` : ""}`}`;

const TEMA = "panel-tema";
const temaGuardado = () => { try { return localStorage.getItem(TEMA) === "oscuro"; } catch { return false; } };
export const enCelular = () => window.innerWidth <= 860;

/* Lo que se lee de la base, siempre al día */
const useDatos = () => {
  const [base, setBase] = useState({}), [extra, setExtra] = useState(null), [error, setError] = useState(null), [intento, setIntento] = useState(0);
  const refrescar = useCallback(async () => setExtra(await panelAction("load")), []);
  useEffect(() => {
    const falla = (err) => { console.error("[Panel] No se pudo cargar", err); setError(err.code === "permission-denied" ? "Tu cuenta no tiene permiso para ver estos datos." : err.message); };
    const cargar = () => refrescar().catch(falla), volver = () => document.visibilityState === "visible" && refrescar().catch(() => {});
    cargar();
    document.addEventListener("visibilitychange", volver);
    const cortar = subscribeToPanel((k, docs) => setBase((b) => ({ ...b, [k]: docs })), falla);
    return () => { cortar(); document.removeEventListener("visibilitychange", volver); };
  }, [refrescar, intento]);

  const datos = useMemo(() => {
    if (!extra || !["products", "orders", "movements", "users"].every((k) => base[k])) return null;
    // Un pedido "replaced" es un intento que el cliente cambió por otro: el que vale es el nuevo
    const orders = base.orders.filter((o) => o.cancelReason !== "replaced"), pedidos = orders.map(aPedido), porId = new Map(pedidos.map((p) => [p.id, p]));
    const productos = base.products.map((p) => aProducto(p, extra.wholesale[p.id])).sort((a, b) => b.creado - a.creado);
    const por = { cobrar: [], preparar: [], listo: [], fallo: [] };
    pedidos.forEach((p) => por[grupo(p)].push(p));
    const vendidos = pedidos.filter(pagado).map((p) => ({ dia: p.pagoDia, canal: p.canal, pago: p.pago || "sin", items: p.items, total: p.total }));
    const dep = Object.fromEntries(Object.keys(DEP).map((k) => {
      const v = productos.flatMap((p) => variantes(p, k).map((x) => ({ ...x, p })));
      return [k, { u: v.reduce((s, x) => s + x.n, 0), sin: v.filter((x) => x.n === 0), poco: v.filter((x) => x.n > 0 && x.n <= MINIMO[k]), bien: v.filter((x) => x.n > MINIMO[k]).length }];
    }));
    const clientes = buildCustomers({ users: base.users, customers: extra.customers, orders }).map((c) => aCliente(c, porId));
    return { productos, pedidos, movs: base.movements.map(aMovimiento), clientes, por, vendidos, dep, hoy: vendidos.filter((v) => v.dia === 0) };
  }, [base, extra]);

  return { datos, error, refrescar, reintentar: () => { setError(null); setIntento((n) => n + 1); } };
};

export const Tienda = ({ children }) => {
  const { datos, error, refrescar, reintentar } = useDatos(), { user } = useAuth(), navigate = useNavigate(), { pathname } = useLocation();
  const [oscuro, setOscuro] = useState(temaGuardado), [aviso, setAviso] = useState(null), [modal, setModal] = useState(null), [enviando, setEnviando] = useState(0);
  const reloj = useRef(), cola = useRef(Promise.resolve()), ruta = useMemo(() => leerRuta(pathname), [pathname]);

  useEffect(() => { document.body.style.background = oscuro ? "#0a1020" : "#fff"; return () => { document.body.style.background = ""; }; }, [oscuro]);
  useEffect(() => { const antes = document.title; document.title = "Panel de Vilanova"; return () => { document.title = antes; }; }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [ruta.sec]);

  const avisar = (texto, volver, mal) => { clearTimeout(reloj.current); setAviso({ texto, volver, mal }); reloj.current = setTimeout(() => setAviso(null), mal ? 9000 : 6000); };
  /* Los cambios van de a uno y en orden. Devuelve si salió bien */
  const hacer = (accion, texto, volver) => {
    setEnviando((n) => n + 1);
    const turno = cola.current.then(async () => {
      try {
        const r = await accion();
        await refrescar().catch(() => {});
        avisar(typeof texto === "function" ? texto(r) : texto, volver && (() => { setAviso(null); hacer(() => volver(r), "Listo, quedó como antes"); }));
        return true;
      } catch (err) {
        avisar(err.message, null, true);
        return false;
      } finally { setEnviando((n) => n - 1); }
    });
    cola.current = turno;
    return turno;
  };

  const prod = (id) => datos.productos.find((p) => p.id === id);
  const variante = (pid, v) => ({ productId: pid, size: v.talle, color: colorApi(v.color) });
  const ajuste = (pid, dep, v, n, motivo) => panelAction("stock-adjust", { ...variante(pid, v), depot: DEP[dep].api, quantity: n, reason: motivo });
  const pase = (pid, de, v, n) => panelAction("stock-transfer", { ...variante(pid, v), from: DEP[de].api, quantity: n });
  const cliente = (c) => panelAction("customer-save", {
    userId: c.userId, customerId: c.customerId, name: c.nombre, email: c.email, phone: c.tel, dni: c.dni, address: c.dir, aliases: c.alias.slice(0, 50),
    type: c.tipo === "comercio" ? "business" : "person", registered: c.registrado, role: c.rol === "admin" ? "admin" : "customer",
  });

  const acc = {
    ir: (sec, id) => navigate(direccion(sec, id)), avisar, abrir: setModal, cerrar: () => setModal(null),
    vender: () => (enCelular() ? setModal({ tipo: "venta" }) : navigate(direccion("venta"))),
    tema: () => { setOscuro(!oscuro); try { localStorage.setItem(TEMA, oscuro ? "claro" : "oscuro"); } catch { /* sin guardado */ } },
    salir: async () => { await logoutUser(); navigate("/"); },
    estado: (p, estado) => {
      const devolver = estado === "cancelled" && pagado(p) && p.pago === "mercadopago" && p.canal === "online";
      const texto = p.estado === estado ? `Pedido ${p.num} resuelto` : { pending: `${p.num} quedó esperando el pago`, transfer_pending: `${p.num} quedó a confirmar`, approved: p.estado === "shipped" ? `${p.num} volvió a Para preparar` : `Pago de ${p.cliente} confirmado`, shipped: `Pedido ${p.num} completado`, cancelled: `Pedido ${p.num} cancelado. Las prendas volvieron al stock${devolver ? ". Devolvé el dinero desde Mercado Pago" : ""}` }[estado];
      return hacer(() => updateOrderStatus(p.id, estado), texto, p.estado !== estado && !p.revisar ? () => updateOrderStatus(p.id, p.estado) : null);
    },
    ajustar: (pid, dep, v, n, motivo) => hacer(() => ajuste(pid, dep, v, n, motivo || (n > 0 ? "Ingreso manual" : "Descuento manual")), `${prod(pid).nombre}, ${nombreVar(v).replace("Talle", "talle")}: ${n > 0 ? "+" : "−"}${Math.abs(n)} en ${DEP[dep].corto}`, () => ajuste(pid, dep, v, -n, "Se deshizo un cambio")),
    pasar: (pid, de, v, n) => { const a = de === "tienda" ? "mayor" : "tienda"; return hacer(() => pase(pid, de, v, n), `${u(n)} de ${DEP[de].corto} a ${DEP[a].corto}`, () => pase(pid, a, v, n)); },
    venta: ({ canal, items, pago, cliente: nombre, cobrada, total: t }) => {
      const c = nombre && datos.clientes.find((k) => k.nombre.toLowerCase() === nombre.toLowerCase());
      return hacer(() => panelAction("sale", {
        channel: canal === "mayor" ? "wholesale" : "local", payment: PAGO_API[pago], paid: cobrada, expectedTotal: t,
        items: items.map((i) => ({ ...variante(i.p, i), quantity: i.n })),
        customer: nombre ? { name: c?.nombre || nombre, userId: c?.userId, customerId: c?.customerId, email: c?.email, phone: c?.tel } : null,
      }), `Venta registrada. ${u(items.reduce((x, i) => x + i.n, 0))} menos en ${DEP[depDe(canal)].corto}`, (r) => updateOrderStatus(r.orderId, "cancelled"));
    },
    guardarCliente: (c, antes, esNuevo) => hacer(async () => {
      const r = await cliente({ ...c, alias: [...new Set([...c.alias, ...(antes.claves || [])])] }); // aunque cambie el email, conserva sus compras
      // La cuenta ya quedó creada: si el email falla, se puede pedir otra vez desde Ingresar
      if (r.created) r.aviso = await resetPassword(c.email).then(() => `Le mandamos un email a ${c.email} para que cree su contraseña`, () => `La cuenta de ${c.nombre} se creó, pero no salió el email. Pedile que use "Olvidé mi contraseña"`);
      return r;
    }, (r) => r.aviso || (esNuevo ? `${c.nombre} se agregó a la lista` : `Datos de ${c.nombre} guardados`),
    !esNuevo && (c.userId ? antes.userId && !antes.dueno : c.customerId) ? () => cliente(antes) : null),
    borrarCliente: (c) => hacer(() => panelAction("customer-delete", { userId: c.userId, customerId: c.customerId, aliases: c.h.ps.length ? c.claves : [] }), `${c.nombre} se eliminó`, c.userId ? null : (r) => cliente({ ...c, customerId: r.customerId || c.customerId, alias: [...new Set([...c.alias, ...(c.customerId ? [`customer:${c.customerId}`] : [])])] })),
    guardarProducto: (cuerpo) => hacer(() => panelAction("product-save", cuerpo), `${cuerpo.name} guardado`),
    borrarProducto: (p) => hacer(() => panelAction("product-delete", { id: p.id }), `${p.nombre} se eliminó`),
    activo: (p) => hacer(() => panelAction("product-active", { id: p.id, active: !p.activo }), p.activo ? `${p.nombre} ya no se ve en la tienda` : `${p.nombre} se ve en la tienda`, () => panelAction("product-active", { id: p.id, active: p.activo })),
  };

  return <Ctx.Provider value={{ ...datos, ...acc, listo: !!datos, error, reintentar, yo: user?.uid, oscuro, ruta, aviso, modal, enviando: enviando > 0, prod, setAviso }}>{children}</Ctx.Provider>;
};
