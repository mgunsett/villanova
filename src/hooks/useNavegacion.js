import { useDisclosure } from "@chakra-ui/react";
import { useLocation, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";

export const useNavegacion = () => {
  const irA = useNavigate();
  const { pathname } = useLocation();
  const { totalItems } = useCart();
  const { isAuthenticated, isAdmin } = useAuth();
  const ingreso = useDisclosure();
  const menu = useDisclosure();

  const irASeccion = (id) => {
    const bajar = () => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    if (pathname === "/") { bajar(); return; }
    irA("/");
    setTimeout(bajar, 300);
  };
  const irACuenta = () => (isAuthenticated ? irA("/mi-cuenta") : ingreso.onOpen());

  return { irA, irASeccion, irACuenta, pathname, totalItems, isAdmin, ingreso, menu };
};
