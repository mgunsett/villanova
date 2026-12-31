import { useState, useEffect } from "react";
import { Box, Flex, Spinner, Text } from "@chakra-ui/react";
import { initMercadoPago, Wallet } from "@mercadopago/sdk-react";
import { createCheckout } from "../../services/api";
import { Principal } from "../ui/Botones";

const MP_PUBLIC_KEY = import.meta.env.VITE_MERCADOPAGO_PUBLIC_KEY;

let mpInitialized = false;

const MercadoPagoButton = ({ orderData }) => {
  const [checkout, setCheckout] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!mpInitialized && MP_PUBLIC_KEY) {
      initMercadoPago(MP_PUBLIC_KEY, { locale: "es-AR" });
      mpInitialized = true;
    }
  }, []);

  useEffect(() => {
    if (!orderData) return;

    let cancelled = false;

    const loadCheckout = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await createCheckout(orderData);
        if (!cancelled) setCheckout(data);
      } catch (err) {
        console.error("MercadoPago checkout error:", err.code, err.detail, err);
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadCheckout();
    return () => { cancelled = true; };
  }, [orderData, attempt]);

  if (!MP_PUBLIC_KEY) return null;

  // El recuadro es blanco porque Mercado Pago agrega su propio texto debajo del botón
  return (
    <Box bg="white" color="brand.dark" borderRadius="lg" p={3} minH="80px" aria-busy={loading}>
      {loading && <Flex align="center" justify="center" gap={3} minH="56px" fontSize="16px"><Spinner size="sm" color="brand.ocean" />Preparando el pago</Flex>}
      {error && (
        <Box role="alert">
          <Text fontSize="16px" fontWeight={600} color="#B42318" mb={3}>{error}</Text>
          <Principal h="50px" onClick={() => setAttempt((n) => n + 1)}>Probar de nuevo</Principal>
        </Box>
      )}
      {checkout && (
        <Box id="wallet_container">
          <Wallet
            initialization={{ orderId: checkout.mpOrderId, clientToken: checkout.clientToken, redirectMode: "self" }}
            customization={{ visual: { buttonBackground: "black", borderRadius: "8px" } }}
          />
        </Box>
      )}
    </Box>
  );
};

export default MercadoPagoButton;
