// Panel de administración de ONDEX.
import { $, $$, esc, money, money0, fdate, cls, clone, FLOW, ESTADOS, pintarMarco, camposPedido, leerForm, llenarForm, ajustarForm, etiqueta, cotizar, desgloseHTML,
  nuevoFolio, codigo, urlRastreo, linkWhatsApp, imprimirGuia, toast } from "./comun.js";
import { ADMINS, REPARTIDORES, ZONAS, PLANES, PROMO } from "./config.js";
import { configurado, modo, escuchar, guardarPedido, borrarPedido, leerPod, guardarNegocio, borrarNegocio, guardarQueja, actualizarComoRepartidor,
  entrar, salir, alCambiarSesion, esAdmin, mensajeError, borrarDemo } from "./datos.js";

pintarMarco("", { equipo: "Panel de administración" });
let pedidos = [], negocios = [], quejas = [], subs = [];
let abierto = null, mini = "", editId = null, costoTocado = false;
const filtro = { q: "", estado: "Todos", zona: "", rep: "", qn: "", qq: "Pendientes" };
const fin = p => ["Entregado", "Devuelto"].includes(p.estado);
const nombreRep = email => { const r = REPARTIDORES.find(x => x.correo.toLowerCase() === String(email || "").toLowerCase()); return r ? r.nombre : (email || ""); };
const mismoMes = iso => { const d = new Date(iso), n = new Date(); return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear(); };
const hoy = iso => new Date(iso).toDateString() === new Date().toDateString();
const costoDe = p => (p.costo !== "" && p.costo != null ? Number(p.costo) : Number(p.cotizacion) || 0);

// ---------------- Sesión ----------------
function vista(v) {
  $("#v-login").hidden = v !== "login"; $("#v-app").hidden = v !== "app"; $("#tabs-wrap").hidden = v !== "app";
}
if (!configurado) {
  $("#w-pass").hidden = true; $("#lmail").value = ADMINS[0] || "admin@ondex.mx";
  $("#login-sub").textContent = "Modo demostración: entra sin contraseña. Con Firebase conectado se pedirá correo y contraseña.";
}
$("#flogin").addEventListener("submit", async e => {
  e.preventDefault(); $("#lerr").textContent = "";
  try { await entrar($("#lmail").value.trim(), $("#lpass").value); }
  catch (err) { $("#lerr").textContent = "Correo o contraseña incorrectos."; }
});
$("#salir").addEventListener("click", () => salir());
const iniciarSesion = () => alCambiarSesion(u => {
  subs.forEach(s => s.then(f => f && f())); subs = [];
  if (!u) { vista("login"); return; }
  if (configurado && !esAdmin(u.email)) { vista("login"); $("#lerr").textContent = "Este correo no es administrador. Agrégalo en config.js y firestore.rules."; return; }
  vista("app"); ver();
  const err = e => toast(e && e.code === "permission-denied" ? "Sin permiso: revisa firestore.rules" : "Sin conexión con la base de datos");
  subs.push(escuchar("pedidos", a => { pedidos = a; render(); }, err));
  subs.push(escuchar("negocios", a => { negocios = a; render(); }, err));
  subs.push(escuchar("quejas", a => { quejas = a; render(); }, err));
});

// ---------------- Navegación ----------------
const VISTAS = ["pedidos", "nuevo", "negocios", "atencion", "reportes"];
function ver() {
  const v = VISTAS.includes(location.hash.slice(1)) ? location.hash.slice(1) : "pedidos";
  VISTAS.forEach(x => { $("#v-" + x).hidden = x !== v; });
  $$(".tab[data-go]").forEach(t => t.setAttribute("aria-selected", t.dataset.go === v));
}
window.addEventListener("hashchange", () => { if (abierto) cerrar(); ver(); });
document.addEventListener("click", e => {
  const g = e.target.closest("[data-go]"); if (g) { location.hash = g.dataset.go; ver(); return; }
  const c = e.target.closest("[data-est]"); if (c) { filtro.estado = c.dataset.est; render(); return; }
  const cq = e.target.closest("[data-qq]"); if (cq) { filtro.qq = cq.dataset.qq; render(); return; }
  const r = e.target.closest("tr[data-open]"); if (r) abrir(r.dataset.tipo, r.dataset.open);
});
document.addEventListener("keydown", e => {
  const r = e.target.closest && e.target.closest("tr[data-open]");
  if (r && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); abrir(r.dataset.tipo, r.dataset.open); }
  if (e.key === "Escape" && abierto) cerrar();
});
$("#q").addEventListener("input", e => { filtro.q = e.target.value; render(); });
$("#qn").addEventListener("input", e => { filtro.qn = e.target.value; render(); });
$("#fz").addEventListener("change", e => { filtro.zona = e.target.value; render(); });
$("#fr").addEventListener("change", e => { filtro.rep = e.target.value; render(); });
$("#fz").insertAdjacentHTML("beforeend", ZONAS.map(z => `<option>${esc(z)}</option>`).join(""));
const repOpts = REPARTIDORES.map(r => `<option value="${esc(r.correo.toLowerCase())}">${esc(r.nombre)} · ${esc(r.unidad)}</option>`).join("");
$("#fr").insertAdjacentHTML("beforeend", repOpts);
$("#f-rep").insertAdjacentHTML("beforeend", repOpts);

