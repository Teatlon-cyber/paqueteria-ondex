// Página pública para solicitar un envío.
import { $, esc, money, pintarMarco, camposPedido, leerForm, ajustarForm, etiqueta, cotizar, desgloseHTML, nuevoFolio, urlRastreo, linkWhatsApp, imprimirGuia, toast } from "./comun.js";
import { crearPedido, mensajeError } from "./datos.js";

pintarMarco("enviar");
$("#campos").innerHTML = camposPedido();
const F = $("#f");
const DR = "ondex-borrador-envio";

function previa() {
  const p = ajustarForm(F);
  $("#prev").innerHTML = etiqueta(p);
  $("#cot").innerHTML = desgloseHTML(cotizar(p)) + (p.negocio ? `<p class="hint">Con código de negocio activo, el envío se descuenta de tu plan.</p>` : "");
  return p;
}
// Borrador (se conserva si recargas la página)
try {
  const d = JSON.parse(localStorage.getItem(DR) || "null");
  if (d) for (const [k, v] of Object.entries(d)) { const el = F.elements[k]; if (el && el.type !== "checkbox" && !(el instanceof RadioNodeList)) el.value = v; }
} catch (e) {}
function guardarBorrador() {
  try { const o = {}; for (const el of F.elements) if (el.name && el.type !== "checkbox" && el.type !== "radio") o[el.name] = el.value; localStorage.setItem(DR, JSON.stringify(o)); } catch (e) {}
}
F.addEventListener("input", () => { previa(); guardarBorrador(); });
F.addEventListener("change", previa);
F.addEventListener("reset", () => setTimeout(() => { try { localStorage.removeItem(DR); } catch (e) {} previa(); }, 0));
previa();

async function crear(datos) {
  for (let i = 0; i < 3; i++) {
    const folio = nuevoFolio(), now = new Date().toISOString();
    const p = {
      ...datos, folio, origen: "cliente", costo: "", cotizacion: cotizar(datos).total, repartidor: "",
      creado: now, actualizado: now, estado: "Registrado",
      historial: [{ estado: "Registrado", at: now, nota: datos.modalidad === "hub" ? "Lo deja en micro-hub " + datos.origenHub : "Recolección solicitada en línea" }]
    };
    try { await crearPedido(p); return p; }
    catch (e) { if (!["permission-denied", "already-exists"].includes(e.code) || i === 2) throw e; }
  }
}

F.addEventListener("submit", async e => {
  e.preventDefault();
  $("#ferr").textContent = "";
  if (!F.reportValidity()) return;
  const datos = previa();
  if (datos.negocio && !/^NEG-[A-Z0-9]{5}$/.test(datos.negocio)) { $("#ferr").textContent = "El código de negocio tiene la forma NEG-XXXXX."; return; }
  const b = $("#fsave"); b.disabled = true; b.textContent = "Enviando…";
  try {
    const p = await crear(datos);
    try { localStorage.removeItem(DR); } catch (err) {}
    const url = urlRastreo(p.folio);
    $("#wrap").innerHTML = `<div>
<p class="eyebrow">Solicitud recibida</p>
<h1>¡Listo! Tu folio es ${esc(p.folio)}</h1>
<p class="sub" style="font-size:18px">Costo estimado: <b>${money(p.cotizacion)}</b>. Te escribiremos por WhatsApp para confirmar el costo y la hora de recolección. Guarda tu folio para rastrear el envío.</p>
<div class="acts" style="margin-top:20px">
<a class="btn pri" href="${esc(url)}">Rastrear este envío</a>
<button class="btn" id="b-print">Imprimir guía</button>
<button class="btn" id="b-copy">Copiar enlace de rastreo</button>
<a class="btn wa" target="_blank" rel="noopener" href="${esc(linkWhatsApp(p.dest.tel, `Hola ${p.dest.nombre}, te envié un paquete con ONDEX. Puedes seguirlo aquí: ${url}`))}">Avisar al destinatario</a>
<a class="btn" href="enviar.html">Solicitar otro envío</a>
</div></div>
<aside class="side"><h2>Tu guía</h2>${etiqueta(p)}</aside>`;
    $("#b-print").addEventListener("click", () => imprimirGuia(p));
    $("#b-copy").addEventListener("click", async () => { try { await navigator.clipboard.writeText(url); toast("Enlace copiado"); } catch (err) { toast(url); } });
    scrollTo({ top: 0 });
  } catch (err) {
    console.error(err);
    $("#ferr").textContent = mensajeError(err);
    b.disabled = false; b.textContent = "Enviar solicitud";
  }
});
