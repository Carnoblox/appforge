import { getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

/**
 * Configuração pública do app Web Firebase.
 * Essas informações identificam o projeto, mas não substituem regras de segurança.
 */
export const firebaseConfig = {
  apiKey: "AIzaSyBNz3hhUt6G8scLyy8u6rX8XNR2H4WXqnU",
  authDomain: "appforge-devsouza.firebaseapp.com",
  projectId: "appforge-devsouza",
  storageBucket: "appforge-devsouza.firebasestorage.app",
  messagingSenderId: "254675307658",
  appId: "1:254675307658:web:c97c3d79cd4c92c19af173",
  measurementId: "G-4006LNH214",
} as const;

export const firebaseApp = getApps()[0] ?? initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);
export const storage = getStorage(firebaseApp);