// ---------------- Render ----------------
function render() {
  renderPedidos(); renderNegocios(); renderQuejas(); renderReportes();
  if (abierto) renderDetalle();
}
function renderPedidos() {
  const n = e => pedidos.filter(p => p.estado === e).length;
  const cod = pedidos.filter(p => p.cod && p.cod.activo && !p.cod.cobrado && p.estado !== "Devuelto").reduce((s, p) => s + (Number(p.cod.monto) || 0), 0);
  const k = [["Pedidos activos", pedidos.filter(p => !fin(p)).length], ["Por recolectar", n("Registrado")], ["En ruta", n("En ruta")], ["Incidencias", n("Incidencia")],
    ["Entregados hoy", pedidos.filter(p => p.estado === "Entregado" && hoy(p.actualizado)).length], ["Cobro por recibir", money0(cod)]];
  $("#kpis").innerHTML = k.map((x, i) => `<div class="kpi${i === 0 ? " hl" : ""}"><b>${esc(x[1])}</b><span>${x[0]}</span></div>`).join("");
  $("#chips").innerHTML = ["Todos", ...ESTADOS].map(e => `<button class="chip" data-est="${e}" aria-pressed="${filtro.estado === e}">${e} · ${e === "Todos" ? pedidos.length : n(e)}</button>`).join("");
  const q = filtro.q.trim().toLowerCase();
  const v = pedidos.filter(p => (filtro.estado === "Todos" || p.estado === filtro.estado) && (!filtro.zona || (p.dest || {}).zona === filtro.zona)
    && (!filtro.rep || (filtro.rep === "-" ? !p.repartidor : p.repartidor === filtro.rep))
    && (!q || [p.folio, p.negocio, (p.dest || {}).nombre, (p.rem || {}).nombre, (p.dest || {}).dir, (p.dest || {}).col, (p.dest || {}).tel, (p.rem || {}).tel].join(" ").toLowerCase().includes(q)))
    .sort((a, b) => String(b.creado).localeCompare(String(a.creado)));
  const L = $("#lista");
  if (!pedidos.length) { L.innerHTML = `<div class="empty"><h3>Aún no hay pedidos</h3><p>Los que soliciten tus clientes en la página aparecerán aquí.</p>${configurado ? "" : `<button class="btn" data-go="reportes">Cargar datos de ejemplo</button>`} <button class="btn pri" data-go="nuevo">+ Crear un pedido</button></div>`; return; }
  if (!v.length) { L.innerHTML = `<div class="empty"><h3>Ningún pedido coincide</h3><p>Prueba con otra búsqueda o quita los filtros.</p></div>`; return; }
  L.innerHTML = `<table class="stack"><thead><tr><th>Folio</th><th>Destinatario</th><th>Zona</th><th>Repartidor</th><th>Estado</th><th class="n">Envío</th><th class="n">Cobro</th><th>Creado</th></tr></thead><tbody>${v.map(p => `
<tr class="click" data-open="${esc(p.folio)}" data-tipo="pedido" tabindex="0"><td data-l="Folio"><span class="folio">${esc(p.folio)}</span>${p.origen === "cliente" ? `<div class="small sub">En línea</div>` : ""}${p.negocio ? `<div class="small sub">${esc(p.negocio)}</div>` : ""}</td>
<td data-l="Destinatario"><b>${esc((p.dest || {}).nombre)}</b><div class="small sub">${esc((p.dest || {}).dir)}</div></td>
<td data-l="Zona">${esc((p.dest || {}).zona)}<div class="small sub">${esc(p.ciclo)} · ${esc(p.unidad)}</div></td>
<td data-l="Repartidor">${p.repartidor ? esc(nombreRep(p.repartidor)) : `<span class="sub">Sin asignar</span>`}</td>
<td data-l="Estado"><span class="pill ${cls(p.estado)}">${esc(p.estado)}</span></td>
<td data-l="Envío" class="n">${p.costo !== "" && p.costo != null ? money(p.costo) : `<span class="sub">≈ ${money(p.cotizacion)}</span>`}</td>
<td data-l="Cobro" class="n">${p.cod && p.cod.activo ? money(p.cod.monto) + (p.cod.cobrado ? `<div class="small" style="color:var(--ok)">Cobrado</div>` : "") : "—"}</td>
<td data-l="Creado" class="small sub">${esc(fdate(p.creado))}</td></tr>`).join("")}</tbody></table>`;
}
function enviosMes(id) { return pedidos.filter(p => p.negocio === id && mismoMes(p.creado)).length; }
function renderNegocios() {
  const activos = negocios.filter(n => n.estado === "Activo").length;
  $("#neg-sub").textContent = `${negocios.length} registrados · ${activos} activos · promoción de lanzamiento: ${Math.max(0, PROMO.negocios - negocios.filter(n => n.promoOtorgada).length)} lugares disponibles`;
  const q = filtro.qn.trim().toLowerCase();
  const v = negocios.filter(n => !q || [n.id, n.nombre, n.contacto, n.tel, n.codigoRef].join(" ").toLowerCase().includes(q)).sort((a, b) => String(b.creado).localeCompare(String(a.creado)));
  const L = $("#lista-neg");
  if (!negocios.length) { L.innerHTML = `<div class="empty"><h3>Aún no hay negocios</h3><p>Los registros de la página “Negocios” aparecerán aquí.</p></div>`; return; }
  L.innerHTML = `<table class="stack"><thead><tr><th>Código</th><th>Negocio</th><th>Plan</th><th>Estado</th><th class="n">Envíos del mes</th><th class="n">Gratis</th><th class="n">Referidos</th></tr></thead><tbody>${v.map(n => {
    const pl = PLANES.find(p => p.id === n.plan);
    return `<tr class="click" data-open="${esc(n.id)}" data-tipo="negocio" tabindex="0"><td data-l="Código"><span class="folio">${esc(n.id)}</span></td>
<td data-l="Negocio"><b>${esc(n.nombre)}</b><div class="small sub">${esc(n.giro)} · ${esc(n.zona)}</div></td>
<td data-l="Plan">${esc(pl ? pl.nombre : n.plan)}${n.canaco ? `<div class="small sub">Socio CANACO</div>` : ""}</td>
<td data-l="Estado"><span class="pill ${cls(n.estado)}">${esc(n.estado)}</span></td>
<td data-l="Envíos del mes" class="n">${enviosMes(n.id)} / ${pl ? pl.envios : "—"}</td>
<td data-l="Gratis" class="n">${Number(n.enviosGratis) || 0}</td>
<td data-l="Referidos" class="n">${negocios.filter(x => x.referidoPor && x.referidoPor === n.codigoRef).length}</td></tr>`;
  }).join("")}</tbody></table>`;
}
const vencida = q => q.estado !== "Resuelta" && Date.now() - new Date(q.creado) > 24 * 3600e3;
function renderQuejas() {
  const pend = quejas.filter(q => q.estado !== "Resuelta");
  $("#chips-q").innerHTML = [["Pendientes", pend.length], ["Vencidas", quejas.filter(vencida).length], ["Resueltas", quejas.length - pend.length], ["Todas", quejas.length]]
    .map(([k, c]) => `<button class="chip" data-qq="${k}" aria-pressed="${filtro.qq === k}">${k} · ${c}</button>`).join("");
  const v = quejas.filter(q => filtro.qq === "Todas" || (filtro.qq === "Pendientes" && q.estado !== "Resuelta") || (filtro.qq === "Resueltas" && q.estado === "Resuelta") || (filtro.qq === "Vencidas" && vencida(q)))
    .sort((a, b) => String(b.creado).localeCompare(String(a.creado)));
  const L = $("#lista-q");
  if (!v.length) { L.innerHTML = `<div class="empty"><h3>Sin reportes en esta vista</h3><p>Los reportes de la página “Atención” aparecerán aquí.</p></div>`; return; }
  L.innerHTML = `<table class="stack"><thead><tr><th>Folio</th><th>Tipo</th><th>Cliente</th><th>Estado</th><th>Levantado</th></tr></thead><tbody>${v.map(q => `
<tr class="click" data-open="${esc(q.id)}" data-tipo="queja" tabindex="0"><td data-l="Folio"><span class="folio">${esc(q.id)}</span>${q.folioEnvio ? `<div class="small sub">${esc(q.folioEnvio)}</div>` : ""}</td>
<td data-l="Tipo">${esc(q.tipo)}</td><td data-l="Cliente">${esc(q.nombre)}<div class="small sub">${esc(q.tel)}</div></td>
<td data-l="Estado"><span class="pill ${cls(q.estado)}">${esc(q.estado)}</span>${vencida(q) ? ` <span class="pill s-Vencida">Más de 24 h</span>` : ""}</td>
<td data-l="Levantado" class="small sub">${esc(fdate(q.creado))}</td></tr>`).join("")}</tbody></table>`;
}
function renderReportes() {
  const ent = pedidos.filter(p => p.estado === "Entregado");
  const mismoDia = ent.filter(p => new Date(p.actualizado).toDateString() === new Date(p.creado).toDateString()).length;
  const ingresos = pedidos.filter(p => p.estado !== "Devuelto" && mismoMes(p.creado)).reduce((s, p) => s + costoDe(p), 0);
  const cobrado = pedidos.filter(p => p.cod && p.cod.cobrado).reduce((s, p) => s + (Number(p.cod.monto) || 0), 0);
  const k = [["Pedidos totales", pedidos.length], ["Entregados", ent.length], ["Entregados el mismo día", ent.length ? Math.round(mismoDia / ent.length * 100) + " %" : "—"],
    ["Ingresos del mes", money0(ingresos)], ["Cobro contra entrega cobrado", money0(cobrado)], ["Reportes pendientes", quejas.filter(q => q.estado !== "Resuelta").length]];
  $("#kpis-r").innerHTML = k.map((x, i) => `<div class="kpi${i === 3 ? " hl" : ""}"><b>${esc(x[1])}</b><span>${x[0]}</span></div>`).join("");
  const barras = (pares) => { const mx = Math.max(1, ...pares.map(p => p[1])); return pares.map(([l, c]) => `<div class="hbar"><span>${esc(l)}</span><span><i style="width:${c / mx * 100}%"></i></span><span>${c}</span></div>`).join("") || `<p class="sub">Sin datos todavía.</p>`; };
  $("#r-zonas").innerHTML = barras(ZONAS.map(z => [z, pedidos.filter(p => (p.dest || {}).zona === z).length]));
  $("#r-reps").innerHTML = barras(REPARTIDORES.map(r => [r.nombre, ent.filter(p => p.repartidor === r.correo.toLowerCase()).length]));
  $("#demo-cargar").hidden = $("#demo-borrar").hidden = configurado;
}

