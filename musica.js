// Música y voces: suenan los archivos que nombra audio/audio.json. Sin grabación de una frase, la lee el navegador.
import { motor, estaMudo, abrirAudio } from './sonido.js';
import { volumenMusica, bordesBucle } from './logica.js';

let pedido = null, puesto = null, ritmo = 1; // puesto: archivo que suena o se está cargando
let ganancia, fuente;
const canciones = {}; // las largas se reproducen sin descomprimirlas enteras: gastan poca memoria
let archivos = {};
const cargados = {};

const lista = fetch('audio/audio.json').then(r => (r.ok ? r.json() : {})).then(j => { archivos = j; arrancar(); }).catch(() => { /* sin archivos propios */ });
// decodifica música y voces de antemano para que no lleguen tarde (después del primer toque)
export async function precargarAudio() {
  await lista;
  // solo los bucles cortos de música se descomprimen; las canciones largas se van leyendo al sonar
  const cortas = Object.values(archivos.musica ?? {}).filter(n => archivos.bucles?.[n]);
  if (motor()) [...cortas, ...Object.values(archivos.voces ?? {})].forEach(leer);
}

async function leer(nombre) {
  cargados[nombre] ??= abrirAudio(`audio/${nombre}`).then(a => a.datos).catch(e => { console.warn(`falta audio/${nombre}: ${e?.message}`); return null; });
  return cargados[nombre];
}

async function arrancar() {
  const m = motor(), archivo = archivos.musica?.[pedido] ?? null;
  if (!m || archivo === puesto) return; // los temas que comparten archivo siguen sin reiniciarse
  puesto = archivo;
  if (fuente?.mediaElement) fuente.mediaElement.pause(); // la canción queda donde iba
  else fuente?.stop();
  fuente = null;
  ganancia?.disconnect();
  ganancia = null;
  if (!archivo) return;
  if (!archivos.bucles?.[archivo]) return seguir(m, archivo);
  const datos = await leer(archivo);
  if (!datos || puesto !== archivo || fuente) return; // mientras cargaba cambió el tema
  ganancia = m.ctx.createGain();
  ganancia.gain.value = volumenMusica(bajada); // el tema puede cambiar mientras alguien habla
  ganancia.connect(m.salida);
  fuente = m.ctx.createBufferSource();
  fuente.buffer = datos;
  fuente.loop = true;
  [fuente.loopStart, fuente.loopEnd] = bordesBucle(datos.duration, archivos.bucles?.[archivo]);
  fuente.playbackRate.value = ritmo;
  fuente.connect(ganancia);
  fuente.start(0, fuente.loopStart);
}
function seguir(m, archivo) {
  const c = canciones[archivo] ??= (() => {
    const audio = Object.assign(new Audio('audio/' + archivo), { loop: true });
    return { audio, nodo: m.ctx.createMediaElementSource(audio) }; // solo se puede crear una vez por canción
  })();
  ganancia = m.ctx.createGain();
  ganancia.gain.value = volumenMusica(bajada);
  ganancia.connect(m.salida);
  fuente = c.nodo;
  fuente.disconnect();
  fuente.connect(ganancia);
  c.audio.playbackRate = ritmo;
  // si el celular no deja sonar todavía, se reintenta con el siguiente toque
  c.audio.play().catch(() => addEventListener('pointerup', () => { if (fuente === c.nodo) c.audio.play().catch(() => {}); }, { once: true }));
}
// tema: 'menu', 'partida1', 'partida2', 'verity' o null para silencio
export function musica(tema, velocidad = 1) {
  // se pide en cada cuadro: si nada cambió no hay nada que hacer (arrancar() tampoco haría nada)
  if (tema === pedido && velocidad === ritmo && (archivos.musica?.[tema] ?? null) === puesto) return;
  pedido = tema;
  ritmo = velocidad;
  if (fuente?.mediaElement) fuente.mediaElement.playbackRate = velocidad;
  else if (fuente) fuente.playbackRate.value = velocidad;
  arrancar();
}

// una sola voz a la vez; mientras alguien habla la música baja
let voz = null; // { prioridad, fuente }
let bajada = false;
function bajarMusica(si) {
  bajada = si;
  const m = motor();
  // baja rápido para que la voz se entienda y vuelve más despacio
  if (m && ganancia) ganancia.gain.setTargetAtTime(volumenMusica(si), m.ctx.currentTime, si ? 0.08 : 0.25);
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
  bajarMusica(true);
  speechSynthesis.speak(frase);
}
export function callarVoz() {
  const anterior = voz;
  voz = null;
  anterior?.fuente?.stop();
  window.speechSynthesis?.cancel();
  bajarMusica(false);
}
