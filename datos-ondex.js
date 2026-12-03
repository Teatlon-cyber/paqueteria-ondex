// Capa de datos de ONDEX.
// - Modo DEMO (sin Firebase): todo se guarda en localStorage de este navegador
//   y se sincroniza entre pestañas abiertas.
// - Modo FIREBASE: Firestore + Authentication; datos compartidos entre dispositivos.
import { firebaseConfig, ADMINS } from "./config.js";

export const configurado = !String(firebaseConfig.apiKey).startsWith("PEGA_AQUI");
export const modo = configurado ? "firebase" : "demo";

const URL_FB = "https://www.gstatic.com/firebasejs/10.12.2/";
let FB = null;
async function fb() {
  if (FB) return FB;
  const [a, f, au] = await Promise.all([
    import(URL_FB + "firebase-app.js"),
    import(URL_FB + "firebase-firestore.js"),
    import(URL_FB + "firebase-auth.js")
  ]);
  const app = a.initializeApp(firebaseConfig);
  FB = { f, au, db: f.getFirestore(app), auth: au.getAuth(app) };
  return FB;
}

// ---------------- Almacenamiento local (demo) ----------------
const LK = "ondex-demo-v1";
const clone = o => (o == null ? o : JSON.parse(JSON.stringify(o)));
const subs = new Set();
function leerLocal() { try { return JSON.parse(localStorage.getItem(LK)) || {}; } catch (e) { return {}; } }
function guardarLocal(d) {
  try { localStorage.setItem(LK, JSON.stringify(d)); }
  catch (e) { throw { code: "quota", message: "El navegador se quedó sin espacio para la demo. Borra datos de demo desde el panel." }; }
  subs.forEach(fn => fn());
}
window.addEventListener("storage", e => { if (e.key === LK) subs.forEach(fn => fn()); });
const coleccion = (d, c) => d[c] || (d[c] = {});

export function borrarDemo() { localStorage.removeItem(LK); subs.forEach(fn => fn()); }

// ---------------- Operaciones genéricas ----------------
async function leer(c, id) {
  if (!configurado) return clone(coleccion(leerLocal(), c)[id] || null);
  const { f, db } = await fb();
  const s = await f.getDoc(f.doc(db, c, id));
  return s.exists() ? s.data() : null;
}

// ops: [{ tipo: "crear" | "set" | "merge" | "update" | "borrar", c, id, data }]
async function escribir(ops) {
  if (!configurado) {
    const d = leerLocal();
    for (const o of ops) {
      const C = coleccion(d, o.c);
      if (o.tipo === "crear" && C[o.id]) throw { code: "already-exists" };
      if (o.tipo === "update" && !C[o.id]) throw { code: "not-found" };
      if (o.tipo === "borrar") delete C[o.id];
      else if (o.tipo === "merge" || o.tipo === "update") C[o.id] = { ...(C[o.id] || {}), ...clone(o.data) };
      else C[o.id] = clone(o.data);
    }
    guardarLocal(d);
    return;
  }
  const { f, db } = await fb();
  const b = f.writeBatch(db);
  for (const o of ops) {
    const ref = f.doc(db, o.c, o.id);
    if (o.tipo === "borrar") b.delete(ref);
    else if (o.tipo === "update") b.update(ref, o.data);
    else if (o.tipo === "merge") b.set(ref, o.data, { merge: true });
    else b.set(ref, o.data);
  }
  await b.commit();
}

// Escucha una colección completa (o filtrada por un campo). Devuelve una función para dejar de escuchar.
export async function escuchar(c, cb, onErr, campo, valor) {
  if (!configurado) {
    const run = () => {
      let a = Object.values(coleccion(leerLocal(), c)).map(clone);
      if (campo) a = a.filter(x => x[campo] === valor);
      cb(a);
    };
    subs.add(run); setTimeout(run, 0);
    return () => subs.delete(run);
  }
  const { f, db } = await fb();
  let q = f.collection(db, c);
  if (campo) q = f.query(q, f.where(campo, "==", valor));
  return f.onSnapshot(q, s => cb(s.docs.map(d => d.data())), e => onErr && onErr(e));
}