// ---------------- Detalle ----------------
function abrir(tipo, id) { abierto = { tipo, id }; mini = ""; renderDetalle(); $("#ov").classList.add("on"); setTimeout(() => { const c = $("#panel .close"); if (c) c.focus(); }, 0); }
function cerrar() { abierto = null; $("#ov").classList.remove("on"); }
function renderDetalle() {
  if (!abierto) return;
  if (abierto.tipo === "pedido") return detallePedido();
  if (abierto.tipo === "negocio") return detalleNegocio();
  return detalleQueja();
}
function detallePedido() {
  const p = pedidos.find(x => x.folio === abierto.id); if (!p) { cerrar(); return; }
  const i = FLOW.indexOf(p.estado), sig = i >= 0 && i < FLOW.length - 1 ? FLOW[i + 1] : null;
  const neg = p.negocio ? negocios.find(n => n.id === p.negocio) : null;
  const url = urlRastreo(p.folio);
  let a = "";
  if (sig) a += `<button class="btn pri" data-act="${sig === "Entregado" ? "m-ent" : "avanzar"}">Marcar como ${sig}</button>`;
  if (p.estado === "Incidencia") a += `<button class="btn pri" data-act="reprog">Reprogramar entrega</button><button class="btn" data-act="devolver">Devolver al remitente</button>`;
  if (!fin(p) && p.estado !== "Incidencia") a += `<button class="btn" data-act="m-inc">Reportar incidencia</button>`;
  let m = "";
  if (mini === "ent") m = `<div class="mini"><label>¿Quién recibió? (opcional)<input type="text" id="mtxt"></label><p class="hint">Lo ideal es que el repartidor confirme desde su app con foto, firma y GPS.</p><div class="acts"><button class="btn pri" data-act="entregar">Confirmar entrega</button><button class="btn" data-act="m-x">Cancelar</button></div></div>`;
  if (mini === "inc") m = `<div class="mini"><label>Motivo<select id="mtxt"><option>Destinatario ausente</option><option>Dirección incorrecta o incompleta</option><option>Rechazó el paquete</option><option>Paquete dañado</option><option>Otro</option></select></label><div class="acts"><button class="btn pri" data-act="incidencia">Registrar incidencia</button><button class="btn" data-act="m-x">Cancelar</button></div></div>`;
  if (mini === "del") m = `<div class="mini"><p style="margin:0"><b>¿Eliminar el pedido ${esc(p.folio)}?</b> No se puede deshacer.</p><div class="acts"><button class="btn danger" data-act="borrar">Sí, eliminar</button><button class="btn" data-act="m-x">Cancelar</button></div></div>`;
  $("#panel").className = "panel";
  $("#panel").innerHTML = `<div>${etiqueta(p)}<div class="acts mt"><button class="btn sm" data-act="print">Imprimir guía</button><button class="btn sm" data-act="copiar">Copiar enlace</button></div><div id="pod"></div></div>
<div><button class="close" data-act="cerrar" aria-label="Cerrar">×</button>
<p class="sub" style="margin:0">Pedido${p.origen === "cliente" ? " · solicitado en línea" : ""}</p><h2 id="dtitle">${esc(p.folio)}</h2>
<p style="margin:10px 0 0"><span class="pill ${cls(p.estado)}">${esc(p.estado)}</span></p>
<div class="acts" style="margin-top:16px">${a}</div>${m}
<div class="box" style="margin-top:18px;padding:16px">
<label>Repartidor asignado<select id="d-rep"><option value="">Sin asignar</option>${repOpts}</select></label>
<p class="sub" style="margin:12px 0 0">Envío: <b>${p.costo !== "" && p.costo != null ? money(p.costo) : "por confirmar (≈ " + money(p.cotizacion) + ")"}</b> · paga ${esc(p.paga)}${p.promo ? ` · ${esc(p.promo)}` : ""}</p>
${p.cod && p.cod.activo ? `<p class="sub" style="margin:6px 0 0">Cobro contra entrega: <b>${money(p.cod.monto)}</b> · ${p.cod.cobrado ? "cobrado por el repartidor" : "pendiente"}${p.cod.depositado ? " · depositado al cliente" : ""}</p>` : ""}
${neg ? `<p class="sub" style="margin:6px 0 0">Negocio: <b>${esc(neg.nombre)}</b> (${esc(neg.estado)}) · ${Number(neg.enviosGratis) || 0} envíos gratis disponibles</p>` : p.negocio ? `<p class="sub" style="margin:6px 0 0">Código de negocio ${esc(p.negocio)} no encontrado.</p>` : ""}
<div class="acts mt">${neg && Number(neg.enviosGratis) > 0 && Number(p.costo) !== 0 ? `<button class="btn sm" data-act="gratis">Aplicar envío gratis</button>` : ""}${neg && neg.estado === "Activo" && Number(p.costo) !== 0 ? `<button class="btn sm" data-act="plan">Incluido en plan</button>` : ""}${p.cod && p.cod.cobrado && !p.cod.depositado ? `<button class="btn sm" data-act="deposito">Marcar depositado</button>` : ""}</div>
</div>
${p.notas ? `<p class="sub">Notas: ${esc(p.notas)}</p>` : ""}
<div class="acts mt"><a class="btn wa sm" target="_blank" rel="noopener" href="${esc(linkWhatsApp((p.dest || {}).tel, `Hola ${(p.dest || {}).nombre}, ONDEX te informa: tu envío ${p.folio} está "${p.estado}". Síguelo aquí: ${url}`))}">WhatsApp al destinatario</a>
<a class="btn wa sm" target="_blank" rel="noopener" href="${esc(linkWhatsApp((p.rem || {}).tel, `Hola ${(p.rem || {}).nombre}, ONDEX te informa: tu envío ${p.folio} está "${p.estado}". Síguelo aquí: ${url}`))}">WhatsApp al remitente</a></div>
<div class="acts mt"><button class="btn sm" data-act="editar">Editar</button><button class="btn danger sm" data-act="m-del">Eliminar</button></div>
<h3 style="margin:22px 0 0;font-size:18px">Historial</h3>
<ol class="tl">${[...(p.historial || [])].reverse().map(h => `<li><b>${esc(h.estado)}</b><span class="sub small">${esc(fdate(h.at))}${h.nota ? " · " + esc(h.nota) : ""}</span></li>`).join("")}</ol></div>`;
  $("#d-rep").value = p.repartidor || "";
  if (p.estado === "Entregado") cargarPod(p.folio);
}
async function cargarPod(folio) {
  try {
    const d = await leerPod(folio); const el = $("#pod"); if (!d || !el || !abierto || abierto.id !== folio) return;
    const img = s => (typeof s === "string" && s.startsWith("data:image/") ? s : "");
    el.innerHTML = `<div class="box" style="margin-top:16px"><h3 style="font-size:18px">Prueba de entrega</h3>
<p class="sub">${esc(fdate(d.at))}${d.recibio ? " · recibió " + esc(d.recibio) : ""}${d.repartidor ? " · " + esc(nombreRep(d.repartidor)) : ""}</p>
${d.foto ? `<img class="pod-img" alt="Foto de la entrega" src="${img(d.foto)}">` : ""}
${d.firma ? `<p class="sub mt">Firma</p><img class="pod-img" style="background:#fff" alt="Firma de quien recibió" src="${img(d.firma)}">` : ""}
${d.lat ? `<p class="mt"><a target="_blank" rel="noopener" href="https://www.google.com/maps?q=${Number(d.lat)},${Number(d.lng)}">Ver ubicación GPS (±${Math.round(Number(d.precision) || 0)} m)</a></p>` : `<p class="sub">Sin ubicación GPS.</p>`}</div>`;
  } catch (e) {}
}
async function guardar(p, msg) { try { await guardarPedido(p); mini = ""; if (msg) toast(msg); } catch (e) { toast(mensajeError(e)); } }
async function cambiar(p, estado, nota) {
  const c = clone(p), now = new Date().toISOString();
  c.estado = estado; c.actualizado = now; c.historial = [...(c.historial || []), { estado, at: now, nota: nota || "" }];
  await guardar(c, `${c.folio}: ${estado}`);
}

