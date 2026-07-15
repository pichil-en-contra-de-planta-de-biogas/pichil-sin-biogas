import Voting from "./Voting";
import Comentarios from "./Comentarios";
import "./App.css";
function App() {
  return (
    <div className="app">
      <header className="hero">
        <h1>Pichil sin Planta de Biogás</h1>
        <p>
          Información y participación ciudadana sobre el proyecto de planta de
          biogás que afecta a nuestra comunidad.
        </p>
      </header>
      <main>
        <Voting />
        <Comentarios />
      </main>
      <footer>
        <p>Sitio informativo de la comunidad de Pichil.</p>
      </footer>
    </div>
  );
}
export default App;
