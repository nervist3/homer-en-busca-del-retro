// Modo Infinito: después de atrapar a Bana la carrera sigue sin fin buscando el Token Pirata. Sin gráficos
// (se prueba con: node infinito.test.js; que siempre se pueda pasar lo demuestra simular.test.js)
import { NIVELES, METROS_POR_NIVEL, TOPE, TOPE_TURBO, climaEn } from './logica.js';

export const FESTEJO = 6; // segundos de celebración (Bana se rinde, Homer festeja con los perros) antes del infinito

// Velocidad: sigue desde la de la persecución (TOPE) y sube 1 m/s cada SUBE_CADA metros y con cada huida del
// token, hasta VEL_MAX. Tope técnico: a 36 m/s simular.test.js pasa todos los pares de tramos a 60, 30 y 20
// cuadros por segundo (el juego nunca da pasos de más de 0,05 s) y carreras infinitas con lo que tira Bana;
// a 46 m/s ya hay pares sin camino. Con la Monster tampoco se pasa de aquí
export const VEL_MAX = TOPE_TURBO;
export const SUBE_CADA = 500;
export const velocidadInfinito = (extra, huidas = 0, turbo = 1) =>
  Math.min(VEL_MAX, (TOPE + Math.max(0, extra) / SUBE_CADA + huidas) * turbo);

// Los escenarios se encadenan sin fin: cada VUELTA metros vuelve a empezar por el Puente
export const VUELTA = NIVELES.length * METROS_POR_NIVEL;
// metros «de la carrera normal» que tocan (escenario y clima); desde: metro en que empezó el infinito
export const enVuelta = (recorrido, desde) => (desde === undefined ? recorrido : (recorrido - desde) % VUELTA);
// URBE de noche no se aclara de golpe al volver al Puente: amanece en lo que dura el túnel
export const AMANECE = 150;
export function climaInfinito(recorrido, desde) {
  const v = enVuelta(recorrido, desde), c = climaEn(v);
  if (desde !== undefined && recorrido - desde >= VUELTA) c.noche = Math.max(c.noche, 1 - Math.min(1, v / AMANECE));
  return c;
}

// Token Pirata: aparece cada 2.500-3.000 m del infinito, flotando sobre el hueco entre dos techos de
// «brincoDeTecho» (solo se toca saltando desde el techo). Al llegar a CERCA_TOKEN metros decide: de cada
// HUIDAS + 1 apariciones, las HUIDAS primeras se teletransporta (audio meme, +1 al multiplicador y +1 m/s) y
// la última se deja tocar (la primera vez, a unos 11 km del infinito). Si esa se deja pasar, vuelve a huir tres veces.
// Tocarlo, que se escape o que se quede atrás programa el siguiente
export const TOKEN_CADA = [2500, 3000];
export const proximoToken = (metros, azar = Math.random) => metros + TOKEN_CADA[0] + azar() * (TOKEN_CADA[1] - TOKEN_CADA[0]);
export const HUIDAS = 3;
export const CERCA_TOKEN = 30;
export const seEscapa = aparicion => aparicion % (HUIDAS + 1) < HUIDAS; // aparicion: 0 la primera
export const ALTO_TOKEN = 2.4; // sobre el techo

// los tramos combinados (bus que cambia de carril, saltar y rodar, avalanchas…) salen cada vez más:
// del 20 % al empezar al 50 % a los 3.000 m, sin quitar el respiro de siempre
export const COMBINADOS = ['intruso', 'saltaRuedaSalta', 'avalancha', 'dobleContravia', 'saltaYrueda', 'embudo', 'serpiente', 'callejero'];
export const combinadosDe = extra => Math.min(0.5, 0.2 + Math.max(0, extra) / 10000);

// Efecto glitch del token: ráfagas cortas de temblor y colores separados; con «reducir movimiento» solo late suave.
// s se reescribe (sin objetos nuevos en cada cuadro): { dx, dy, separa, pulso }
export const GLITCH_CADA = 0.9, GLITCH_DURA = 0.14;
const ruido = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }; // de 0 a 1, fijo para cada n
export function glitch(t, calma, s) {
  s.pulso = 0.8 + 0.2 * Math.sin(t * (calma ? 1.5 : 6));
  s.dx = s.dy = 0;
  s.separa = calma ? 0 : 0.03;
  if (calma || t % GLITCH_CADA >= GLITCH_DURA) return s;
  const k = Math.floor(t / 0.035); // salta varias veces dentro de una ráfaga
  s.dx = (ruido(k) - 0.5) * 0.24;
  s.dy = (ruido(k + 7) - 0.5) * 0.1;
  s.separa = 0.06 + ruido(k + 3) * 0.1;
  s.pulso = 1.3;
  return s;
}