// ---------------- Negocio ----------------
function detalleNegocio() {
  const n = negocios.find(x => x.id === abierto.id); if (!n) { cerrar(); return; }
  const pl = PLANES.find(p => p.id === n.plan);
  const refs = negocios.filter(x => x.referidoPor && x.referidoPor === n.codigoRef);
  const quedan = PROMO.negocios - negocios.filter(x => x.promoOtorgada).length;
  $("#panel").className = "panel one";
  $("#panel").innerHTML = `<div><button class="close" data-act="cerrar" aria-label="Cerrar">×</button>
<p class="sub" style="margin:0">${esc(n.id)} · referido ${esc(n.codigoRef)}</p><h2 id="dtitle">${esc(n.nombre)}</h2>
<p style="margin:10px 0"><span class="pill ${cls(n.estado)}">${esc(n.estado)}</span> <span class="sub">${esc(n.giro)} · ${esc(n.zona)}${n.canaco ? " · socio CANACO" : ""}</span></p>
<div class="box" style="padding:16px">
<p class="sub" style="margin:0">Plan <b>${esc(pl ? pl.nombre : n.plan)}</b>${pl ? ` · ${money0(pl.precio)}/mes · ${enviosMes(n.id)} de ${pl.envios} envíos este mes` : ""}</p>
<p class="sub" style="margin:6px 0 0">Envíos gratis disponibles: <b>${Number(n.enviosGratis) || 0}</b> · referidos: <b>${refs.length}</b>${n.referidoPor ? ` · lo recomendó ${esc(n.referidoPor)}` : ""}</p>
<p class="sub" style="margin:6px 0 0">Contacto: ${esc(n.contacto)} · ${esc(n.tel)}${n.correo ? " · " + esc(n.correo) : ""}</p>
<p class="sub" style="margin:6px 0 0">Recolección: ${esc(n.dir)}${n.volumen ? ` · ≈ ${esc(n.volumen)} envíos al mes` : ""}</p>
</div>
<div class="acts mt">${n.estado !== "Activo" ? `<button class="btn pri" data-act="n-activar">Activar${!n.promoOtorgada && quedan > 0 ? ` (+${PROMO.enviosGratis} envíos gratis)` : ""}</button>` : `<button class="btn" data-act="n-suspender">Suspender</button>`}
<button class="btn" data-act="n-gratis">+1 envío gratis</button>
<a class="btn wa" target="_blank" rel="noopener" href="${esc(linkWhatsApp(n.tel, `Hola ${n.contacto}, te saluda ONDEX. Tu código de negocio es ${n.id}.`))}">WhatsApp</a></div>
<label class="mt">Notas internas<textarea id="n-notas">${esc(n.notas || "")}</textarea></label>
<div class="acts mt"><button class="btn sm" data-act="n-notas">Guardar notas</button>${mini === "ndel" ? `<button class="btn danger sm" data-act="n-borrar">Sí, eliminar negocio</button><button class="btn sm" data-act="m-x">Cancelar</button>` : `<button class="btn danger sm" data-act="n-del">Eliminar</button>`}</div></div>`;
}
async function guardarN(n, msg) { try { n.actualizado = new Date().toISOString(); await guardarNegocio(n); mini = ""; toast(msg); } catch (e) { toast(mensajeError(e)); } }

