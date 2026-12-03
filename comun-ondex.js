// Funciones compartidas por todas las páginas de ONDEX.
import { CONTACTO, ZONAS, TARIFAS } from "./config.js";
import { modo } from "./datos.js";

export const $ = s => document.querySelector(s);
export const $$ = s => [...document.querySelectorAll(s)];
export const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const money = n => "$" + (Number(n) || 0).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money0 = n => "$" + Math.round(Number(n) || 0).toLocaleString("es-MX");
export const fdate = iso => { const d = new Date(iso); return isNaN(d) ? "" : d.toLocaleString("es-MX", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }); };
export const clone = o => JSON.parse(JSON.stringify(o));
export const cls = e => "s-" + String(e).replace(/\s/g, "-");
export const FLOW = ["Registrado", "Recolectado", "En ruta", "Entregado"];
export const ESTADOS = [...FLOW, "Incidencia", "Devuelto"];
export const unidadDe = (tipo, peso) => (tipo === "grande" || Number(peso) > 10 ? "Van" : "Moto");

// Identificadores: ONX-AAMMDD-XXXXX, NEG-XXXXX, QJ-XXXXX…
const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function codigo(n = 5) { const r = new Uint32Array(n); crypto.getRandomValues(r); return [...r].map(x => ABC[x % ABC.length]).join(""); }
export function nuevoFolio() {
  const d = new Date(), p = n => String(n).padStart(2, "0");
  return `ONX-${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}-${codigo()}`;
}
export const RE_FOLIO = /^ONX-\d{6}-[A-Z0-9]{5}$/;

export function urlRastreo(folio) { return new URL("rastrear.html?f=" + encodeURIComponent(folio), location.href).href; }
export function linkWhatsApp(tel, texto) {
  let n = String(tel || "").replace(/\D/g, "");
  if (n.length === 10) n = "52" + n;
  return "https://wa.me/" + n + "?text=" + encodeURIComponent(texto);
}

export function toast(t) {
  let el = $("#toast");
  if (!el) { el = document.createElement("div"); el.id = "toast"; el.className = "toast"; el.setAttribute("role", "status"); document.body.append(el); }
  el.textContent = t; el.classList.add("on");
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 3000);
}

// ---------------- Marco del sitio (encabezado, pie, aviso de demo) ----------------
const NAV = [["index.html", "Inicio", "inicio"], ["enviar.html", "Enviar", "enviar"], ["rastrear.html", "Rastrear", "rastrear"], ["negocios.html", "Negocios", "negocios"], ["atencion.html", "Atención", "atencion"]];
export function pintarMarco(activa, { equipo = false } = {}) {
  const h = $("#top");
  if (h) h.innerHTML = `<div class="top-in">
<a class="logo" href="index.html" aria-label="ONDEX, inicio">OND<span>EX</span></a>
${equipo ? `<span class="top-tag">${esc(equipo)}</span>` : `<nav class="nav" aria-label="Principal">${NAV.map(([u, t, k]) => `<a href="${u}"${k === activa ? ' aria-current="page"' : ""}>${t}</a>`).join("")}<a class="cta" href="enviar.html">Solicitar envío</a></nav>`}
</div>`;
  if (modo === "demo") {
    const b = document.createElement("div");
    b.className = "demo-bar";
    b.innerHTML = `<b>Modo demostración:</b> los datos se guardan solo en este navegador. Conecta Firebase (ver README) para usarlo en varios dispositivos.`;
    h && h.after(b);
  }
  const f = $("#pie");
  if (f) f.innerHTML = `<div class="foot-in">
<div><a class="logo" href="index.html">OND<span>EX</span></a><p>“Cada envío, a tiempo y a la vista.”</p><p>Paquetería Ondex, S.A. de C.V. · Mazatlán, Sinaloa</p></div>
<div><p class="ft">Clientes</p><p><a href="enviar.html">Solicitar envío</a></p><p><a href="rastrear.html">Rastrear paquete</a></p><p><a href="negocios.html">Planes para negocios</a></p><p><a href="atencion.html">Quejas y aclaraciones</a></p></div>
<div><p class="ft">Contacto</p><p>WhatsApp: <a href="${linkWhatsApp(CONTACTO.whatsappIntl, "Hola ONDEX, quiero información")}" target="_blank" rel="noopener">${esc(CONTACTO.whatsapp)}</a></p><p>Correo: ${esc(CONTACTO.correo)}</p><p>${esc(CONTACTO.horario)}</p></div>
<div><p class="ft">Equipo</p><p><a href="admin.html">Panel de administración</a></p><p><a href="repartidor.html">App del repartidor</a></p><p class="small">Usamos tus datos solo para recolectar y entregar tus envíos, conforme a la Ley Federal de Protección de Datos Personales.</p></div>
</div>`;
  if (!equipo && !$("#wa-float")) {
    const a = document.createElement("a");
    a.id = "wa-float"; a.className = "wa-float"; a.target = "_blank"; a.rel = "noopener";
    a.href = linkWhatsApp(CONTACTO.whatsappIntl, "Hola ONDEX, quiero información sobre un envío");
    a.textContent = "WhatsApp"; a.setAttribute("aria-label", "Escríbenos por WhatsApp");
    document.body.append(a);
  }
}

