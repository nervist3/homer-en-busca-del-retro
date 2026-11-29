// Sonidos sintetizados (provisionales: la música, las voces y la canción de Verity vendrán en archivos)
let ctx, salida, ruidoBase;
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
    ruidoBase = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = ruidoBase.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  ctx.resume();
}
export const estaMudo = () => mudo;
// lo que necesita musica.js para tocar; null hasta el primer toque
export const motor = () => (ctx ? { ctx, salida, ruido: ruidoBase } : null);
export function alternarMudo() {
  mudo = !mudo;
  localStorage.setItem('homer.mudo', mudo ? '1' : '0');
  if (salida) salida.gain.value = mudo ? 0 : 0.5;
}
export function callar(si) { if (ctx) si ? ctx.suspend() : ctx.resume(); }

function envolver(fuente, vol, dur, t) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  fuente.connect(g).connect(salida);
  fuente.start(t);
  fuente.stop(t + dur + 0.02);
}
function tono(de, a, dur, { tipo = 'square', vol = 0.2, en = 0 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + en;
  const o = ctx.createOscillator();
  o.type = tipo;
  o.frequency.setValueAtTime(de, t);
  o.frequency.exponentialRampToValueAtTime(a, t + dur);
  envolver(o, vol, dur, t);
}
function ruido(frecuencia, dur, vol = 0.3, en = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + en;
  const f = ctx.createBufferSource();
  f.buffer = ruidoBase;
  const filtro = ctx.createBiquadFilter();
  filtro.type = 'bandpass';
  filtro.frequency.value = frecuencia;
  f.connect(filtro);
  envolver({ connect: n => filtro.connect(n), start: x => f.start(x), stop: x => f.stop(x) }, vol, dur, t);
}
const melodia = (notas, paso, opciones) => notas.forEach((n, i) => tono(n, n, paso * 1.6, { ...opciones, en: i * paso }));

export const sonidos = {
  salto: () => tono(260, 620, 0.18),
  trampolin: () => { tono(180, 900, 0.35, { tipo: 'triangle', vol: 0.35 }); tono(900, 500, 0.2, { tipo: 'sine', vol: 0.15, en: 0.3 }); },
  trueno: () => { ruido(90, 1.4, 0.7, 0.25); ruido(160, 0.7, 0.4, 0.4); },
  desliz: () => ruido(700, 0.35, 0.35),
  carril: () => ruido(1800, 0.09, 0.15),
  // cada chapa seguida suena un poco más aguda
  chapa: (racha = 0) => { const k = 2 ** (Math.min(racha, 14) / 12); melodia([988 * k, 1319 * k], 0.05, { vol: 0.12 }); },
  aterrizar: () => { ruido(240, 0.12, 0.3); tono(120, 60, 0.1, { tipo: 'sine', vol: 0.2 }); },
  record: () => melodia([784, 988, 1175, 1568, 1175, 1568], 0.1, { tipo: 'triangle', vol: 0.3 }),
  lanzar: () => tono(700, 250, 0.3, { tipo: 'sine', vol: 0.15 }),
  pedo: () => { const f = 80 + Math.random() * 50; tono(f * 1.5, f * 0.6, 0.28, { tipo: 'sawtooth', vol: 0.35 }); ruido(180, 0.2, 0.25, 0.03); },
  monster: () => melodia([220, 330, 440, 660, 880], 0.06, { tipo: 'sawtooth', vol: 0.15 }),
  verity: () => melodia([523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.12, { tipo: 'triangle', vol: 0.3 }),
  choque: () => { ruido(220, 0.5, 0.8); tono(180, 40, 0.6, { tipo: 'sawtooth', vol: 0.3 }); },
  ladrido: () => [0, 0.22].forEach(en => tono(520, 260, 0.12, { tipo: 'sawtooth', vol: 0.25, en })),
  iman: () => melodia([440, 554, 659, 880], 0.07, { tipo: 'triangle', vol: 0.25 }),
  doble: () => melodia([784, 988, 784, 1319], 0.08, { vol: 0.15 }),
  tabla: () => melodia([392, 523, 784], 0.08, { tipo: 'sawtooth', vol: 0.18 }),
  mision: () => melodia([659, 784, 1047, 1319], 0.09, { tipo: 'triangle', vol: 0.28 }),
  zapatos: () => melodia([392, 587, 784, 1175], 0.06, { vol: 0.18 }),
  caja: () => melodia([523, 659, 784, 1047, 784, 1047], 0.07, { tipo: 'triangle', vol: 0.28 }),
  victoria: () => melodia([523, 523, 523, 698, 880, 784, 880, 1047], 0.15, { tipo: 'triangle', vol: 0.3 }),
};
