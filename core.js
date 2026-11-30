// ===== Núcleo compartido por index.html y config.html =====
const CLAVE = 'asistiva-datos-v1';

// Copia mínima por si pictogramas.json no se puede cargar (ej: abriendo el HTML con file://)
const RESPALDO = {
  ajustes: { idioma: 'es-AR', voz: '', velocidad: 1, tono: 1, hablarAlTocar: true },
  carpetas: [
    { id: 'comun', nombre: 'Común' },
    { id: 'raro', nombre: 'Raro' },
    { id: 'lugares', nombre: 'Lugares' },
    { id: 'cuerpo', nombre: 'Cuerpo' }
  ],
  pictogramas: {
    inicio: [
      { emoji: '😁', nombre: 'Feliz', significados: ['contento', 'alegre'] },
      { emoji: '👍', nombre: 'OK', significados: ['si', 'dale'] },
      { emoji: '🍎', nombre: 'Comer', significados: ['hambre'] },
      { emoji: '🙅', nombre: 'NO', significados: ['nada'] },
      { emoji: '👀', nombre: 'Veo/Ojos', significados: ['mirar'] },
      { emoji: '👋', nombre: 'Hola', significados: ['chau'] }
    ],
    comun: [], raro: [], lugares: [], cuerpo: []
  }
};

async function cargarDatos() {
  // 1) lo que el usuario ya editó
  const guardado = localStorage.getItem(CLAVE);
  if (guardado) {
    try { return JSON.parse(guardado); } catch (e) { /* sigue */ }
  }
  // 2) el JSON por defecto
  try {
    const r = await fetch('pictogramas.json');
    if (!r.ok) throw new Error(r.status);
    return await r.json();
  } catch (e) {
    // 3) respaldo embebido
    return structuredClone(RESPALDO);
  }
}

function guardarDatos(datos) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(datos));
    return localStorage.getItem(CLAVE) !== null;
  } catch (e) {
    return false;
  }
}

function restablecerDatos() {
  localStorage.removeItem(CLAVE);
}

function normalizar(s) {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

// ===== Text to speech del navegador =====
let voces = [];
function actualizarVoces() {
  if ('speechSynthesis' in window) voces = speechSynthesis.getVoices();
}
if ('speechSynthesis' in window) {
  actualizarVoces();
  speechSynthesis.addEventListener('voiceschanged', actualizarVoces);
}

function hablar(texto, ajustes) {
  if (!texto || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(texto);
  u.lang = ajustes.idioma || 'es-AR';
  const v = voces.find(x => x.name === ajustes.voz);
  if (v) { u.voice = v; u.lang = v.lang; }
  u.rate = Number(ajustes.velocidad) || 1;
  u.pitch = Number(ajustes.tono) || 1;
  speechSynthesis.speak(u);
}
