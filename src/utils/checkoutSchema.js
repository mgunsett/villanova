import { z } from "zod";

/* Lo usan el formulario y el servidor */
export const checkoutSchema = z.object({
  shippingMethod: z.enum(["local", "delivery"]),
  name:     z.string().min(2, "Nombre requerido"),
  lastName: z.string().min(2, "Apellido requerido"),
  dni:      z.string().regex(/^\d{7,9}$/, "DNI inválido"),
  email:    z.string().email("Email inválido"),
  phone:    z.string().min(8, "Teléfono requerido"),
  address:  z.string().optional().default(""),
  city:     z.string().optional().default(""),
  province: z.string().optional().default(""),
  zip:      z.string().optional().default(""),
}).superRefine((data, ctx) => {
  if (data.shippingMethod === "delivery") {
    if (!data.address || data.address.length < 5)
      ctx.addIssue({ code: "custom", path: ["address"], message: "Dirección requerida" });
    if (!data.city || data.city.length < 2)
      ctx.addIssue({ code: "custom", path: ["city"], message: "Ciudad requerida" });
    if (!data.province || data.province.length < 2)
      ctx.addIssue({ code: "custom", path: ["province"], message: "Provincia requerida" });
    if (!data.zip || data.zip.length < 4)
      ctx.addIssue({ code: "custom", path: ["zip"], message: "Código postal requerido" });
  }
});