export const opcionesZonas = () => ZONAS.map(z => `<option>${esc(z)}</option>`).join("");

// ---------------- Cotizador ----------------
const ORDEN = ["sobre", "chico", "mediano", "grande"];
export function cotizar(p) {
  const q = p.paq || {}, T = TARIFAS;
  const peso = Number(q.peso) || 0;
  const vol = (Number(q.l) || 0) * (Number(q.a) || 0) * (Number(q.h) || 0) / T.divisorVol;
  const pf = Math.max(peso, vol);
  let i = Math.max(0, ORDEN.indexOf(q.tipo));
  while (i < ORDEN.length - 1 && pf > T.base[ORDEN[i]].max) i++;
  const tipo = ORDEN[i], b = T.base[tipo];
  const lineas = [[`${b.nombre} (hasta ${b.max} kg)${vol > peso && vol > 0 ? ` · peso volumétrico ${vol.toFixed(1)} kg` : ""}`, b.precio]];
  if (pf > T.base.grande.max) { const k = Math.ceil(pf - T.base.grande.max); lineas.push([`${k} kg extra`, k * T.kgExtra]); }
  if (p.modalidad === "hub") lineas.push(["Lo deja en un micro-hub", -T.descuentoHub]);
  if (p.canaco) { const sub = lineas.reduce((s, l) => s + l[1], 0); lineas.push([`Socio CANACO (−${T.canacoPct * 100} %)`, -Math.round(sub * T.canacoPct)]); }
  if (p.cod && p.cod.activo && Number(p.cod.monto) > 0) lineas.push(["Cobro contra entrega (3 %)", Math.max(T.codMin, Math.round(Number(p.cod.monto) * T.codPct))]);
  const total = Math.max(0, lineas.reduce((s, l) => s + l[1], 0));
  return { total, tipo, lineas };
}
export function desgloseHTML(c, titulo = "Costo estimado") {
  return `<div class="cot"><div class="cot-h"><span>${titulo}</span><b>${money(c.total)}</b></div>${c.lineas.map(l => `<div class="cot-l"><span>${esc(l[0])}</span><span>${l[1] < 0 ? "−" + money(-l[1]) : money(l[1])}</span></div>`).join("")}</div>`;
}

