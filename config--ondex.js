// =====================================================================
//  CONFIGURACIÓN DE ONDEX  ·  edita solo este archivo
// =====================================================================
//  Mientras apiKey diga "PEGA_AQUI…", el sitio funciona en MODO DEMOSTRACIÓN:
//  todo se guarda en el navegador (sirve para presentar y probar).
//  Para usarlo de verdad en varios dispositivos, pega aquí los datos de tu
//  proyecto de Firebase (ver README.md).
// =====================================================================

export const firebaseConfig = {
  apiKey: "PEGA_AQUI_TU_API_KEY",
  authDomain: "tu-proyecto.firebaseapp.com",
  projectId: "tu-proyecto",
  storageBucket: "tu-proyecto.appspot.com",
  messagingSenderId: "000000000000",
  appId: "1:000000000000:web:0000000000000000"
};

// Correos que pueden entrar al panel de administración (también van en firestore.rules)
export const ADMINS = ["tu-correo@gmail.com"];

// Repartidores (el correo debe existir en Firebase Authentication)
export const REPARTIDORES = [
  { nombre: "Luis Osuna", correo: "repartidor1@ondex.mx", unidad: "Moto 01" },
  { nombre: "Karla Tirado", correo: "repartidor2@ondex.mx", unidad: "Moto 02" },
  { nombre: "José Ibarra", correo: "repartidor3@ondex.mx", unidad: "Van 01" }
];

export const CONTACTO = {
  whatsapp: "669 000 0000",                    // número visible
  whatsappIntl: "526690000000",                // 52 + 10 dígitos, sin espacios
  correo: "contacto@ondex.mx",
  horario: "Lunes a sábado de 8:00 a 20:00"
};

export const ZONAS = ["Centro", "Zona Dorada", "Marina", "Juárez", "Prados del Sol", "Real del Valle"];

// ---------- Tarifas (MXN, IVA incluido) ----------
export const TARIFAS = {
  base: {
    sobre:   { nombre: "Sobre",           max: 1,  precio: 55 },
    chico:   { nombre: "Paquete chico",   max: 5,  precio: 69 },
    mediano: { nombre: "Paquete mediano", max: 10, precio: 89 },
    grande:  { nombre: "Paquete grande",  max: 25, precio: 139 }
  },
  kgExtra: 6,           // por kg arriba de 25
  descuentoHub: 10,     // si lo deja en un micro-hub
  codPct: 0.03,         // cobro contra entrega: 3 % del monto
  codMin: 15,
  canacoPct: 0.10,      // descuento para socios de CANACO Servytur
  divisorVol: 5000      // peso volumétrico = L × A × H ÷ 5000
};

export const PLANES = [
  { id: "basico", nombre: "Básico", precio: 990, envios: 20, extra: 55, desc: "Para negocios que empiezan a enviar." },
  { id: "negocio", nombre: "Negocio", precio: 2290, envios: 50, extra: 50, desc: "Para envíos frecuentes cada semana.", destacado: true },
  { id: "plus", nombre: "Comercio Plus", precio: 5990, envios: 150, extra: 45, desc: "Para tiendas con volumen diario." }
];

// Promoción de lanzamiento
export const PROMO = { negocios: 50, enviosGratis: 5 };