// ---------------- Queja ----------------
function detalleQueja() {
  const q = quejas.find(x => x.id === abierto.id); if (!q) { cerrar(); return; }
  $("#panel").className = "panel one";
  $("#panel").innerHTML = `<div><button class="close" data-act="cerrar" aria-label="Cerrar">×</button>
<p class="sub" style="margin:0">${esc(q.tipo)} · ${esc(fdate(q.creado))}</p><h2 id="dtitle">${esc(q.id)}</h2>
<p style="margin:10px 0"><span class="pill ${cls(q.estado)}">${esc(q.estado)}</span>${vencida(q) ? ` <span class="pill s-Vencida">Más de 24 h</span>` : ""}</p>
<div class="box" style="padding:16px"><p style="margin:0">${esc(q.mensaje)}</p><p class="sub" style="margin:10px 0 0">${esc(q.nombre)} · ${esc(q.tel)}${q.folioEnvio ? ` · envío ${esc(q.folioEnvio)}` : ""}</p></div>
<div class="acts mt">${q.folioEnvio && pedidos.some(p => p.folio === q.folioEnvio) ? `<button class="btn sm" data-act="q-pedido">Ver pedido</button>` : ""}<a class="btn wa sm" target="_blank" rel="noopener" href="${esc(linkWhatsApp(q.tel, `Hola ${q.nombre}, te contactamos de ONDEX sobre tu reporte ${q.id}.`))}">WhatsApp</a></div>
<label class="mt">Estado<select id="q-estado">${["Abierta", "En revisión", "Resuelta"].map(e => `<option${e === q.estado ? " selected" : ""}>${e}</option>`).join("")}</select></label>
<label class="mt">Respuesta para el cliente (la ve al consultar su folio)<textarea id="q-resp">${esc(q.respuesta || "")}</textarea></label>
<div class="acts mt"><button class="btn pri" data-act="q-guardar">Guardar</button></div></div>`;
}

