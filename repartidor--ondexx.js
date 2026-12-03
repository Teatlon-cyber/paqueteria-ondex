// Ondex Driver: app web para repartidores (funciona en el celular).
import { $, $$, esc, money, money0, fdate, cls, clone, pintarMarco, comprimirImagen, linkWhatsApp, toast } from "./comun.js";
import { REPARTIDORES } from "./config.js";
import { configurado, escuchar, actualizarComoRepartidor, entrar, salir, alCambiarSesion, mensajeError } from "./datos.js";

pintarMarco("", { equipo: "Ondex Driver" });
let yo = null, pedidos = [], unsub = null, vista = "pend", incid = null, actual = null, gps = null, hayFirma = false, foto = "";

// ---------------- Sesión ----------------
if (!configurado) {
  $("#w-mail").hidden = true; $("#w-pass").hidden = true; $("#w-sel").hidden = false;
  $("#lsel").innerHTML = REPARTIDORES.map(r => `<option value="${esc(r.correo.toLowerCase())}">${esc(r.nombre)} · ${esc(r.unidad)}</option>`).join("");
  $("#login-sub").textContent = "Modo demostración: elige un repartidor. Con Firebase conectado se pide correo y contraseña.";
}
$("#flogin").addEventListener("submit", async e => {
  e.preventDefault(); $("#lerr").textContent = "";
  try { await entrar(configurado ? $("#lmail").value.trim() : $("#lsel").value, $("#lpass").value, "repartidor"); }
  catch (err) { $("#lerr").textContent = "Correo o contraseña incorrectos."; }
});
$("#salir").addEventListener("click", () => salir("repartidor"));
const iniciarSesion = () => alCambiarSesion(async u => {
  if (unsub) { const f = await unsub; f && f(); unsub = null; }
  yo = u;
  $("#v-login").hidden = !!u; $("#v-app").hidden = !u;
  if (!u) return;
  const r = REPARTIDORES.find(x => x.correo.toLowerCase() === u.email.toLowerCase());
  $("#quien").textContent = r ? `${r.nombre} · ${r.unidad}` : u.email;
  unsub = escuchar("pedidos", a => { pedidos = a; render(); }, () => toast("Sin conexión con la base de datos"), "repartidor", u.email.toLowerCase());
}, "repartidor");