// ---------------- Formulario de pedido (enviar.html y panel) ----------------
export function leerForm(F) {
  const E = n => F.elements[n];
  const v = n => (E(n) && E(n).value ? String(E(n).value).trim() : "");
  const chk = n => !!(E(n) && E(n).checked);
  const cod = chk("cod");
  return {
    rem: { nombre: v("r_nombre"), tel: v("r_tel"), dir: v("r_dir") },
    modalidad: v("mod") || "rec", origenHub: v("mod") === "hub" ? v("o_hub") : "",
    dest: { nombre: v("d_nombre"), tel: v("d_tel"), dir: v("d_dir"), col: v("d_col"), zona: v("d_zona"), ref: v("d_ref") },
    paq: { tipo: v("p_tipo") || "chico", peso: v("p_peso"), valor: v("p_valor"), l: v("p_l"), a: v("p_a"), h: v("p_h"), contenido: v("p_cont") },
    ciclo: v("ciclo") || "Ciclo 1 · mañana", unidad: unidadDe(v("p_tipo"), v("p_peso")),
    paga: v("paga") || "Remitente", negocio: v("negocio").toUpperCase(), canaco: chk("canaco"),
    cod: { activo: cod, monto: cod ? v("cod_monto") : "", cobrado: false }, notas: v("notas")
  };
}
export function llenarForm(F, p) {
  const E = n => F.elements[n];
  const s = (n, x) => { if (E(n)) E(n).value = x ?? ""; };
  const r = p.rem || {}, d = p.dest || {}, q = p.paq || {};
  s("r_nombre", r.nombre); s("r_tel", r.tel); s("r_dir", r.dir); s("mod", p.modalidad || "rec"); s("o_hub", p.origenHub || ZONAS[0]);
  s("d_nombre", d.nombre); s("d_tel", d.tel); s("d_dir", d.dir); s("d_col", d.col); s("d_zona", d.zona); s("d_ref", d.ref);
  s("p_tipo", q.tipo || "chico"); s("p_peso", q.peso); s("p_valor", q.valor); s("p_l", q.l); s("p_a", q.a); s("p_h", q.h); s("p_cont", q.contenido);
  s("ciclo", p.ciclo || "Ciclo 1 · mañana"); s("paga", p.paga || "Remitente"); s("negocio", p.negocio); s("costo", p.costo);
  if (E("canaco")) E("canaco").checked = !!p.canaco;
  if (E("cod")) E("cod").checked = !!(p.cod && p.cod.activo); s("cod_monto", p.cod && p.cod.monto); s("notas", p.notas);
}
export function ajustarForm(F) {
  const E = n => F.elements[n];
  const hub = E("mod").value === "hub";
  $("#w-rdir").hidden = hub; E("r_dir").required = !hub;
  $("#w-ohub").hidden = !hub; E("o_hub").required = hub;
  const cod = E("cod").checked; $("#w-cod").hidden = !cod; E("cod_monto").required = cod;
  const p = leerForm(F);
  const u = $("#unidad");
  if (u) u.textContent = `Unidad sugerida: ${p.unidad} (${p.unidad === "Van" ? "paquete grande o más de 10 kg" : "sobres y paquetes de hasta 10 kg"}).`;
  return p;
}
// Las mismas casillas en ambos formularios
export function camposPedido({ admin = false } = {}) {
  return `
<fieldset><legend>${admin ? "Remitente" : "Quién envía"}</legend><div class="g2">
<label><span class="req">Nombre o negocio</span><input type="text" name="r_nombre" required maxlength="100" autocomplete="organization"></label>
<label><span class="req">Teléfono (WhatsApp)</span><input type="tel" name="r_tel" required maxlength="20" inputmode="tel" autocomplete="tel"></label>
<div class="full"><span class="lbl">¿Cómo nos entrega el paquete?</span>
<div class="seg"><label><input type="radio" name="mod" value="rec" checked> Recolección a domicilio</label><label><input type="radio" name="mod" value="hub"> Lo lleva a un micro-hub</label></div></div>
<label class="full" id="w-rdir"><span class="req">Dirección de recolección</span><input type="text" name="r_dir" maxlength="160" autocomplete="street-address"></label>
<label class="full" id="w-ohub" hidden><span class="req">Micro-hub</span><select name="o_hub">${opcionesZonas()}</select></label>
<label>Código de negocio (si tienes plan)<input type="text" name="negocio" maxlength="9" placeholder="NEG-XXXXX" autocapitalize="characters"></label>
<label class="check"><input type="checkbox" name="canaco"> Soy socio de CANACO Servytur</label>
</div></fieldset>
<fieldset><legend>${admin ? "Destinatario" : "Quién recibe"}</legend><div class="g2">
<label><span class="req">Nombre</span><input type="text" name="d_nombre" required maxlength="100"></label>
<label><span class="req">Teléfono</span><input type="tel" name="d_tel" required maxlength="20" inputmode="tel"></label>
<label class="full"><span class="req">Calle y número</span><input type="text" name="d_dir" required maxlength="160"></label>
<label>Colonia<input type="text" name="d_col" maxlength="80"></label>
<label><span class="req">Zona de entrega</span><select name="d_zona" required><option value="">Elige la zona</option>${opcionesZonas()}</select></label>
<label class="full">Referencias<input type="text" name="d_ref" maxlength="160" placeholder="Entre calles, color de la casa, horario…"></label>
</div></fieldset>
<fieldset><legend>Paquete</legend><div class="g3">
<label><span class="req">Tipo</span><select name="p_tipo" required>${Object.entries(TARIFAS.base).map(([k, b]) => `<option value="${k}"${k === "chico" ? " selected" : ""}>${b.nombre}</option>`).join("")}</select></label>
<label><span class="req">Peso aprox. (kg)</span><input type="number" name="p_peso" min="0.1" max="200" step="0.1" required></label>
<label>Valor declarado (MXN)<input type="number" name="p_valor" min="0" step="1"></label>
<label>Largo (cm)<input type="number" name="p_l" min="0"></label>
<label>Ancho (cm)<input type="number" name="p_a" min="0"></label>
<label>Alto (cm)<input type="number" name="p_h" min="0"></label>
<label class="full">Contenido<input type="text" name="p_cont" maxlength="120" placeholder="Ej. documentos, refacciones, ropa"></label>
</div><p class="hint" id="unidad"></p></fieldset>
<fieldset><legend>Entrega y cobro</legend>
<div class="seg"><label><input type="radio" name="ciclo" value="Ciclo 1 · mañana" checked> Ciclo 1 · mañana</label><label><input type="radio" name="ciclo" value="Ciclo 2 · tarde"> Ciclo 2 · tarde</label></div>
<div class="g2 mt">
${admin ? `<label><span class="req">Costo del envío (MXN)</span><input type="number" name="costo" min="0" step="0.5" required></label>` : ""}
<label>¿Quién paga el envío?<select name="paga"><option>Remitente</option><option>Destinatario</option></select></label>
<label class="check full"><input type="checkbox" name="cod"> Cobrar al destinatario al entregar (cobro contra entrega)</label>
<label id="w-cod" hidden><span class="req">Monto a cobrar (MXN)</span><input type="number" name="cod_monto" min="1" step="0.5"></label>
<label class="full">Notas para el repartidor<textarea name="notas" maxlength="400"></textarea></label>
</div></fieldset>`;
}

