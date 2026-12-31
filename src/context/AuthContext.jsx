import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { subscribeToAuth, getUserProfile, registerUser, updateUserProfile } from "../services/firebase/auth";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser]       = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = subscribeToAuth(async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        const p = await getUserProfile(firebaseUser.uid);
        setProfile(p);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  // Al crear la cuenta, el aviso de sesión llega antes de que el perfil esté guardado
  const register = useCallback(async (data) => {
    const { uid } = await registerUser(data);
    setProfile(await getUserProfile(uid));
  }, []);

  // Guarda los datos de la compra que faltan en la cuenta. No pisa los que ya están
  const completeProfile = useCallback(async ({ name, lastName, dni, phone }) => {
    if (!user || !profile) return;
    const missing = Object.fromEntries(Object.entries({ name, lastName, dni, phone }).filter(([key, value]) => value && !profile[key]));
    if (!Object.keys(missing).length) return;
    await updateUserProfile(user.uid, missing);
    setProfile((p) => ({ ...p, ...missing }));
  }, [user, profile]);

  const ADMIN_ROLES = ["admin", "Propietario"];
  const isAdmin = ADMIN_ROLES.includes(profile?.role);
  const isAuthenticated = !!user;

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAdmin, isAuthenticated, register, completeProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};