// ---------------- Lista de entregas ----------------
const ORDEN = { "Registrado": 0, "Recolectado": 1, "En ruta": 2, "Incidencia": 3 };
const hoy = iso => new Date(iso).toDateString() === new Date().toDateString();
const mapa = (dir, col) => "https://www.google.com/maps/search/" + encodeURIComponent([dir, col, "Mazatlán, Sinaloa"].filter(Boolean).join(", "));
function render() {
  const pend = pedidos.filter(p => p.estado in ORDEN).sort((a, b) => ORDEN[a.estado] - ORDEN[b.estado] || String(a.ciclo).localeCompare(String(b.ciclo)) || String(a.creado).localeCompare(String(b.creado)));
  const hechos = pedidos.filter(p => p.estado === "Entregado" && hoy(p.actualizado));
  const cobrado = hechos.filter(p => p.cod && p.cod.cobrado).reduce((s, p) => s + (Number(p.cod.monto) || 0), 0);
  $("#kpis").innerHTML = [["Pendientes", pend.length], ["Entregados hoy", hechos.length], ["Efectivo cobrado", money0(cobrado)]].map(([l, v], i) => `<div class="kpi${i === 0 ? " hl" : ""}"><b>${esc(v)}</b><span>${l}</span></div>`).join("");
  $$("[data-v]").forEach(c => c.setAttribute("aria-pressed", c.dataset.v === vista));
  const lista = vista === "pend" ? pend : hechos;
  if (!lista.length) { $("#lista").innerHTML = `<div class="empty mt"><h3>${vista === "pend" ? "No tienes entregas pendientes" : "Aún no entregas nada hoy"}</h3><p>Cuando el administrador te asigne pedidos aparecerán aquí al instante.</p></div>`; return; }
  $("#lista").innerHTML = lista.map(p => {
    const d = p.dest || {}, r = p.rem || {}, recolectar = p.estado === "Registrado";
    const quien = recolectar ? r : d;
    let btns = "";
    if (p.estado === "Registrado") btns = `<button class="btn pri" data-a="recolectar" data-f="${esc(p.folio)}">Ya lo recolecté</button>`;
    if (p.estado === "Recolectado") btns = `<button class="btn pri" data-a="ruta" data-f="${esc(p.folio)}">Salir a ruta</button>`;
    if (p.estado === "En ruta") btns = `<button class="btn pri" data-a="entregar" data-f="${esc(p.folio)}">Entregar</button><button class="btn" data-a="inc" data-f="${esc(p.folio)}">No se pudo entregar</button>`;
    if (p.estado === "Incidencia") btns = `<button class="btn pri" data-a="reintentar" data-f="${esc(p.folio)}">Reintentar entrega</button>`;
    const inc = incid === p.folio ? `<div class="mini"><label>Motivo<select id="inc-m"><option>Destinatario ausente</option><option>Dirección incorrecta o incompleta</option><option>Rechazó el paquete</option><option>Paquete dañado</option><option>Otro</option></select></label><div class="acts"><button class="btn pri" data-a="inc-ok" data-f="${esc(p.folio)}">Registrar</button><button class="btn" data-a="inc-x">Cancelar</button></div></div>` : "";
    return `<article class="job">
<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span class="folio">${esc(p.folio)}</span><span class="pill ${cls(p.estado)}">${esc(p.estado)}</span></div>
<p class="eyebrow" style="margin:12px 0 2px">${recolectar ? "Recolectar con" : "Entregar a"}</p>
<h3>${esc(quien.nombre)}</h3>
<p class="sub" style="margin:4px 0">${esc(recolectar ? (p.modalidad === "hub" ? "Lo deja en micro-hub " + p.origenHub : r.dir) : [d.dir, d.col].filter(Boolean).join(", "))}${!recolectar && d.ref ? " · " + esc(d.ref) : ""}</p>
<p class="sub small" style="margin:0">${esc(d.zona)} · ${esc(p.ciclo)} · ${esc((p.paq || {}).peso)} kg${p.notas ? " · " + esc(p.notas) : ""}</p>
${p.cod && p.cod.activo && !recolectar ? `<p class="cod">Cobrar al entregar: ${money(p.cod.monto)}</p>` : ""}
<div class="acts mt">${btns}</div>
<div class="acts mt"><a class="btn sm" target="_blank" rel="noopener" href="${esc(mapa(recolectar ? r.dir : d.dir, recolectar ? "" : d.col))}">Abrir en Maps</a>
<a class="btn sm" href="tel:${esc(String(quien.tel || "").replace(/[^\d+]/g, ""))}">Llamar</a>
<a class="btn sm wa" target="_blank" rel="noopener" href="${esc(linkWhatsApp(quien.tel, `Hola ${quien.nombre}, soy tu repartidor de ONDEX (envío ${p.folio}). Voy en camino.`))}">WhatsApp</a></div>
${inc}</article>`;
  }).join("");
}
$$("[data-v]").forEach(c => c.addEventListener("click", () => { vista = c.dataset.v; render(); }));

async function cambiar(p, estado, nota) {
  const c = clone(p), now = new Date().toISOString();
  c.estado = estado; c.actualizado = now; c.historial = [...(c.historial || []), { estado, at: now, nota: nota || "" }];
  try { await actualizarComoRepartidor(c); toast(`${c.folio}: ${estado}`); } catch (e) { toast(mensajeError(e)); }
}
$("#lista").addEventListener("click", e => {
  const b = e.target.closest("[data-a]"); if (!b) return;
  const p = pedidos.find(x => x.folio === b.dataset.f);
  const a = b.dataset.a;
  if (a === "inc-x") { incid = null; return render(); }
  if (!p) return;
  if (a === "recolectar") return cambiar(p, "Recolectado", "Recolectado por el repartidor");
  if (a === "ruta") return cambiar(p, "En ruta", "");
  if (a === "reintentar") return cambiar(p, "En ruta", "Reintento de entrega");
  if (a === "inc") { incid = p.folio; return render(); }
  if (a === "inc-ok") { incid = null; return cambiar(p, "Incidencia", $("#inc-m").value); }
  if (a === "entregar") abrirPod(p);
});

