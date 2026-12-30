/* Formato que pide wa.me: código de país + número. En Argentina, 549 + 10 dígitos */
export const toWhatsAppNumber = (raw = "") => {
  const digits = String(raw).replace(/\D/g, "").replace(/^0+/, "");
  if (digits.length === 10) return `549${digits}`;
  if (digits.length === 12 && digits.startsWith("54")) return `549${digits.slice(2)}`;
  return digits;
};

export const STORE_WHATSAPP = toWhatsAppNumber(import.meta.env.VITE_WHATSAPP_NUMBER);