// ---------------- Acciones del detalle ----------------
$("#ov").addEventListener("change", async e => {
  if (e.target.id === "d-rep") {
    const p = pedidos.find(x => x.folio === abierto.id); if (!p) return;
    const c = clone(p); c.repartidor = e.target.value; c.actualizado = new Date().toISOString();
    await guardar(c, c.repartidor ? `Asignado a ${nombreRep(c.repartidor)}` : "Sin repartidor");
  }
});
$("#ov").addEventListener("click", async e => {
  if (e.target.id === "ov") { cerrar(); return; }
  const b = e.target.closest("[data-act]"); if (!b) return;
  const act = b.dataset.act, txt = () => { const t = $("#mtxt"); return t ? t.value.trim() : ""; };
  if (act === "cerrar") return cerrar();
  if (act === "m-x") { mini = ""; return renderDetalle(); }
  if (abierto.tipo === "pedido") {
    const p = pedidos.find(x => x.folio === abierto.id); if (!p) return;
    if (act === "avanzar") return cambiar(p, FLOW[FLOW.indexOf(p.estado) + 1]);
    if (act === "m-ent" || act === "m-inc" || act === "m-del") { mini = act.slice(2); return renderDetalle(); }
    if (act === "entregar") { const t = txt(); return cambiar(p, "Entregado", t ? "Recibió: " + t : "Entrega registrada en panel"); }
    if (act === "incidencia") return cambiar(p, "Incidencia", txt());
    if (act === "reprog") return cambiar(p, "En ruta", "Entrega reprogramada");
    if (act === "devolver") return cambiar(p, "Devuelto", "Devuelto al remitente");
    if (act === "borrar") { try { await borrarPedido(p.folio); cerrar(); toast("Pedido eliminado"); } catch (err) { toast(mensajeError(err)); } return; }
    if (act === "editar") { cerrar(); return editar(p); }
    if (act === "print") return imprimirGuia(p);
    if (act === "copiar") { try { await navigator.clipboard.writeText(urlRastreo(p.folio)); toast("Enlace copiado"); } catch (err) { toast(urlRastreo(p.folio)); } return; }
    if (act === "deposito") { const c = clone(p); c.cod.depositado = true; c.actualizado = new Date().toISOString(); return guardar(c, "Cobro marcado como depositado"); }
    if (act === "plan") { const c = clone(p); c.costo = 0; c.promo = "Incluido en plan"; return guardar(c, "Envío incluido en el plan"); }
    if (act === "gratis") {
      const n = negocios.find(x => x.id === p.negocio); if (!n || !(Number(n.enviosGratis) > 0)) return;
      const c = clone(p); c.costo = 0; c.promo = "Envío gratis (promoción)";
      const nn = clone(n); nn.enviosGratis = Number(nn.enviosGratis) - 1;
      await guardar(c); await guardarN(nn, "Envío gratis aplicado"); return;
    }
  }
  if (abierto.tipo === "negocio") {
    const n = negocios.find(x => x.id === abierto.id); if (!n) return;
    const c = clone(n);
    if (act === "n-activar") {
      c.estado = "Activo";
      if (!c.promoOtorgada && PROMO.negocios - negocios.filter(x => x.promoOtorgada).length > 0) { c.promoOtorgada = true; c.enviosGratis = (Number(c.enviosGratis) || 0) + PROMO.enviosGratis; }
      return guardarN(c, "Negocio activado");
    }
    if (act === "n-suspender") { c.estado = "Suspendido"; return guardarN(c, "Negocio suspendido"); }
    if (act === "n-gratis") { c.enviosGratis = (Number(c.enviosGratis) || 0) + 1; return guardarN(c, "Se agregó un envío gratis"); }
    if (act === "n-notas") { c.notas = $("#n-notas").value.trim(); return guardarN(c, "Notas guardadas"); }
    if (act === "n-del") { mini = "ndel"; return renderDetalle(); }
    if (act === "n-borrar") { try { await borrarNegocio(n.id); cerrar(); toast("Negocio eliminado"); } catch (err) { toast(mensajeError(err)); } return; }
  }
  if (abierto.tipo === "queja") {
    const q = quejas.find(x => x.id === abierto.id); if (!q) return;
    if (act === "q-pedido") return abrir("pedido", q.folioEnvio);
    if (act === "q-guardar") {
      const c = clone(q); c.estado = $("#q-estado").value; c.respuesta = $("#q-resp").value.trim(); c.actualizado = new Date().toISOString();
      try { await guardarQueja(c); toast("Reporte actualizado"); } catch (err) { toast(mensajeError(err)); }
    }
  }
});