// ---------------- Prueba de entrega (foto, firma y GPS) ----------------
const cv = $("#firma"), ctx = cv.getContext("2d");
function prepararFirma() {
  const r = cv.getBoundingClientRect(), k = window.devicePixelRatio || 1;
  cv.width = Math.round(r.width * k); cv.height = Math.round(r.height * k);
  ctx.setTransform(k, 0, 0, k, 0, 0); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, r.width, r.height);
  ctx.lineWidth = 2.5; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#141414"; hayFirma = false;
}
let dibujando = false;
const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener("pointerdown", e => { dibujando = true; cv.setPointerCapture(e.pointerId); const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(x, y); });
cv.addEventListener("pointermove", e => { if (!dibujando) return; const [x, y] = pos(e); ctx.lineTo(x, y); ctx.stroke(); hayFirma = true; });
cv.addEventListener("pointerup", () => { dibujando = false; });
$("#limpiar-firma").addEventListener("click", prepararFirma);

function abrirPod(p) {
  actual = p; gps = null; foto = ""; $("#perr").textContent = "";
  $("#fpod").reset(); $("#foto-prev").hidden = true;
  $("#pfolio").textContent = `${p.folio} · ${(p.dest || {}).nombre}`;
  $("#recibio").value = (p.dest || {}).nombre || "";
  const cod = p.cod && p.cod.activo;
  $("#w-cobro").hidden = !cod; $("#cobro-txt").textContent = cod ? `Cobré ${money(p.cod.monto)} en efectivo` : "";
  $("#ov").classList.add("on");
  requestAnimationFrame(prepararFirma);
  $("#gps").textContent = "Obteniendo ubicación GPS…";
  if (!("geolocation" in navigator)) { $("#gps").textContent = "Este dispositivo no tiene GPS disponible."; return; }
  navigator.geolocation.getCurrentPosition(
    g => { gps = { lat: g.coords.latitude, lng: g.coords.longitude, precision: g.coords.accuracy }; $("#gps").textContent = `Ubicación GPS registrada (±${Math.round(g.coords.accuracy)} m).`; },
    () => { $("#gps").textContent = "No se pudo obtener el GPS (activa la ubicación y permite el acceso). Puedes confirmar sin GPS."; },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
}
function cerrarPod() { $("#ov").classList.remove("on"); actual = null; }
$("#pcerrar").addEventListener("click", cerrarPod);
$("#ov").addEventListener("click", e => { if (e.target.id === "ov") cerrarPod(); });
$("#foto").addEventListener("change", async e => {
  const f = e.target.files[0]; if (!f) return;
  try { foto = await comprimirImagen(f); $("#foto-prev").src = foto; $("#foto-prev").hidden = false; }
  catch (err) { $("#perr").textContent = "No se pudo leer la foto. Intenta con otra."; }
});
$("#fpod").addEventListener("submit", async e => {
  e.preventDefault(); $("#perr").textContent = "";
  const p = actual; if (!p) return;
  const recibio = $("#recibio").value.trim();
  if (!recibio) return ($("#perr").textContent = "Escribe el nombre de quien recibe.");
  if (!foto) return ($("#perr").textContent = "Toma la foto de la entrega.");
  if (!hayFirma) return ($("#perr").textContent = "Pide la firma de quien recibe.");
  const cod = p.cod && p.cod.activo;
  if (cod && !$("#cobro").checked) return ($("#perr").textContent = "Confirma que cobraste el monto antes de entregar.");
  const c = clone(p), now = new Date().toISOString();
  c.estado = "Entregado"; c.actualizado = now;
  c.historial = [...(c.historial || []), { estado: "Entregado", at: now, nota: `Recibió: ${recibio}` + (gps ? "" : " (sin GPS)") }];
  if (cod) c.cod = { ...c.cod, cobrado: true };
  const firma = cv.toDataURL("image/png");
  const pod = { folio: p.folio, at: now, recibio, foto, firma, lat: gps ? gps.lat : null, lng: gps ? gps.lng : null, precision: gps ? gps.precision : null, repartidor: yo.email };
  const b = $("#pok"); b.disabled = true;
  try { await actualizarComoRepartidor(c, pod, foto); cerrarPod(); toast("Entrega confirmada"); }
  catch (err) { $("#perr").textContent = mensajeError(err); }
  b.disabled = false;
});

iniciarSesion();
