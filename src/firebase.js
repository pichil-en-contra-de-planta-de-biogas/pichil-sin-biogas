import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAcEz8NohQWWrqF-Ifyi-Tvts7mHn7aVtU",
  authDomain: "junta-de-vecinos-de-pichil.firebaseapp.com",
  projectId: "junta-de-vecinos-de-pichil",
  storageBucket: "junta-de-vecinos-de-pichil.firebasestorage.app",
  messagingSenderId: "565786281742",
  appId: "1:565786281742:web:c09c3a3efb77517702b95f"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