// ---------------- Pedidos ----------------
export function datosRastreo(p) {
  return {
    folio: p.folio, estado: p.estado, zona: (p.dest && p.dest.zona) || "",
    creado: p.creado, actualizado: p.actualizado,
    historial: (p.historial || []).map(h => ({ estado: h.estado, at: h.at }))
  };
}
export const crearPedido = p => escribir([
  { tipo: "crear", c: "pedidos", id: p.folio, data: p },
  { tipo: "crear", c: "rastreo", id: p.folio, data: datosRastreo(p) }
]);
export const guardarPedido = p => escribir([
  { tipo: "set", c: "pedidos", id: p.folio, data: p },
  { tipo: "merge", c: "rastreo", id: p.folio, data: datosRastreo(p) }
]);
export const borrarPedido = folio => escribir([
  { tipo: "borrar", c: "pedidos", id: folio },
  { tipo: "borrar", c: "rastreo", id: folio },
  { tipo: "borrar", c: "pod", id: folio }
]);
// Cambios que puede hacer un repartidor (solo estos campos)
export function actualizarComoRepartidor(p, pod, fotoPublica) {
  const campos = { estado: p.estado, historial: p.historial, actualizado: p.actualizado, cod: p.cod };
  const r = { estado: p.estado, historial: datosRastreo(p).historial, actualizado: p.actualizado };
  if (fotoPublica) r.entrega = { at: p.actualizado, foto: fotoPublica };
  const ops = [{ tipo: "update", c: "pedidos", id: p.folio, data: campos }, { tipo: "update", c: "rastreo", id: p.folio, data: r }];
  if (pod) ops.push({ tipo: "set", c: "pod", id: p.folio, data: pod });
  return escribir(ops);
}
export const leerRastreo = folio => leer("rastreo", folio);
export const leerPod = folio => leer("pod", folio);

// ---------------- Negocios (clientes B2B) ----------------
export const crearNegocio = n => escribir([{ tipo: "crear", c: "negocios", id: n.id, data: n }]);
export const guardarNegocio = n => escribir([{ tipo: "set", c: "negocios", id: n.id, data: n }]);
export const borrarNegocio = id => escribir([{ tipo: "borrar", c: "negocios", id }]);

// ---------------- Atención a clientes ----------------
const seguimiento = q => ({ id: q.id, tipo: q.tipo, estado: q.estado, respuesta: q.respuesta || "", creado: q.creado, actualizado: q.actualizado });
export const crearQueja = q => escribir([
  { tipo: "crear", c: "quejas", id: q.id, data: q },
  { tipo: "crear", c: "seguimiento", id: q.id, data: seguimiento(q) }
]);
export const guardarQueja = q => escribir([
  { tipo: "set", c: "quejas", id: q.id, data: q },
  { tipo: "set", c: "seguimiento", id: q.id, data: seguimiento(q) }
]);
export const leerSeguimiento = id => leer("seguimiento", id);

// ---------------- Sesión ----------------
const SK = "ondex-sesion-demo";
const authSubs = new Set();
export const esAdmin = email => ADMINS.map(x => x.toLowerCase()).includes(String(email || "").toLowerCase());

export async function entrar(email, pass, ambito = "admin") {
  if (!configurado) {
    sessionStorage.setItem(SK + "-" + ambito, JSON.stringify({ email }));
    authSubs.forEach(fn => fn({ email }));
    return;
  }
  const { au, auth } = await fb();
  await au.signInWithEmailAndPassword(auth, email, pass);
}
export async function salir(ambito = "admin") {
  if (!configurado) { sessionStorage.removeItem(SK + "-" + ambito); authSubs.forEach(fn => fn(null)); return; }
  const { au, auth } = await fb();
  await au.signOut(auth);
}
export async function alCambiarSesion(cb, ambito = "admin") {
  if (!configurado) {
    authSubs.add(cb);
    let u = null; try { u = JSON.parse(sessionStorage.getItem(SK + "-" + ambito)); } catch (e) {}
    cb(u);
    return;
  }
  const { au, auth } = await fb();
  au.onAuthStateChanged(auth, u => cb(u ? { email: (u.email || "").toLowerCase() } : null));
}

// Mensaje entendible para errores de guardado
export function mensajeError(e) {
  const c = e && e.code;
  if (c === "permission-denied") return "No tienes permiso para esta acción (revisa firestore.rules).";
  if (c === "quota") return e.message;
  if (c === "unavailable") return "Sin conexión. Revisa tu internet e inténtalo de nuevo.";
  return "No se pudo guardar. Inténtalo de nuevo.";
}