// ---------------- Guía de envío ----------------
function codigoBarras(t) {
  const s = t || "ONX-000000-00000"; let x = 0, r = "";
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    for (let k = 0; k < 4; k++) { const w = ((c >> k) & 1) + 1 + (k % 2); if (k % 2 === 0) r += `<rect x="${x}" y="0" width="${w}" height="60"/>`; x += w + 1; }
  }
  return `<svg class="barcode" viewBox="0 0 ${x} 60" preserveAspectRatio="none" aria-hidden="true">${r}</svg>`;
}
function qr(texto) {
  try {
    if (!window.qrcode) return "";
    const q = window.qrcode(0, "M"); q.addData(texto); q.make();
    return `<div class="lb-qr" aria-label="Código QR para rastrear">${q.createSvgTag({ cellSize: 3, margin: 0, scalable: true })}</div>`;
  } catch (e) { return ""; }
}
export function etiqueta(p) {
  const d = p.dest || {}, r = p.rem || {}, q = p.paq || {};
  const dims = [q.l, q.a, q.h].every(Boolean) ? ` · ${esc(q.l)}×${esc(q.a)}×${esc(q.h)} cm` : "";
  const tipo = (TARIFAS.base[q.tipo] || {}).nombre || "";
  return `<article class="label" aria-label="Guía de envío ${esc(p.folio || "")}">
<div class="lb-top"><b>ONDEX</b><span>Última milla · Mazatlán</span></div>
<div class="lb-zone"><div><small>Micro-hub destino</small><b>${esc(d.zona || "Sin zona")}</b></div><span>${esc(p.ciclo || "")}<br>Unidad: ${esc(p.unidad || "")}</span></div>
<div class="lb-row"><small>Para</small><b>${esc(d.nombre || "Nombre del destinatario")}</b><p>${esc([d.dir, d.col].filter(Boolean).join(", ") || "Dirección de entrega")}</p><p>${esc(d.tel || "")}${d.ref ? " · " + esc(d.ref) : ""}</p></div>
<div class="lb-row lb-two"><div><small>De</small><b>${esc(r.nombre || "Remitente")}</b><p>${esc(r.tel || "")}</p><p>${p.modalidad === "hub" ? "En micro-hub " + esc(p.origenHub || "") : "Recolección a domicilio"}</p></div>
<div><small>Paquete</small><b>${esc(tipo)}</b><p>${q.peso ? esc(q.peso) + " kg" : ""}${dims}</p>${q.valor ? `<p>Valor declarado ${money(q.valor)}</p>` : ""}</div></div>
${p.cod && p.cod.activo ? `<div class="lb-cod">Cobrar al entregar: ${money(p.cod.monto)}</div>` : ""}
<div class="lb-bar">${p.folio ? qr(urlRastreo(p.folio)) : ""}<div class="lb-bc">${codigoBarras(p.folio)}<span>${esc(p.folio || "Folio al guardar")}</span></div></div></article>`;
}
export function imprimirGuia(p) {
  let a = $("#print-area");
  if (!a) { a = document.createElement("div"); a.id = "print-area"; document.body.append(a); }
  a.innerHTML = etiqueta(p);
  window.print();
}

// Reduce una foto a JPEG pequeño (para guardarla con el pedido)
export function comprimirImagen(file, max = 640, calidad = 0.6) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); res(c.toDataURL("image/jpeg", calidad));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("imagen")); };
    img.src = url;
  });
}
