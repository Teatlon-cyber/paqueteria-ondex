# Paquetería ONDEX · Sitio web

Sitio completo de ONDEX para **GitHub Pages**. Funciona de inmediato en **modo demostración** (los datos se guardan en el navegador) y pasa a **modo real** con datos compartidos entre dispositivos cuando conectas Firebase (gratis).

## Qué incluye

| Página | Para quién | Funciones |
| --- | --- | --- |
| `index.html` | Clientes | Servicios, cómo funciona, **cotizador**, tarifas, planes, promoción, cobertura, misión y valores, botón de WhatsApp |
| `enviar.html` | Clientes | **Solicitar envío** con costo al momento, guía con **código QR**, imprimir guía, enlace de rastreo, aviso por WhatsApp |
| `rastrear.html` | Clientes | **Rastreo** por folio o QR, línea de tiempo, foto de la entrega; versión para incrustar en tiendas (`?embed=1`) |
| `negocios.html` | Negocios | Planes B2B, **registro de negocio** (código NEG y código de referido REF), socios CANACO, integraciones (enlace, widget y WhatsApp) |
| `atencion.html` | Clientes | **Quejas y aclaraciones** con folio de seguimiento y consulta de la respuesta |
| `admin.html` | Equipo | **Panel**: pedidos, estados, asignar repartidor, costos, envíos gratis y planes, cobro contra entrega, WhatsApp, imprimir guía, prueba de entrega, negocios, atención (meta de 24 h), **reportes** y descarga CSV |
| `repartidor.html` | Repartidores | **Ondex Driver**: ruta del día, Maps, llamar/WhatsApp, recolectar, salir a ruta, incidencias y **entrega con foto, firma y GPS** |

Archivos de código: `config.js` (lo único que editas), `datos.js` (base de datos), `comun.js` (funciones compartidas), `estilos.css` y un `.js` por página. `firestore.rules` son las reglas de seguridad.

## 1 · Publicar en GitHub Pages (modo demostración)

1. Crea un repositorio **público** en GitHub, por ejemplo `ondex`.
2. *Add file › Upload files*: arrastra **todos** los archivos de esta carpeta y da clic en *Commit changes*.
3. *Settings › Pages* › *Branch*: `main`, carpeta `/ (root)` › *Save*.
4. En 1 o 2 minutos el sitio estará en `https://TU-USUARIO.github.io/ondex/`.

Ya puedes usarlo completo: solicita un envío, ábrelo en `admin.html`, asígnalo a un repartidor y entrégalo desde `repartidor.html`. En el panel, pestaña **Reportes**, hay un botón para **cargar datos de ejemplo**.

> En modo demostración cada navegador guarda sus propios datos. Para que un cliente, el panel y los repartidores vean lo mismo desde distintos dispositivos, conecta Firebase (paso 2).

## 2 · Conectar Firebase (modo real)

1. Entra a <https://console.firebase.google.com> y crea un proyecto.
2. **Firestore Database › Crear base de datos** en modo de producción.
3. **Authentication › Comenzar › Correo electrónico/contraseña › Habilitar**. En *Usuarios › Agregar usuario* crea:
   - tu correo de administrador;
   - un correo por repartidor.
4. **Configuración del proyecto › Tus apps › `</>`**: registra la app web y copia el objeto `firebaseConfig`.
5. En `config.js`:
   - pega `firebaseConfig`;
   - escribe tu correo en `ADMINS`;
   - escribe los correos de los repartidores en `REPARTIDORES` (en minúsculas);
   - cambia WhatsApp, correo y horario en `CONTACTO`.
6. En `firestore.rules` cambia `'tu-correo@gmail.com'` por tu correo de administrador. Copia todo el archivo en *Firestore Database › Reglas* y da clic en **Publicar**.
7. **Authentication › Configuración › Dominios autorizados**: agrega `TU-USUARIO.github.io`.
8. Sube de nuevo `config.js` al repositorio.

## Cómo funciona

- **Pedido**: el cliente lo crea (estado *Registrado*); el administrador lo asigna a un repartidor; el repartidor lo marca *Recolectado* → *En ruta* → *Entregado* (con foto, firma y GPS) o *Incidencia*.
- Cada pedido guarda dos registros: `pedidos/{folio}` (privado) y `rastreo/{folio}` (público: solo estado, zona, fechas y foto de la entrega). Nadie puede listar todos los folios.
- La foto y la firma se guardan comprimidas dentro de Firestore, así no necesitas Firebase Storage.
- **Negocios**: al activarlos en el panel, los primeros 50 reciben 5 envíos gratis (`PROMO` en `config.js`). En cada pedido con código NEG puedes aplicar *envío gratis* o *incluido en plan*.
- **Tarifas, planes y promoción** se cambian en `config.js` y se actualizan en todo el sitio.

## Probar en tu computadora

Los archivos usan módulos de JavaScript, así que no abren con doble clic. Desde la carpeta:

```bash
python -m http.server 8000
```

y abre <http://localhost:8000>.

## Límites del plan gratuito de Firebase

Unas 50,000 lecturas y 20,000 escrituras al día. Si el sitio se vuelve muy público, activa **App Check** para evitar solicitudes falsas.
