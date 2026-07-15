# Pichil sin Planta de Biogás — Estado del Proyecto

Última actualización: 14 julio 2026

## Propósito del proyecto

Landing page + sistema de votación pública para que la comunidad de Pichil se
manifieste "a favor" o "en contra" de un proyecto de planta de biogás, deje
comentarios sobre el caso, y se muestren fotos/videos de reuniones vecinales y
casos similares (ej. Pelequén, Osorno) como referencia. El objetivo es que el
sitio sea creíble, transparente y sirva como respaldo real (votos y comentarios
verificables) ante autoridades, prensa, o instancias de participación ciudadana.

Contexto: el proyecto de planta de biogás ya está aprobado y no se puede
detener, pero se busca generar conciencia y respaldo comunitario. Se está
construyendo de forma autodidacta, con la idea de mostrárselo después al
presidente de la junta de vecinos y luego difundirlo más ampliamente (radio,
diario, posiblemente a nivel nacional si toma fuerza).

Este proyecto es completamente independiente de FertiCalc/AgroLogic — cuentas,
repo, carpeta local y Firebase separados.

## Cuentas y nombres (confirmado)

- **Correo dedicado al proyecto:** pichilsinbiogas@gmail.com
- **Organización de GitHub:** github.com/pichil-en-contra-de-planta-de-biogas
  - PENDIENTE: crear el repositorio específico dentro de esta organización
    (nombre del repo aún no decidido — sugerencia dada: pichil-sin-biogas,
    igual al nombre de la carpeta local)
- **Proyecto de Firebase:** junta-de-vecinos-de-pichil
  - Project ID: junta-de-vecinos-de-pichil
  - Project number: 565786281742
  - Cuenta de Google: pichilsinbiogas@gmail.com
  - Plan: Spark (gratis, $0/mes)
- **Cuenta de EmailJS:** creada con pichilsinbiogas@gmail.com (plan gratis,
  200 correos/mes, sin tarjeta)
  - Service ID: service_gxj21i4 (servicio Gmail conectado)
  - Template ID: template_n624muk (plantilla "Comprobante de tu voto")
  - Public Key: s8tdpiQDsUMD2Gtr2

## Carpeta local del proyecto

- Ubicación: ~/pichil-sin-biogas
- Creada con: npm create vite@latest pichil-sin-biogas -- --template react
- Linter elegido durante el scaffold: Oxlint
- Servidor de desarrollo probado y funcionando (VITE v8.1.4, puerto 5173)

## firebaseConfig (datos públicos, seguros de subir al repo)

const firebaseConfig = {
  apiKey: "AIzaSyAcEz8NohQWWrqF-Ifyi-Tvts7mHn7aVtU",
  authDomain: "junta-de-vecinos-de-pichil.firebaseapp.com",
  projectId: "junta-de-vecinos-de-pichil",
  storageBucket: "junta-de-vecinos-de-pichil.firebasestorage.app",
  messagingSenderId: "565786281742",
  appId: "1:565786281742:web:c09c3a3efb77517702b95f"
};

## Stack técnico decidido

- **Frontend:** React + Vite (deploy con npm run build && npm run deploy vía
  gh-pages, mismo flujo que FertiCalc)
- **Backend/datos:** Firebase (plan gratis, Spark)
  - Firestore Database → activo, guarda votos y comentarios
  - Authentication → activo, métodos "Email/contraseña" y "Google" habilitados
  - Storage → DESCARTADO (exige plan pago Blaze con tarjeta)
- **Envío de correos:** EmailJS (plan gratis, sin tarjeta) — envía el
  comprobante de voto directo desde el navegador de la persona, sin necesitar
  Firebase Cloud Functions (que sí exigiría plan Blaze)
- **Hosting:** GitHub Pages (no Firebase Hosting)

## Decisiones de diseño y seguridad ya tomadas

