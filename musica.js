// Música y voces. Si audio/audio.json nombra un archivo, suena ese; si no, la versión provisional
// (música compuesta con código y la voz del navegador).
import { motor, estaMudo } from './sonido.js';

// grados en semitonos sobre la nota base; null es silencio. Cada cadena es un compás.
const compas = texto => texto.split(' ').map(n => (n === '.' ? null : Number(n)));
export const TEMAS = {
  menu: { bpm: 92, base: 220, pasos: 8, acordes: [0, -4, 3, -2], bajo: compas('0 . . 0 7 . . .'), melodia: [compas('12 . 15 . 19 . 15 .'), compas('. 17 . 15 . 12 . .')], golpe: compas('1 . . . 1 . . .') },
  urbe: { bpm: 118, base: 220, pasos: 8, acordes: [0, 5, 3, 7], bajo: compas('0 . 0 7 . 0 10 7'), melodia: [compas('12 . 15 12 17 . 15 .'), compas('19 . 17 . 15 12 . 10')], golpe: compas('1 . 2 . 1 . 2 2') },
  puente: { bpm: 126, base: 196, pasos: 8, acordes: [0, 0, 5, 7], bajo: compas('0 0 . 7 0 . 12 7'), melodia: [compas('7 12 . 14 16 . 14 12'), compas('19 . 16 14 . 12 14 .')], golpe: compas('1 2 2 . 1 2 . 2') },
  // aire de gaita: compás de 6/8
  paseo: { bpm: 132, base: 233, pasos: 6, acordes: [0, 5, 7, 0], bajo: compas('0 . 7 12 . 7'), melodia: [compas('12 14 16 19 . 16'), compas('17 16 14 12 . .')], golpe: compas('1 2 2 1 2 1') },
  verity: { bpm: 150, base: 262, pasos: 8, acordes: [0, 7, 9, 5], bajo: compas('0 12 0 12 0 12 7 12'), melodia: [compas('12 16 19 24 19 16 12 16'), compas('24 . 23 19 21 . 19 .')], golpe: compas('1 2 1 2 1 2 1 2') },
};

let pedido = null, sonando = null, ritmo = 1;
let paso = 0, siguiente = 0, ganancia, fuente;
let archivos = {};
const cargados = {};

const lista = fetch('audio/audio.json').then(r => (r.ok ? r.json() : {})).then(j => { archivos = j; }).catch(() => { /* sin archivos propios */ });
// decodifica las voces de antemano para que no lleguen tarde (después del primer toque)
export async function precargarVoces() {
  await lista;
  if (motor()) Object.values(archivos.voces ?? {}).forEach(leer);
}

async function leer(nombre) {
  const { ctx } = motor();
  cargados[nombre] ??= fetch(`audio/${nombre}`).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`falta audio/${nombre}`))))
    .then(datos => ctx.decodeAudioData(datos)).catch(e => { console.warn(e.message); return null; });
  return cargados[nombre];
}

function nota(frecuencia, en, dura, tipo, vol) {
  const { ctx } = motor();
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo;
  o.frequency.value = frecuencia;
  g.gain.setValueAtTime(vol, en);
  g.gain.exponentialRampToValueAtTime(0.001, en + dura);
  o.connect(g).connect(ganancia);
  o.start(en);
  o.stop(en + dura);
}
function percusion(grave, en) {
  const { ctx, ruido } = motor();
  if (grave) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(130, en);
    o.frequency.exponentialRampToValueAtTime(45, en + 0.12);
    g.gain.setValueAtTime(0.9, en);
    g.gain.exponentialRampToValueAtTime(0.001, en + 0.14);
    o.connect(g).connect(ganancia);
    o.start(en);
    o.stop(en + 0.15);
    return;
  }
  const f = ctx.createBufferSource(), filtro = ctx.createBiquadFilter(), g = ctx.createGain();
  f.buffer = ruido;
  filtro.type = 'highpass';
  filtro.frequency.value = 6000;
  g.gain.setValueAtTime(0.25, en);
  g.gain.exponentialRampToValueAtTime(0.001, en + 0.05);
  f.connect(filtro).connect(g).connect(ganancia);
  f.start(en);
  f.stop(en + 0.06);
}

