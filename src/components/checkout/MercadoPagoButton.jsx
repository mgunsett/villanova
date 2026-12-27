import { useState, useEffect } from "react";
import { Box, Button, Text, Spinner, VStack } from "@chakra-ui/react";
import { initMercadoPago, Wallet } from "@mercadopago/sdk-react";
import { createPreference } from "../../services/api";

const MP_PUBLIC_KEY = import.meta.env.VITE_MERCADOPAGO_PUBLIC_KEY;

let mpInitialized = false;

const MercadoPagoButton = ({ orderData, disabled }) => {
  const [preferenceId, setPreferenceId] = useState(null);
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
    if (!orderData || disabled) return;

    let cancelled = false;

    const loadPreference = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await createPreference(orderData);
        if (!cancelled) setPreferenceId(data.preferenceId);
      } catch (err) {
        console.error("MercadoPago preference error:", err.code, err.detail, err);
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadPreference();
    return () => { cancelled = true; };
  }, [orderData, disabled, attempt]);

  if (!MP_PUBLIC_KEY) return null;

  return (
    <Box
      bg="brand.white"
      borderRadius="lg"
      border="0.5px solid rgba(160,120,90,0.15)"
      p={5}
    >
      <VStack spacing={3} align="stretch">
        <Text fontFamily="body" fontSize="sm" fontWeight={500} color="brand.dark">
          💳 Pagar con MercadoPago
        </Text>
        <Text fontFamily="body" fontSize="xs" color="brand.muted">
          Tarjeta de crédito, débito o dinero en cuenta
        </Text>

        {loading && (
          <Box textAlign="center" py={4}>
            <Spinner size="sm" color="brand.ocean" />
          </Box>
        )}

        {error && (
          <Text fontFamily="body" fontSize="xs" color="brand.error">
            {error}
          </Text>
        )}

        {error && (
          <Button variant="outline" size="sm" onClick={() => setAttempt((n) => n + 1)}>
            Reintentar
          </Button>
        )}

        {preferenceId && (
          <Box id="wallet_container">
            <Wallet
              initialization={{ preferenceId, redirectMode: "self" }}
              customization={{ visual: { buttonBackground: "black", borderRadius: "8px" } }}
            />
          </Box>
        )}
      </VStack>
    </Box>
  );
};

export default MercadoPagoButton;
