import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  sendPasswordResetEmail,
} from "firebase/auth";
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "./config";

export const registerUser = async ({ name, lastName, email, password }) => {
  const displayName = `${name} ${lastName}`;
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(user, { displayName });
  await setDoc(doc(db, "users", user.uid), {
    displayName,
    name,
    lastName,
    email,
    role: "customer",
    createdAt: serverTimestamp(),
  });
  return user;
};

export const loginUser = (email, password) =>
  signInWithEmailAndPassword(auth, email, password);

/* El correo llega en español. Si el email no tiene cuenta, no se avisa */
export const resetPassword = async (email) => {
  auth.languageCode = "es";
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (err) {
    if (err.code !== "auth/user-not-found") throw err;
  }
};

export const updateUserProfile = (uid, data) => updateDoc(doc(db, "users", uid), data);

export const logoutUser = () => signOut(auth);

export const subscribeToAuth = (callback) => onAuthStateChanged(auth, callback);

export const getUserProfile = async (uid) => {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? snap.data() : null;
};
