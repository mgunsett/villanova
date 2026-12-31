import { Check, Clock, X } from "lucide-react";
import { TRANSFER_DISCOUNT } from "../../utils/constants";

const INICIO = ["Seguir mirando", "/"];

// Textos de cada estado del pago. "envio" indica si el pedido va a domicilio.
export const getEstadoPago = (estado, envio) => ({
  confirmando: { tono: "brand.ocean", titulo: "Confirmando tu pago", texto: "Estamos consultando con Mercado Pago. Puede tardar unos segundos.", pasos: [] },
  aprobado: {
    icono: Check, tono: "#16A34A", titulo: "Pago aprobado", texto: "Gracias por tu compra. Ya empezamos a preparar tu pedido.", boton: INICIO,
    pasos: [
      ["Preparamos tu pedido", "Está listo en 24 a 48 horas hábiles."],
      ["Te escribimos por WhatsApp", envio ? "Coordinamos la entrega en tu domicilio." : "Acordamos día y horario para que lo retires en el local."],
    ],
  },
  pendiente: {
    icono: Clock, tono: "brand.ocean", titulo: "Pago en proceso", texto: "Mercado Pago todavía lo está revisando. Te guardamos el pedido mientras tanto.", boton: INICIO,
    pasos: [
      ["No hace falta que pagues de nuevo", "Si elegiste pagar en efectivo, usá el cupón que te dio Mercado Pago."],
      ["Te avisamos por WhatsApp", "Apenas se acredite, preparamos tu pedido."],
    ],
  },
  rechazado: {
    icono: X, tono: "#B42318", titulo: "El pago no se completó", texto: "Tus productos siguen en el carrito, así que podés probar de nuevo.", boton: ["Volver al carrito", "/carrito"],
    pasos: [
      ["Probá con otra tarjeta", "También podés usar débito o dinero en cuenta de Mercado Pago."],
      ["Pagá por transferencia", `Tenés ${TRANSFER_DISCOUNT * 100}% de descuento en los productos.`],
    ],
  },
  sinConfirmar: {
    icono: Clock, tono: "brand.ocean", titulo: "Todavía no vemos tu pago", texto: "A veces tarda unos minutos en aparecer.", boton: INICIO,
    pasos: [
      ["Si ya pagaste, no vuelvas a hacerlo", "Te escribimos por WhatsApp cuando se acredite."],
      ["Si tenés dudas, escribinos", "Revisamos tu pedido y te contamos cómo quedó."],
    ],
  },
}[estado]);
