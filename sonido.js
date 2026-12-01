// Efectos: grabaciones de audio/sfx (créditos allí)
import { SFX, tonoChapa, variarTono } from './logica.js';

let ctx, salida;
let mudo = localStorage.getItem('homer.mudo') === '1';

// los celulares solo dejan sonar si se activa dentro de un toque
export function activar() {
  if (!ctx) {
    const Contexto = window.AudioContext || window.webkitAudioContext;
    if (!Contexto) return;
    ctx = new Contexto();
    salida = ctx.createGain();
    salida.gain.value = mudo ? 0 : 0.5;
    salida.connect(ctx.destination);
    Object.keys(SFX).forEach(decodificar);
  }
  ctx.resume();
}
export const estaMudo = () => mudo;
// lo que necesita musica.js para tocar; null hasta el primer toque
export const motor = () => (ctx ? { ctx, salida } : null);
export function alternarMudo() {
  mudo = !mudo;
  localStorage.setItem('homer.mudo', mudo ? '1' : '0');
  if (salida) salida.gain.value = mudo ? 0 : 0.5;
}
export function callar(si) { if (ctx) si ? ctx.suspend() : ctx.resume(); }

const bajar = ruta => fetch(ruta).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`falta ${ruta}`))));
// Safari de iPhone anterior a iOS 18.4 puede no abrir OGG: se usa el .mp3 del mismo nombre
export async function abrirAudio(ruta, descarga = bajar(ruta), lector = ctx) {
  try {
    return { formato: ruta.split('.').pop(), datos: await lector.decodeAudioData(await descarga) };
  } catch (e) {
    if (!ruta.endsWith('.ogg')) throw e;
    return abrirAudio(ruta.replace(/ogg$/, 'mp3'), undefined, lector);
  }
}
// se descargan al abrir el juego y se decodifican con el primer toque, para que no lleguen tarde
const descargas = Object.fromEntries(Object.keys(SFX).map(n => [n, bajar(`audio/sfx/${n}.ogg`).catch(() => null)]));
const muestras = {};
async function decodificar(nombre) {
  try { muestras[nombre] = await abrirAudio(`audio/sfx/${nombre}.ogg`, descargas[nombre]); }
  catch (e) { console.warn(`sin sonido ${nombre}: ${e?.message}`); }
}
export const sfxCargados = () => Object.fromEntries(Object.keys(SFX).map(n => [n, muestras[n]?.formato ?? null]));
function efecto(nombre, velocidad = 1, en = 0) {
  const m = muestras[nombre];
  if (!ctx || !m) return;
  const f = ctx.createBufferSource(), g = ctx.createGain();
  f.buffer = m.datos;
  f.playbackRate.value = velocidad;
  g.gain.value = SFX[nombre];
  f.connect(g).connect(salida);
  f.start(ctx.currentTime + en);
}

let pie = 0;
export const sonidos = {
  salto: () => efecto('jump', variarTono()),
  desliz: () => efecto('slide', variarTono()),
  carril: () => efecto('lane_switch', variarTono()),
  aterrizar: () => efecto('land', variarTono()),
  paso: () => efecto(`paso${1 + (pie ^= 1)}`, variarTono()), // alterna los dos pies
  chapa: (racha = 0) => efecto('chapa_pickup', tonoChapa(racha)),
  poder: () => efecto('powerup_pickup'),
  corneta: () => efecto('car_horn'), // un vehículo se te atraviesa
  avisoCafetera: () => efecto('cafetera_warning'),
  golpeCafetera: () => efecto('cafetera_impact'),
  tropiezo: () => efecto('stumble'),
  choque: () => efecto('crash'),
  trampolin: () => efecto('trampolin'),
  trueno: () => efecto('trueno', 1, 0.25), // llega un instante después del relámpago
  record: () => efecto('record'),
  lanzar: () => efecto('lanzar', variarTono()),
  ladrido: () => [0, 0.22].forEach(en => efecto('ladrido', variarTono(), en)),
  mision: () => efecto('mision'),
  victoria: () => efecto('victoria'),
  // el Token Pirata se teletransporta: el del poder muy grave y un barrido agudo (sin grabaciones nuevas)
  teletransporte: () => { efecto('powerup_pickup', 0.55); efecto('lane_switch', 1.7, 0.06); },
};