- **Autenticación obligatoria con Google** para votar y comentar (decidido en
  esta sesión, reemplaza el sistema anterior de "un voto por
  navegador/dispositivo" que sí llegó a probarse y funcionar, pero se
  consideró insuficiente para la credibilidad del sitio)
  - Se evaluó también RUT, mismo Facebook: para RUT se descartó por ser dato
    personal sensible (Ley 19.628) y no gratis de verificar; Facebook Login
    se descartó por requerir revisión de app más compleja que Google
- **Un voto por cuenta de Google, inmutable:** el documento de voto en
  Firestore usa el uid del usuario como ID del documento, así que solo se
  puede crear una vez por cuenta y nunca se puede editar ni borrar (ni por el
  admin ni por terceros)
- **Comprobante de voto por correo:** al votar, se envía automáticamente un
  correo (vía EmailJS) a la cuenta de Gmail de quien votó, confirmando la
  opción elegida y la fecha/hora — ya probado y funcionando
- **Fotos y videos:** SOLO el administrador (Holi, el propio dueño del
  proyecto) los sube, desde un panel protegido (pendiente de construir)
- **Comentarios del público:** quedan en cola de revisión, se aprueban antes
  de mostrarse públicamente (requieren sesión con Google también)
- **Idiomas:** debe soportar múltiples idiomas (pendiente definir cuáles)

## Reglas de seguridad de Firestore (ya publicadas)

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    match /votos/{uid} {
      allow read: if true;
      allow create: if request.auth != null
                    && request.auth.uid == uid
                    && !exists(/databases/$(database)/documents/votos/$(uid));
      allow update, delete: if false;
    }

    match /comentarios/{comentarioId} {
      allow read: if true;
      allow create: if request.auth != null;
      allow update, delete: if request.auth != null;
    }

  }
}

Nota: la regla de comentarios "update, delete: if request.auth != null" es
temporal — permite que cualquier usuario logueado apruebe/edite comentarios.
Falta restringirla solo al admin real cuando se construya el panel de
administrador (por ejemplo, comparando contra el uid fijo de Holi o usando
custom claims de Firebase Auth).

## Estructura de datos en Firestore

**Colección `votos`** — documento con ID = uid del usuario:
{
  opcion: "favor" | "contra",
  email: "correo@gmail.com",
  timestamp: <server timestamp>
}

**Colección `comentarios`** (aún no implementada en código, solo en reglas):
{
  texto: "...",
  uid: "...",
  email: "...",
  estado: "pendiente" | "aprobado",
  timestamp: <server timestamp>
}

## Archivos de código ya creados/actualizados

- **src/firebase.js** — inicializa Firebase, exporta db, auth, y
  googleProvider (GoogleAuthProvider)
- **src/Voting.jsx** — componente de votación completo:
  - Login con Google (signInWithPopup)
  - Revisa si el usuario ya votó (documento en votos/{uid})
  - Botones "A favor"/"En contra" (deshabilitados tras votar)
  - Conteo en tiempo real vía onSnapshot
  - Envío de comprobante por EmailJS al votar
  - Botón de cerrar sesión
- **src/App.jsx** — landing page esqueleto: hero con título y descripción,
  <Voting /> en el main, footer simple

## Estado probado y funcionando

- Votación con Google + Firestore: CONFIRMADO funcionando end to end
- Envío de correo de comprobante vía EmailJS: CONFIRMADO, llega a la bandeja
  de entrada del votante

## Pendiente AHORA MISMO (en orden)

1. Sección de comentarios (mismo patrón: requiere login Google, guarda con
   estado "pendiente", el admin aprueba)
2. Galería de fotos/videos de referencia (Pelequén, Osorno, etc.) — el propio
   dueño del proyecto subirá el contenido
3. Panel de administrador (login restringido solo a Holi, para aprobar
   comentarios y subir fotos/videos) — falta definir cómo restringir el
   acceso solo a la cuenta admin (custom claims o uid fijo)