// ---------------- Formulario de pedido ----------------
$("#campos").innerHTML = camposPedido({ admin: true });
const F = $("#f");
function previa() {
  const p = ajustarForm(F), c = cotizar(p);
  if (!costoTocado) F.elements.costo.value = c.total;
  $("#cot").innerHTML = desgloseHTML(c, "Tarifa");
  const base = editId ? pedidos.find(x => x.folio === editId) : null;
  $("#prev").innerHTML = etiqueta({ ...p, folio: base ? base.folio : "" });
}
function limpiar() { F.reset(); editId = null; costoTocado = false; $("#ftitle").textContent = "Nuevo pedido"; $("#fsave").textContent = "Guardar pedido"; $("#fcancel").hidden = true; previa(); }
function editar(p) {
  editId = p.folio; costoTocado = p.costo !== "" && p.costo != null; llenarForm(F, p); F.elements.repartidor.value = p.repartidor || "";
  previa(); $("#ftitle").textContent = "Editar " + p.folio; $("#fsave").textContent = "Guardar cambios"; $("#fcancel").hidden = false; location.hash = "nuevo"; ver();
}
F.addEventListener("input", e => { if (e.target.name === "costo") costoTocado = e.target.value !== ""; previa(); });
F.addEventListener("change", previa);
$("#fclear").addEventListener("click", limpiar);
$("#fcancel").addEventListener("click", () => { limpiar(); location.hash = "pedidos"; ver(); });
F.addEventListener("submit", async e => {
  e.preventDefault(); $("#ferr").textContent = "";
  if (!F.reportValidity()) return;
  const now = new Date().toISOString(), datos = leerForm(F);
  const extra = { costo: Number(F.elements.costo.value), cotizacion: cotizar(datos).total, repartidor: F.elements.repartidor.value };
  let p;
  if (editId) {
    const b = pedidos.find(x => x.folio === editId); if (!b) { toast("Ese pedido ya no existe"); limpiar(); return; }
    datos.cod.cobrado = !!(b.cod && b.cod.cobrado); if (b.cod && b.cod.depositado) datos.cod.depositado = true;
    p = { ...clone(b), ...datos, ...extra, actualizado: now };
  } else {
    let folio; do { folio = nuevoFolio(); } while (pedidos.some(x => x.folio === folio));
    p = { ...datos, ...extra, folio, origen: "admin", creado: now, actualizado: now, estado: "Registrado",
      historial: [{ estado: "Registrado", at: now, nota: datos.modalidad === "hub" ? "Recibido en micro-hub " + datos.origenHub : "Recolección solicitada" }] };
  }
  const btn = $("#fsave"); btn.disabled = true;
  try { await guardarPedido(p); toast(editId ? "Cambios guardados" : `Pedido ${p.folio} creado`); limpiar(); location.hash = "pedidos"; ver(); abrir("pedido", p.folio); }
  catch (err) { $("#ferr").textContent = mensajeError(err); }
  btn.disabled = false;
});
previa();

