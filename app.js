// ===== Pantalla principal (modo uso diario) =====
const $ = s => document.querySelector(s);
const COLUMNAS = 4;

let datos;
let carpetaActual = 'inicio';
let frase = [];            // [{emoji, nombre, imagen?}]
let reconocimiento = null;
let escuchando = false;

(async function iniciar() {
  datos = await cargarDatos();
  $('#btn-inicio').onclick = () => abrirCarpeta('inicio');
  $('#btn-mic').onclick = alternarEscucha;
  $('#btn-teclado').onclick = alternarTeclado;
  $('#btn-config').onclick = () => { location.href = 'config.html'; };
  $('#borrar').onclick = () => { frase.pop(); renderFrase(); };
  $('#borrar').ondblclick = () => { frase = []; renderFrase(); };
  $('#frase').onclick = hablarFrase;
  $('#hablar').onclick = hablarFrase;   // botón verde del parlante
  $('#texto-libre').addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.value.trim()) {
      textoAPictogramas(e.target.value);
      e.target.value = '';
    }
  });
  render();
})();

// ---------- Render ----------
function crearContenido(p) {
  const frag = document.createDocumentFragment();
  const ico = document.createElement('span');
  ico.className = 'ico';
  if (p.imagen) {
    const img = document.createElement('img');
    img.src = p.imagen; img.alt = '';
    ico.appendChild(img);
  } else {
    ico.textContent = p.emoji || '';
  }
  const etq = document.createElement('span');
  etq.className = 'etq';
  etq.textContent = p.nombre || '';
  frag.append(ico, etq);
  return frag;
}

function render() {
  // Botón home activo solo en la pantalla inicial
  $('#btn-inicio').classList.toggle('active', carpetaActual === 'inicio');

  // Tabla de pictogramas
  const items = datos.pictogramas[carpetaActual] || [];
  const total = Math.max(16, Math.ceil(items.length / COLUMNAS) * COLUMNAS);
  const tabla = $('#tabla');
  tabla.replaceChildren();
  for (let i = 0; i < total; i++) {
    const b = document.createElement('button');
    const p = items[i];
    if (p) {
      b.appendChild(crearContenido(p));
      b.setAttribute('aria-label', p.nombre);
      b.onclick = () => tocarPictograma(p);
    } else {
      b.className = 'vacio';
      b.disabled = true;
      b.setAttribute('aria-hidden', 'true');
    }
    tabla.appendChild(b);
  }

  // Carpetas
  const cont = $('#carpetas');
  cont.replaceChildren();
  datos.carpetas.forEach(c => {
    const b = document.createElement('button');
    const abierta = c.id === carpetaActual;
    b.classList.toggle('abierta', abierta);
    b.appendChild(crearContenido({ emoji: abierta ? '📂' : '📁', nombre: c.nombre }));
    b.setAttribute('aria-label', 'Carpeta ' + c.nombre);
    b.onclick = () => abrirCarpeta(abierta ? 'inicio' : c.id);
    cont.appendChild(b);
  });

  renderFrase();
}

function renderFrase() {
  const cont = $('#frase');
  cont.replaceChildren();
  frase.forEach(p => {
    const d = document.createElement('div');
    d.className = 'tok';
    d.appendChild(crearContenido(p));
    cont.appendChild(d);
  });
  cont.scrollLeft = cont.scrollWidth;
}

function abrirCarpeta(id) {
  carpetaActual = id;
  render();
}

// ---------- Acciones ----------
function tocarPictograma(p) {
  frase.push(p);
  renderFrase();
  if (datos.ajustes.hablarAlTocar) hablar(p.nombre, datos.ajustes);
}

function hablarFrase() {
  hablar(frase.map(p => p.nombre).join(' '), datos.ajustes);
}

function alternarTeclado() {
  const campo = $('#texto-libre');
  const visible = campo.classList.toggle('visible');
  $('#btn-teclado').classList.toggle('active', visible);
  if (visible) campo.focus();
}

// ---------- Texto → pictogramas ----------
function todosLosPictogramas() {
  return Object.values(datos.pictogramas).flat();
}

function claves(p) {
  return [...p.nombre.split('/'), ...(p.significados || [])].map(normalizar);
}

function textoAPictogramas(texto) {
  const todos = todosLosPictogramas();
  texto.split(/\s+/).filter(Boolean).forEach(palabra => {
    const w = normalizar(palabra.replace(/[.,;:!?¡¿]/g, ''));
    if (!w) return;
    const p = todos.find(x => claves(x).includes(w));
    frase.push(p || { emoji: '', nombre: palabra });  // sin pictograma: queda como texto
  });
  renderFrase();
}

// ---------- Modo escucha (voz → pictogramas) ----------
function alternarEscucha() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    alert('Este navegador no soporta reconocimiento de voz. Probá con Chrome o Edge.');
    return;
  }
  if (escuchando) { reconocimiento.stop(); return; }

  reconocimiento = new SR();
  reconocimiento.lang = datos.ajustes.idioma || 'es-AR';
  reconocimiento.interimResults = false;
  reconocimiento.onstart = () => { escuchando = true; $('#btn-mic').classList.add('active'); };
  reconocimiento.onend = () => { escuchando = false; $('#btn-mic').classList.remove('active'); };
  reconocimiento.onerror = e => console.warn('Reconocimiento de voz:', e.error);
  reconocimiento.onresult = e => textoAPictogramas(e.results[0][0].transcript);
  reconocimiento.start();
}

// ---------- Mantener el inicio al día con lo que se edita en Ajustes ----------
async function recargarDatos() {
  datos = await cargarDatos();
  if (!datos.pictogramas[carpetaActual]) carpetaActual = 'inicio';
  render();
}
window.addEventListener('pageshow', e => { if (e.persisted && datos) recargarDatos(); }); // botón "atrás"
window.addEventListener('storage', e => { if (e.key === CLAVE) recargarDatos(); });        // otra pestaña
document.addEventListener('visibilitychange', () => { if (!document.hidden && datos) recargarDatos(); });