// programa las notas que vienen en las próximas décimas de segundo
function programar() {
  const m = motor();
  if (!m || !sonando || fuente) return;
  const t = TEMAS[sonando];
  const dura = 60 / t.bpm / 2 / ritmo;
  if (siguiente < m.ctx.currentTime) siguiente = m.ctx.currentTime + 0.05;
  while (siguiente < m.ctx.currentTime + 0.2) {
    const i = paso % t.pasos, barra = Math.floor(paso / t.pasos);
    const acorde = t.acordes[barra % t.acordes.length];
    const hz = grado => t.base * 2 ** ((acorde + grado) / 12);
    if (t.bajo[i] !== null) nota(hz(t.bajo[i]) / 2, siguiente, dura * 1.4, 'triangle', 0.5);
    const frase = t.melodia[barra % t.melodia.length];
    if (frase[i] !== null) nota(hz(frase[i]), siguiente, dura * 0.9, 'square', 0.11);
    if (i === 0) for (const g of [0, 4, 7]) nota(hz(g), siguiente, dura * t.pasos * 0.9, 'sine', 0.07);
    if (t.golpe[i] !== null) percusion(t.golpe[i] === 1, siguiente);
    siguiente += dura;
    paso++;
  }
}
setInterval(programar, 40);

async function arrancar() {
  const m = motor();
  if (!m || sonando === pedido) return;
  sonando = pedido;
  paso = 0;
  fuente?.stop();
  fuente = null;
  ganancia?.disconnect();
  ganancia = m.ctx.createGain();
  ganancia.gain.value = 0.35;
  ganancia.connect(m.salida);
  siguiente = 0;
  const archivo = archivos.musica?.[sonando];
  if (!archivo) return;
  const nombre = sonando, datos = await leer(archivo);
  if (!datos || sonando !== nombre) return;
  fuente = m.ctx.createBufferSource();
  fuente.buffer = datos;
  fuente.loop = true;
  ganancia.gain.value = 0.7;
  fuente.connect(ganancia);
  fuente.start();
}
// tema: 'menu', 'urbe', 'puente', 'paseo', 'verity' o null para silencio
export function musica(tema, velocidad = 1) {
  pedido = tema;
  ritmo = velocidad;
  if (fuente) fuente.playbackRate.value = velocidad;
  arrancar();
}

// una sola voz a la vez; mientras alguien habla la música baja
let voz = null; // { prioridad, fuente }
function bajarMusica(si) {
  const m = motor();
  if (m && ganancia) ganancia.gain.setTargetAtTime((fuente ? 0.7 : 0.35) * (si ? 0.4 : 1), m.ctx.currentTime, 0.08);
}
// dice la frase si no hay otra más importante sonando. Devuelve false si se descarta
export function decir(texto, prioridad = 1) {
  if (voz && voz.prioridad >= prioridad) return false;
  callarVoz();
  const mia = voz = { prioridad };
  if (!estaMudo()) sonar(texto, mia);
  else setTimeout(() => { if (voz === mia) voz = null; }, 1500);
  return true;
}
// la grabación si existe; si no, la lee el navegador
async function sonar(texto, mia) {
  const terminar = () => { if (voz === mia) { voz = null; bajarMusica(false); } };
  const m = motor(), archivo = archivos.voces?.[texto];
  if (m && archivo) {
    const datos = await leer(archivo);
    if (voz !== mia) return;
    if (datos) {
      mia.fuente = m.ctx.createBufferSource();
      mia.fuente.buffer = datos;
      mia.fuente.connect(m.salida);
      mia.fuente.onended = terminar;
      bajarMusica(true);
      mia.fuente.start();
      return;
    }
  }
  if (!window.speechSynthesis) return terminar();
  const frase = new SpeechSynthesisUtterance(texto);
  frase.lang = 'es-VE';
  frase.voice = speechSynthesis.getVoices().find(v => v.lang.startsWith('es')) ?? null;
  frase.onend = frase.onerror = terminar;
  speechSynthesis.speak(frase);
}
export function callarVoz() {
  const anterior = voz;
  voz = null;
  anterior?.fuente?.stop();
  window.speechSynthesis?.cancel();
  bajarMusica(false);
}