// ---------------- CSV y datos de ejemplo ----------------
$("#csv").addEventListener("click", () => {
  const cols = ["folio", "estado", "creado", "actualizado", "remitente", "tel_remitente", "destinatario", "tel_destinatario", "direccion", "colonia", "zona", "ciclo", "unidad", "tipo", "peso_kg", "costo", "cotizacion", "cobro_contra_entrega", "cobrado", "repartidor", "negocio"];
  const q = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = pedidos.map(p => [p.folio, p.estado, p.creado, p.actualizado, (p.rem || {}).nombre, (p.rem || {}).tel, (p.dest || {}).nombre, (p.dest || {}).tel, (p.dest || {}).dir, (p.dest || {}).col, (p.dest || {}).zona,
    p.ciclo, p.unidad, (p.paq || {}).tipo, (p.paq || {}).peso, p.costo, p.cotizacion, p.cod && p.cod.activo ? p.cod.monto : "", p.cod && p.cod.cobrado ? "sí" : "", nombreRep(p.repartidor), p.negocio].map(q).join(","));
  const blob = new Blob(["﻿" + [cols.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `ondex-pedidos-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
$("#demo-borrar").addEventListener("click", () => { borrarDemo(); toast("Datos de demo borrados"); });
$("#demo-cargar").addEventListener("click", cargarEjemplos);

function fotoEjemplo() {
  const c = document.createElement("canvas"); c.width = 480; c.height = 360; const g = c.getContext("2d");
  g.fillStyle = "#d9cbb5"; g.fillRect(0, 0, 480, 360); g.fillStyle = "#8a6a45"; g.fillRect(0, 250, 480, 110);
  g.fillStyle = "#c79a5b"; g.fillRect(150, 150, 180, 130); g.fillStyle = "#a87b42"; g.fillRect(150, 150, 180, 20);
  g.fillStyle = "#FFFEFB"; g.fillRect(200, 190, 80, 50); g.fillStyle = "#141414"; g.font = "bold 16px sans-serif"; g.fillText("ONDEX", 212, 220);
  return c.toDataURL("image/jpeg", 0.6);
}
function firmaEjemplo() {
  const c = document.createElement("canvas"); c.width = 400; c.height = 140; const g = c.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, 400, 140); g.strokeStyle = "#141414"; g.lineWidth = 3; g.beginPath(); g.moveTo(30, 90);
  for (let x = 30; x < 360; x += 10) g.lineTo(x, 70 + Math.sin(x / 14) * 25 + (x % 30 === 0 ? -10 : 0)); g.stroke();
  return c.toDataURL("image/png");
}
async function cargarEjemplos() {
  const h = (dias, horas) => new Date(Date.now() - dias * 864e5 - horas * 36e5).toISOString();
  const R = REPARTIDORES.map(r => r.correo.toLowerCase());
  const base = (folio, dest, zona, tipo, peso, estado, horasAtras, rep, extra = {}) => {
    const creado = h(0, horasAtras), hist = [{ estado: "Registrado", at: creado, nota: "Recolección solicitada" }];
    FLOW.slice(1, Math.max(1, FLOW.indexOf(estado) + 1)).forEach((e, i) => hist.push({ estado: e, at: h(0, horasAtras - (i + 1) * 0.7), nota: "" }));
    if (estado === "Incidencia") hist.push({ estado: "Incidencia", at: h(0, horasAtras - 1.5), nota: "Destinatario ausente" });
    const p = { folio, origen: "cliente", estado, creado, actualizado: hist[hist.length - 1].at, historial: hist,
      rem: { nombre: "Refaccionaria El Pistón", tel: "6691123344", dir: "Av. Gutiérrez Nájera 812, Centro" }, modalidad: "rec", origenHub: "",
      dest: { nombre: dest, tel: "6692201188", dir: "Calle Río Baluarte 45", col: zona, zona, ref: "" },
      paq: { tipo, peso: String(peso), valor: "", l: "", a: "", h: "", contenido: "" }, ciclo: "Ciclo 1 · mañana", unidad: tipo === "grande" ? "Van" : "Moto",
      paga: "Remitente", negocio: "", canaco: false, cod: { activo: false, monto: "", cobrado: false }, notas: "", repartidor: rep, ...extra };
    p.cotizacion = cotizar(p).total; if (p.costo === undefined) p.costo = p.cotizacion; return p;
  };
  const n1 = { id: "NEG-DEMO1", codigoRef: "REF-DEMO1", nombre: "Tienda en línea Brisa Mar", giro: "Tienda en línea", dir: "Calle Ángel Flores 310", zona: "Centro", volumen: "60", contacto: "Andrea Lizárraga", tel: "6694459012", correo: "", plan: "negocio", canaco: true, referidoPor: "", estado: "Activo", enviosGratis: 4, promoOtorgada: true, notas: "", creado: h(5, 0), actualizado: h(5, 0) };
  const n2 = { id: "NEG-DEMO2", codigoRef: "REF-DEMO2", nombre: "Notaría Pública 12", giro: "Notaría o despacho", dir: "Av. Camarón Sábalo 2204", zona: "Zona Dorada", volumen: "25", contacto: "Lic. Mariana Tirado", tel: "6699854410", correo: "", plan: "basico", canaco: false, referidoPor: "REF-DEMO1", estado: "Solicitud", enviosGratis: 0, notas: "", creado: h(1, 3), actualizado: h(1, 3) };
  const ps = [
    base("ONX-261201-DEMO1", "Taller Hermanos Osuna", "Juárez", "mediano", 6.5, "En ruta", 3, R[0], { cod: { activo: true, monto: "1800", cobrado: false } }),
    base("ONX-261201-DEMO2", "Hotel Playa Azul", "Zona Dorada", "sobre", 0.3, "Registrado", 1, ""),
    base("ONX-261201-DEMO3", "Carlos Ibarra", "Marina", "chico", 2, "Recolectado", 2, R[1], { negocio: "NEG-DEMO1", origen: "cliente", costo: "" }),
    base("ONX-261201-DEMO4", "Abarrotes Doña Rosy", "Prados del Sol", "grande", 18, "Incidencia", 5, R[2]),
    base("ONX-261201-DEMO5", "Andrea Lizárraga", "Real del Valle", "chico", 1.2, "Entregado", 6, R[0], { cod: { activo: true, monto: "650", cobrado: true } }),
    base("ONX-261201-DEMO6", "Despacho Sánchez", "Centro", "sobre", 0.2, "Entregado", 4, R[1])
  ];
  try {
    await guardarNegocio(n1); await guardarNegocio(n2);
    for (const p of ps) await guardarPedido(p);
    for (const p of ps.filter(x => x.estado === "Entregado")) {
      const foto = fotoEjemplo();
      await actualizarComoRepartidor(p, { folio: p.folio, at: p.actualizado, recibio: p.dest.nombre, foto, firma: firmaEjemplo(), lat: 23.2329, lng: -106.4062, precision: 12, repartidor: p.repartidor }, foto);
    }
    await guardarQueja({ id: "QJ-DEMO1", tipo: "Retraso en la entrega", folioEnvio: "ONX-261201-DEMO4", nombre: "Rosa Pérez", tel: "6693307788", mensaje: "Me avisaron que no había nadie, pero sí estaba en casa.", estado: "Abierta", respuesta: "", creado: h(1, 6), actualizado: h(1, 6) });
    toast("Datos de ejemplo cargados");
  } catch (err) { toast(mensajeError(err)); }
}

// La sesión se revisa al final, cuando todo el módulo ya está listo
iniciarSesion();
