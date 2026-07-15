import { useState, useEffect } from "react";
import { db, auth, googleProvider } from "./firebase";
import {
  addDoc,
  collection,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { signInWithPopup, signOut, onAuthStateChanged } from "firebase/auth";

export default function Comentarios() {
  const [user, setUser] = useState(null);
  const [cargandoAuth, setCargandoAuth] = useState(true);
  const [comentarios, setComentarios] = useState([]);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setCargandoAuth(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const q = query(
      collection(db, "comentarios"),
      where("estado", "==", "aprobado"),
      orderBy("timestamp", "desc")
    );
    const unsub = onSnapshot(q, (snapshot) => {
      const lista = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));
      setComentarios(lista);
    });
    return () => unsub();
  }, []);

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

  async function enviarComentario(e) {
    e.preventDefault();
    if (!user || !texto.trim() || enviando) return;
    setEnviando(true);
    setError(null);
    try {
      await addDoc(collection(db, "comentarios"), {
        texto: texto.trim(),
        uid: user.uid,
        email: user.email,
        nombre: user.displayName || "vecino/a",
        estado: "pendiente",
        timestamp: serverTimestamp(),
      });
      setTexto("");
      setEnviado(true);
    } catch (err) {
      console.error(err);
      setError("No se pudo enviar tu comentario. Intenta de nuevo.");
    } finally {
      setEnviando(false);
    }
  }

  if (cargandoAuth) {
    return (
      <section className="comentarios">
        <p>Cargando...</p>
      </section>
    );
  }

  return (
    <section className="comentarios">
      <h2>Comentarios de la comunidad</h2>

      {!user ? (
        <div className="comentarios-login">
          <p>Inicia sesión con Google para dejar tu comentario.</p>
          <button className="btn-google" onClick={iniciarSesion}>
            Iniciar sesión con Google
          </button>
        </div>
      ) : (
        <div className="comentarios-form-wrap">
          <p className="comentarios-sesion">
            Sesión iniciada como {user.email}{" "}
            <button className="btn-link" onClick={cerrarSesion}>
              cerrar sesión
            </button>
          </p>

          <form className="comentarios-form" onSubmit={enviarComentario}>
            <textarea
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Escribe tu comentario sobre el proyecto..."
              maxLength={1000}
              rows={4}
              disabled={enviando}
            />
            <button type="submit" disabled={enviando || !texto.trim()}>
              {enviando ? "Enviando..." : "Enviar comentario"}
            </button>
          </form>

          {enviado && (
            <p className="comentarios-gracias">
              Gracias, tu comentario fue enviado y quedó en revisión. Se
              publicará una vez aprobado.
            </p>
          )}
        </div>
      )}

      {error && <p className="comentarios-error">{error}</p>}

      <div className="comentarios-lista">
        {comentarios.length === 0 ? (
          <p className="comentarios-vacio">
            Todavía no hay comentarios aprobados. ¡Sé el primero en opinar!
          </p>
        ) : (
          comentarios.map((c) => (
            <div key={c.id} className="comentario-item">
              <p className="comentario-texto">{c.texto}</p>
              <p className="comentario-autor">
                — {c.nombre}
                {c.timestamp?.toDate
                  ? ", " +
                    c.timestamp.toDate().toLocaleDateString("es-CL", {
                      dateStyle: "long",
                    })
                  : ""}
              </p>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
