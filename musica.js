// Música y voces: suenan los archivos que nombra audio/audio.json. Sin grabación de una frase, la lee el navegador.
import { motor, estaMudo, abrirAudio } from './sonido.js';
import { volumenMusica, bordesBucle, posicionBucle } from './logica.js';

let pedido = null, puesto = null, ritmo = 1; // puesto: archivo que suena o se está cargando
let sonando = null; // lo único que suena: { archivo, fuente, ganancia, ini, fin, desde, en, ritmo }
const guardados = {}; // segundo por el que iba cada canción
let archivos = {};
const cargados = {};
// Todo suena desde memoria en un bucle de Web Audio: un <audio> con loop dejaba hueco o no volvía a empezar en el celular.
// Las canciones largas se abren a CALIDAD Hz (unos 60 MB la más larga, en vez de 80) y solo queda una abierta.
// shortcut: al volver del menú a la carrera se abre otra vez (menos de un segundo); guardar dos si se nota
const CALIDAD = 32000;
const larga = n => n !== archivos.musica?.verity && Object.values(archivos.musica ?? {}).includes(n);

const lista = fetch('audio/audio.json').then(r => (r.ok ? r.json() : {})).then(j => { archivos = j; arrancar(); }).catch(() => { /* sin archivos propios */ });
// decodifica Verity y las voces de antemano para que no lleguen tarde (después del primer toque)
export async function precargarAudio() {
  await lista;
  if (!motor()) return;
  [archivos.musica?.verity, ...Object.values(archivos.voces ?? {})].forEach(n => n && leer(n));
  // las de partida solo se descargan: quedan en la caché del navegador para abrirlas rápido
  for (const t of ['partida1', 'partida2']) fetch(`audio/${archivos.musica?.[t]}`).then(r => r.arrayBuffer()).catch(() => {});
}

async function leer(nombre) {
  if (larga(nombre)) for (const n in cargados) if (n !== nombre && larga(n)) delete cargados[n];
  // si falla (sin red), se vuelve a intentar la próxima vez que se pida
  cargados[nombre] ??= abrirAudio(`audio/${nombre}`, undefined, larga(nombre) ? new OfflineAudioContext(2, 1, CALIDAD) : undefined)
    .then(a => a.datos).catch(e => { delete cargados[nombre]; console.warn(`falta audio/${nombre}: ${e?.message}`); return null; });
  return cargados[nombre];
}

const posicion = (s, ahora) => posicionBucle(s.desde, ahora - s.en, s.ritmo, s.ini, s.fin);
function parar(m) {
  const s = sonando;
  if (!s) return;
  sonando = null;
  guardados[s.archivo] = posicion(s, m.ctx.currentTime);
  s.fuente.stop();
  s.ganancia.disconnect();
}
async function arrancar() {
  const m = motor(), archivo = archivos.musica?.[pedido] ?? null;
  if (!m || archivo === puesto) return; // los temas que comparten archivo siguen sin reiniciarse
  puesto = archivo;
  parar(m);
  if (!archivo) return;
  const datos = await leer(archivo);
  if (!datos || puesto !== archivo || sonando) return; // mientras cargaba cambió el tema
  const [ini, hasta] = bordesBucle(datos.duration, archivos.bucles?.[archivo]), fin = hasta || datos.duration;
  // la canción sigue donde iba; la de Verity siempre empieza por su entrada
  const desde = archivo === archivos.musica.verity ? ini : guardados[archivo] ?? ini;
  const ganancia = m.ctx.createGain();
  ganancia.gain.value = volumenMusica(bajada); // el tema puede cambiar mientras alguien habla
  ganancia.connect(m.salida);
  const fuente = m.ctx.createBufferSource();
  Object.assign(fuente, { buffer: datos, loop: true, loopStart: ini, loopEnd: fin });
  fuente.playbackRate.value = ritmo;
  fuente.connect(ganancia);
  fuente.start(0, desde);
  sonando = { archivo, fuente, ganancia, ini, fin, desde, en: m.ctx.currentTime, ritmo };
}
// lo que suena ahora (para probar)
export const estadoMusica = () => sonando && { pedido, archivo: sonando.archivo, posicion: posicion(sonando, motor().ctx.currentTime), ini: sonando.ini, fin: sonando.fin, ritmo: sonando.ritmo, loop: sonando.fuente.loop, dura: sonando.fuente.buffer.duration };
// tema: 'menu', 'partida1', 'partida2', 'verity' o null para silencio
export function musica(tema, velocidad = 1) {
  // se pide en cada cuadro: si nada cambió no hay nada que hacer (arrancar() tampoco haría nada)
  if (tema === pedido && velocidad === ritmo && (archivos.musica?.[tema] ?? null) === puesto) return;
  pedido = tema;
  if (sonando && velocidad !== ritmo) {
    const ahora = motor().ctx.currentTime;
    Object.assign(sonando, { desde: posicion(sonando, ahora), en: ahora, ritmo: velocidad });
    sonando.fuente.playbackRate.value = velocidad;
  }
  ritmo = velocidad;
  arrancar();
}

// una sola voz a la vez; mientras alguien habla la música baja
let voz = null; // { prioridad, fuente }
let bajada = false;
function bajarMusica(si) {
  bajada = si;
  const m = motor();
  // baja rápido para que la voz se entienda y vuelve más despacio
  if (m && sonando) sonando.ganancia.gain.setTargetAtTime(volumenMusica(si), m.ctx.currentTime, si ? 0.08 : 0.25);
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
