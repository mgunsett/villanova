import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { z } from "zod";
import { useAuth } from "../context/AuthContext";
import { loginUser, resetPassword } from "../services/firebase/auth";

const email = z.string().trim().email("Revisá el email, parece incompleto");
const ESQUEMAS = {
  ingresar: z.object({ email, password: z.string().min(1, "Escribí tu contraseña") }),
  crear: z.object({ name: z.string().trim().min(2, "Escribí tu nombre"), lastName: z.string().trim().min(2, "Escribí tu apellido"), email, password: z.string().min(6, "Usá 6 caracteres o más") }),
  recuperar: z.object({ email }),
};

const ERRORES = {
  "auth/invalid-credential": "El email o la contraseña no coinciden. Probá de nuevo o recuperá tu contraseña.",
  "auth/email-already-in-use": "Ese email ya tiene una cuenta. Ingresá o recuperá tu contraseña.",
  "auth/too-many-requests": "Hubo muchos intentos seguidos. Esperá unos minutos y probá de nuevo.",
  "auth/network-request-failed": "No hay conexión. Revisá internet y probá de nuevo.",
};
ERRORES["auth/wrong-password"] = ERRORES["auth/invalid-credential"];
ERRORES["auth/user-not-found"] = ERRORES["auth/invalid-credential"];

/* Ingresar, crear cuenta o recuperar la contraseña. "vista" dice cuál de los tres */
export const useIngreso = (cerrar) => {
  const { register } = useAuth();
  const [vista, setVista] = useState("ingresar");
  const [error, setError] = useState("");
  // Email al que se mandó el enlace para cambiar la contraseña
  const [enviado, setEnviado] = useState("");
  const form = useForm({ resolver: zodResolver(ESQUEMAS[vista]), defaultValues: { name: "", lastName: "", email: "", password: "" } });

  const ir = (nueva) => { setVista(nueva); setError(""); setEnviado(""); form.clearErrors(); };

  const confirmar = form.handleSubmit(async (datos) => {
    setError("");
    try {
      if (vista === "recuperar") { await resetPassword(datos.email); setEnviado(datos.email); return; }
      if (vista === "crear") await register(datos);
      else await loginUser(datos.email, datos.password);
      toast.success(vista === "crear" ? "Cuenta creada" : "Sesión iniciada");
      cerrar();
    } catch (err) {
      if (!ERRORES[err.code]) console.error(err);
      setError(ERRORES[err.code] || "Algo salió mal. Probá de nuevo.");
    }
  });

  // El modal también se abre desde el carrito: sin stopPropagation se enviaría la compra
  const enviar = (e) => { e.stopPropagation(); return confirmar(e); };

  return { vista, ir, form, enviar, error, enviado, cargando: form.formState.isSubmitting };
};
