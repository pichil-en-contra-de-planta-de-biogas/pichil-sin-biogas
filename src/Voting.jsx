import { useState, useEffect } from "react";
import { db, auth, googleProvider } from "./firebase";
import {
  doc,
  setDoc,
  getDoc,
  collection,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";
import { signInWithPopup, signOut, onAuthStateChanged } from "firebase/auth";
import emailjs from "@emailjs/browser";

const EMAILJS_SERVICE_ID = "service_gxj21i4";
const EMAILJS_TEMPLATE_ID = "template_n624muk";
const EMAILJS_PUBLIC_KEY = "s8tdpiQDsUMD2Gtr2";

export default function Voting() {
  const [user, setUser] = useState(null);
  const [cargandoAuth, setCargandoAuth] = useState(true);
  const [conteo, setConteo] = useState({ favor: 0, contra: 0 });
  const [miVoto, setMiVoto] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);

  // Escucha el estado de sesión (si ya inició sesión con Google o no)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setCargandoAuth(false);
    });
    return () => unsub();
  }, []);

  // Escucha el conteo total de votos en tiempo real
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "votos"), (snapshot) => {
      let favor = 0;
      let contra = 0;
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.opcion === "favor") favor++;
        if (data.opcion === "contra") contra++;
      });
      setConteo({ favor, contra });
    });
    return () => unsub();
  }, []);

  // Revisa si el usuario logueado ya votó antes (documento con su uid como ID)
  useEffect(() => {
    async function revisarVoto() {
      if (!user) {
        setMiVoto(null);
        return;
      }
      const ref = doc(db, "votos", user.uid);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        setMiVoto(snap.data().opcion);
      } else {
        setMiVoto(null);
      }
    }
    revisarVoto();
  }, [user]);

  async function iniciarSesion() {
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error(err);
      setError("No se pudo iniciar sesión con Google. Intenta de nuevo.");
    }
  }

  async function cerrarSesion() {
    await signOut(auth);
  }

  async function votar(opcion) {
    if (!user || miVoto || enviando) return;
    setEnviando(true);
    setError(null);
    try {
      const ref = doc(db, "votos", user.uid);
      await setDoc(ref, {
        opcion,
        email: user.email,
        timestamp: serverTimestamp(),
      });
      setMiVoto(opcion);

      const fecha = new Date().toLocaleString("es-CL", {
        dateStyle: "long",
        timeStyle: "short",
      });

      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        {
          to_email: user.email,
          name: user.displayName || "vecino/a",
          email: user.email,
          opcion: opcion === "favor" ? "A FAVOR" : "EN CONTRA",
          fecha,
        },
        { publicKey: EMAILJS_PUBLIC_KEY }
      );
    } catch (err) {
      console.error(err);
      setError("No se pudo registrar tu voto. Intenta de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  const total = conteo.favor + conteo.contra;
  const pctFavor = total > 0 ? Math.round((conteo.favor / total) * 100) : 0;
  const pctContra = total > 0 ? Math.round((conteo.contra / total) * 100) : 0;

  if (cargandoAuth) {
    return (
      <section className="voting">
        <p>Cargando...</p>
      </section>
    );
  }

  return (
    <section className="voting">
      <h2>¿Qué opinas del proyecto de planta de biogás en Pichil?</h2>

      {!user ? (
        <div className="voting-login">
          <p>Inicia sesión con Google para votar y comentar.</p>
          <button className="btn-google" onClick={iniciarSesion}>
            Iniciar sesión con Google
          </button>
        </div>
      ) : !miVoto ? (
        <div className="voting-buttons">
          <p className="voting-sesion">
            Sesión iniciada como {user.email} —{" "}
            <button className="btn-link" onClick={cerrarSesion}>
              cerrar sesión
            </button>
          </p>
          <button
            className="btn-favor"
            onClick={() => votar("favor")}
            disabled={enviando}
          >
            A favor
          </button>
          <button
            className="btn-contra"
            onClick={() => votar("contra")}
            disabled={enviando}
          >
            En contra
          </button>
        </div>
      ) : (
        <div>
          <p className="voting-gracias">
            Gracias por participar. Tu voto ({miVoto === "favor" ? "A favor" : "En contra"}
            ) ya quedó registrado, y te enviamos un comprobante a {user.email}.
          </p>
          <p className="voting-sesion">
            <button className="btn-link" onClick={cerrarSesion}>
              cerrar sesión
            </button>
          </p>
        </div>
      )}

      {error && <p className="voting-error">{error}</p>}

      <div className="voting-resultados">
        <p>Total de votos: {total}</p>
        <div className="barra">
          <div className="barra-favor" style={{ width: `${pctFavor}%` }} />
          <div className="barra-contra" style={{ width: `${pctContra}%` }} />
        </div>
        <p>A favor: {conteo.favor} ({pctFavor}%) — En contra: {conteo.contra} ({pctContra}%)</p>
      </div>
    </section>
  );
}
