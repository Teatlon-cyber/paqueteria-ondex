<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>ONDEX · Panel de administración</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="estilos.css">
<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js"></script>
</head>
<body>
<header id="top"></header>
<div class="panel-top" id="tabs-wrap" hidden>
<nav class="tabs" role="tablist">
<button class="tab" role="tab" data-go="pedidos">Pedidos</button>
<button class="tab" role="tab" data-go="nuevo">Nuevo pedido</button>
<button class="tab" role="tab" data-go="negocios">Negocios</button>
<button class="tab" role="tab" data-go="atencion">Atención</button>
<button class="tab" role="tab" data-go="reportes">Reportes</button>
<button class="tab" id="salir" style="margin-left:auto">Cerrar sesión</button>
</nav></div>

<div class="login" id="v-login" hidden>
<h1 style="font-size:28px">Acceso del equipo</h1>
<p class="sub" id="login-sub">Entra con el correo y la contraseña de administrador.</p>
<form id="flogin">
<label>Correo<input type="email" id="lmail" required autocomplete="username"></label>
<label id="w-pass">Contraseña<input type="password" id="lpass" autocomplete="current-password"></label>
<button class="btn pri" type="submit">Entrar</button>
<p class="err" id="lerr" role="alert"></p>
</form>
</div>

<main id="v-app" class="sec" style="padding-top:28px" hidden>
<section id="v-pedidos">
<div class="kpis" id="kpis"></div>
<div class="bar">
<input type="search" id="q" placeholder="Buscar por folio, nombre, teléfono, dirección o código de negocio" aria-label="Buscar pedidos">
<select id="fz" aria-label="Filtrar por zona"><option value="">Todas las zonas</option></select>
<select id="fr" aria-label="Filtrar por repartidor"><option value="">Todos los repartidores</option><option value="-">Sin asignar</option></select>
<button class="btn pri" data-go="nuevo">+ Nuevo pedido</button>
</div>
<div class="chips" id="chips" role="group" aria-label="Filtrar por estado"></div>
<div id="lista"></div>
</section>

<section id="v-nuevo" hidden>
<div class="form-wrap">
<form id="f" novalidate>
<h1 id="ftitle">Nuevo pedido</h1>
<p class="sub">El costo se llena solo con la tarifa; puedes cambiarlo a mano.</p>
<div id="campos"></div>
<fieldset><legend>Asignación</legend><label>Repartidor<select name="repartidor" id="f-rep"><option value="">Sin asignar</option></select></label></fieldset>
<div class="acts" style="margin-top:24px"><button class="btn pri" type="submit" id="fsave">Guardar pedido</button><button class="btn" type="button" id="fclear">Limpiar</button><button class="btn" type="button" id="fcancel" hidden>Cancelar edición</button></div>
<p class="err" id="ferr" role="alert"></p>
</form>
<aside class="side"><h2>Vista previa de la guía</h2><div id="prev"></div><div id="cot"></div></aside>
</div>
</section>

<section id="v-negocios" hidden>
<h2>Negocios registrados</h2>
<p class="sub" id="neg-sub"></p>
<div class="bar"><input type="search" id="qn" placeholder="Buscar negocio, código o contacto" aria-label="Buscar negocios"></div>
<div id="lista-neg"></div>
</section>

<section id="v-atencion" hidden>
<h2>Atención a clientes</h2>
<p class="sub">Meta: responder cada reporte en menos de 24 horas.</p>
<div class="chips mt" id="chips-q" role="group" aria-label="Filtrar reportes"></div>
<div id="lista-q"></div>
</section>

<section id="v-reportes" hidden>
<h2>Reportes</h2>
<p class="sub">Calculados con los pedidos registrados en el sistema.</p>
<div class="kpis mt" id="kpis-r"></div>
<div class="grid2" style="margin-top:24px;align-items:start">
<div class="box"><h3 style="font-size:20px">Envíos por zona</h3><div id="r-zonas" class="mt"></div></div>
<div class="box"><h3 style="font-size:20px">Entregas por repartidor</h3><div id="r-reps" class="mt"></div></div>
</div>
<div class="acts" style="margin-top:24px"><button class="btn" id="csv">Descargar pedidos (CSV)</button><button class="btn" id="demo-cargar" hidden>Cargar datos de ejemplo</button><button class="btn danger" id="demo-borrar" hidden>Borrar datos de demo</button></div>
</section>
</main>

<div class="ov" id="ov" role="dialog" aria-modal="true" aria-labelledby="dtitle"><div class="panel" id="panel"></div></div>
<script type="module" src="admin.js"></script>
</body>
</html>
