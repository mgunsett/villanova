import { useEffect, useState } from "react";
import { VStack, Text, Button, Box, Spinner } from "@chakra-ui/react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle, Clock, XCircle } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { syncOrder } from "../../services/api";
import { getLastOrder, settleLastOrder } from "../../utils/lastOrder";

const VIEWS = {
  checking: {
    color: "brand.ocean",
    icon: <Spinner size="xl" thickness="3px" />,
    title: "Confirmando tu pago",
    text: "Estamos consultando con Mercado Pago. Puede tardar unos segundos.",
  },
  approved: {
    color: "brand.success",
    icon: <CheckCircle size={64} />,
    title: "¡Pago exitoso!",
    text: "Tu pedido fue registrado. Te contactaremos por WhatsApp para coordinar la entrega.",
  },
  pending: {
    color: "brand.ocean",
    icon: <Clock size={64} />,
    title: "Pago pendiente",
    text: "Tu pago está siendo procesado. Guardamos tu pedido mientras se confirma.",
  },
  failed: {
    color: "brand.error",
    icon: <XCircle size={64} />,
    title: "Pago fallido",
    text: "Hubo un problema con tu pago. Podés intentar nuevamente o contactarnos por WhatsApp.",
  },
  unknown: {
    color: "brand.ocean",
    icon: <Clock size={64} />,
    title: "Todavía no confirmamos tu pago",
    text: "Si ya pagaste, no vuelvas a hacerlo: te contactaremos cuando se acredite. Ante cualquier duda, escribinos por WhatsApp.",
  },
};

const ATTEMPTS = 6;
const WAIT_MS = 2500;

/* Muestra el estado real del pedido, sin confiar en la dirección a la que volvió el cliente */
const PaymentResult = ({ failed = false }) => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { clearCart } = useCart();
  const paymentId = params.get("payment_id") || params.get("collection_id");
  const [view, setView] = useState("checking");

  useEffect(() => {
    let cancelled = false;
    let timer;

    const check = async (attempt) => {
      const order = getLastOrder();
      let status = null;
      if (order) {
        try {
          status = await syncOrder(order, paymentId);
        } catch (err) {
          console.error("No se pudo consultar el pedido:", err);
        }
      }
      if (cancelled) return;

      if (status?.paid || status?.mpStatus === "pending") {
        setView(status.paid ? "approved" : "pending");
        clearCart();
        settleLastOrder();
      } else if (failed) {
        setView("failed");
      } else if (order && attempt < ATTEMPTS) {
        timer = setTimeout(() => check(attempt + 1), WAIT_MS);
      } else {
        setView("unknown");
      }
    };

    check(1);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [paymentId, failed, clearCart]);

  const { color, icon, title, text } = VIEWS[view];

  return (
    <VStack py={32} spacing={6} textAlign="center" px={4} aria-live="polite">
      <Box color={color}>{icon}</Box>
      <Text fontFamily="heading" fontSize="5xl" color="brand.dark">{title}</Text>
      <Text fontFamily="body" color="brand.muted" maxW="400px">{text}</Text>
      {view === "failed" ? (
        <Button variant="primary" onClick={() => navigate("/carrito")}>Volver al carrito</Button>
      ) : view !== "checking" && (
        <Button variant="primary" onClick={() => navigate("/")}>Volver al inicio</Button>
      )}
    </VStack>
  );
};

export default PaymentResult;
