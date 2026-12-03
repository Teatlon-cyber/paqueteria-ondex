// Planes, registro de negocios e integraciones.
import { $, $$, esc, money0, pintarMarco, opcionesZonas, codigo, toast, linkWhatsApp } from "./comun.js";
import { PLANES, PROMO, CONTACTO } from "./config.js";
import { crearNegocio, mensajeError } from "./datos.js";

pintarMarco("negocios");
const qs = new URLSearchParams(location.search);
const elegido = PLANES.some(p => p.id === qs.get("plan")) ? qs.get("plan") : "negocio";

$("#planes").innerHTML = PLANES.map(p => `<div class="card plan${p.destacado ? " feat" : ""}">${p.destacado ? `<span class="badge">Recomendado</span>` : ""}<h3>${p.nombre}</h3>
<span class="pr">${money0(p.precio)}<small style="font-size:15px"> / mes</small></span><p>${p.envios} envíos incluidos (≈ ${money0(p.precio / p.envios)} c/u)</p><p>Envío extra: ${money0(p.extra)}</p><p>Recolección programada y rastreo</p><p>${p.desc}</p>
<a class="btn ${p.destacado ? "pri" : ""} mt" href="?plan=${p.id}#registro" data-plan="${p.id}">Elegir ${p.nombre}</a></div>`).join("");
$("#plan-opts").innerHTML = PLANES.map(p => `<label><input type="radio" name="plan" value="${p.id}"${p.id === elegido ? " checked" : ""}> ${p.nombre} · ${money0(p.precio)}/mes</label>`).join("");
$$("[data-plan]").forEach(a => a.addEventListener("click", () => { const r = document.querySelector(`input[name=plan][value=${a.dataset.plan}]`); if (r) r.checked = true; }));
$("#zona").insertAdjacentHTML("beforeend", opcionesZonas());
$("#promo-n").textContent = PROMO.negocios;
$("#promo-e").textContent = PROMO.enviosGratis;

// Integraciones
const base = new URL("rastrear.html", location.href).href;
$("#c1").textContent = `${base}?f=FOLIO`;
$("#c2").textContent = `<iframe src="${base}?embed=1&f=FOLIO" width="100%" height="560" style="border:0" title="Rastreo ONDEX"></iframe>`;
$("#c3").textContent = linkWhatsApp(CONTACTO.whatsappIntl, "Hola ONDEX, quiero solicitar un envío");
$$("[data-copy]").forEach(b => b.addEventListener("click", async () => {
  try { await navigator.clipboard.writeText($("#" + b.dataset.copy).textContent); toast("Copiado"); } catch (e) { toast("Selecciona el texto y cópialo"); }
}));

const F = $("#f");
F.addEventListener("submit", async e => {
  e.preventDefault();
  $("#ferr").textContent = "";
  if (!F.reportValidity()) return;
  const v = n => String(F.elements[n].value || "").trim();
  const ref = v("referido").toUpperCase();
  if (ref && !/^REF-[A-Z0-9]{5}$/.test(ref)) { $("#ferr").textContent = "El código de referido tiene la forma REF-XXXXX."; return; }
  const b = $("#fsave"); b.disabled = true;
  const now = new Date().toISOString();
  for (let i = 0; i < 3; i++) {
    const n = {
      id: "NEG-" + codigo(), codigoRef: "REF-" + codigo(), nombre: v("nombre"), giro: v("giro"), dir: v("dir"), zona: v("zona"),
      volumen: v("volumen"), contacto: v("contacto"), tel: v("tel"), correo: v("correo"), plan: F.elements.plan.value,
      canaco: F.elements.canaco.checked, referidoPor: ref, estado: "Solicitud", enviosGratis: 0, notas: "", creado: now, actualizado: now
    };
    try {
      await crearNegocio(n);
      const plan = PLANES.find(p => p.id === n.plan);
      $("#wrap").innerHTML = `<div><p class="eyebrow">Registro recibido</p><h2>¡Bienvenido, ${esc(n.nombre)}!</h2>
<p class="sub" style="font-size:18px">Elegiste el plan <b>${esc(plan ? plan.nombre : n.plan)}</b>. Te contactaremos por WhatsApp para activarlo.</p>
<div class="grid2" style="margin-top:20px">
<div class="box"><p class="eyebrow">Tu código de negocio</p><p class="num">${esc(n.id)}</p><p class="hint">Escríbelo al solicitar envíos para usar tu plan.</p></div>
<div class="box"><p class="eyebrow">Tu código de referido</p><p class="num">${esc(n.codigoRef)}</p><p class="hint">Compártelo con otros negocios y gana envíos.</p></div>
</div>
<div class="acts" style="margin-top:20px"><a class="btn pri" href="enviar.html">Solicitar mi primer envío</a><a class="btn wa" target="_blank" rel="noopener" href="${esc(linkWhatsApp(CONTACTO.whatsappIntl, `Hola ONDEX, registré mi negocio ${n.nombre} con el código ${n.id}. Quiero activar mi plan.`))}">Activar por WhatsApp</a></div>
</div><aside class="side"><div class="box ok"><b>Guarda estos códigos.</b><p class="hint">Toma una captura de pantalla: los necesitarás para tus envíos y referidos.</p></div></aside>`;
      return;
    } catch (err) {
      if (!["permission-denied", "already-exists"].includes(err.code) || i === 2) { console.error(err); $("#ferr").textContent = mensajeError(err); b.disabled = false; return; }
    }
  }
});