4. Restringir la regla de Firestore de "comentarios" para que solo el admin
   pueda aprobar/editar/borrar (ahora mismo cualquier usuario logueado puede)
5. Decidir y crear el repositorio dentro de la organización de GitHub
6. Deploy a GitHub Pages

## Pendiente más adelante (sin apuro)

- Definir contenido real del caso Pichil (empresa/proyecto, ubicación exacta,
  qué pide la comunidad) - lo pasará el dueño del proyecto más adelante
- Definir qué casos similares (Pelequén, Osorno, u otros) se incluirán
- Sección de informes/material informativo (de la comunidad y de otros casos)
  para que la gente se informe sobre lo que está pasando y lo que podría pasar
- Definir idiomas exactos del sitio
- Diseño visual: colores, tipografía, estilo (por ahora usa estilos por
  defecto de Vite, sin identidad propia)
- Monitorear límites de los planes gratis si el sitio se hace conocido:
  - Firestore Spark: 50,000 lecturas / 20,000 escrituras al día gratis
  - EmailJS: 200 correos al mes gratis (esto se agotaría primero si hay
    mucho tráfico) — si se necesita más, pasar a un plan pago; la junta de
    vecinos evaluaría cubrir ese costo si hay datos reales de uso que lo
    justifiquen

## Notas de proceso (heredadas + nuevas de esta sesión)

- Python para reemplazar texto: verificar con assert content.count(old) == 1
  antes de reemplazar. Si falla pero el texto se ve idéntico, probar reemplazo
  línea por línea (readlines())
- **IMPORTANTE — pegar comandos largos en la terminal:** los heredocs
  (cat > archivo << 'EOF' ... EOF) de varias líneas se han corrompido
  repetidamente al pegarse en esta terminal (el contenido se corta o se
  mezcla con el siguiente comando). La solución que SÍ funcionó de forma
  confiable: codificar el contenido del archivo en base64 y pasarlo como
  comando de una sola línea con `echo 'BASE64...' | base64 -d > archivo`.
  Si el contenido es muy largo para una sola línea, partirlo en varios
  `echo 'BASE64_PARTE...' >> archivo.b64` (ejecutados uno por uno, esperando
  el prompt entre cada uno) y al final `base64 -d archivo.b64 > archivo`.
  Siempre verificar con `wc -l archivo` que el número de líneas sea el
  esperado.
- Preferencia del usuario: todos los comandos de terminal deben darse con el
  prefijo "cd ~/pichil-sin-biogas &&" para asegurar que se ejecuten en la
  carpeta correcta, sin importar dónde esté parada la terminal
- No pegar bloques de terminal muy largos de otra forma - verificar con git
  diff o git status antes de asumir que algo se rompió
- OJO con "npm create vite": el asistente interactivo se responde con flechas
  + Enter, no escribiendo texto. Si eliges instalar y arrancar, VITE INICIA EL
  SERVIDOR Y BLOQUEA LA TERMINAL - hay que presionar Ctrl+C para detenerlo
- git --no-pager diff evita el paginador less
- firebaseConfig es público y seguro de subir al repo - la seguridad real se
  controla con las Reglas de Seguridad de Firestore, no ocultando esas claves
- El Service ID, Template ID y Public Key de EmailJS también son seguros de
  usar en el código del frontend (están pensados para uso público del lado
  del cliente); lo que hay que cuidar es la Private Key de EmailJS (no
  usada en este proyecto) y las credenciales de acceso a las cuentas
  (Gmail, Firebase, EmailJS), que no van en el código
- CDN de GitHub Pages tarda ~10 min en propagar cambios
- Mantener este proyecto separado de FertiCalc/AgroLogic (carpetas, repos,
  cuentas, correos)
- Para recuperar el estado en un chat nuevo: correr
  cat ~/pichil-sin-biogas/PROGRESS.md y pegar el resultado al inicio
