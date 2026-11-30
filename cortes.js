// Cortes de carril (fase 5): un vehículo en marcha y sin techo enciende su direccional y se mete al carril de Homer.
// Sin gráficos (se prueba con: node cortes.test.js; que siempre se pueda esquivar lo demuestra simular.test.js)
import { atraviesa, factorDe, hasta, largoDe } from './marcha.js';
import { TOPE_TURBO } from './logica.js';
import { LADEO_BUS } from './ruedas.js';

export const LUZ_SOLA = 0.5;  // segundos parpadeando antes de moverse
export const CRUCE = 0.35;    // lo que tarda en meterse
export const AVISO = 0.95;    // segundos mínimos desde que enciende la luz hasta que puede tocar a Homer (aprobado: 0,8 o más)
export const CERCA = 35, LEJOS = 50; // metros del vehículo en que enciende; más lejos si la velocidad lo pide
export const DESDE = 300;     // metros de carrera sin cortes (calma y pistas)
export const PROB = [0.5, 0.7, 0.85, 1];     // por escenario: de cada vehículo que pasa por la distancia de aviso
export const SEPARA = [350, 260, 180, 130];   // metros mínimos entre un corte y el siguiente
export const COLA = 0.6;      // segundos que el carril de escape sigue libre después de pasar el vehículo
const TOQUE = 0.8;            // desde z = -0.8 (y hasta largo + 0.8) puede tocar a Homer
const peor = velocidad => Math.min(TOPE_TURBO, velocidad * 1.5); // la Monster puede agarrarse justo después del aviso

// metros [mínimos, máximos] del vehículo a los que puede encender la luz, a `velocidad` m/s de la calle
export function ventana(velocidad, f) {
  const justo = peor(velocidad) * f * AVISO + TOQUE;
  return [Math.max(CERCA, justo), Math.max(LEJOS, justo + 10)];
}

export const candidato = o => !o.fuera && o.clase === 'obstaculo' && (o.tipo === 'bloque' || o.tipo === 'carro')
  && o.f !== undefined && o.desde === undefined && !o.corte;

const ocupa = (o, c) => o.carril === c || o.desde === c;
const estorboso = x => !x.fuera && x.clase !== 'chapa' && x.clase !== 'charco';

// ¿puede `o` meterse en el carril `destino`? Es vecino, por el camino no atraviesa nada (vehículos, vallas, rampas,
// huecos, techos ni recogibles que no sean chapas) y al lado del destino queda un carril sin nada hasta que pase
export function permite(objetos, o, destino, recorrido, velocidad) {
  if (Math.abs(destino - o.carril) !== 1) return false;
  const nuevo = { ...o, carril: destino };
  if (objetos.some(x => x !== o && estorboso(x) && ocupa(x, destino) && atraviesa(nuevo, x, recorrido, Math.min(hasta(nuevo), hasta(x))))) return false;
  const fin = o.d + (largoDe(o) + TOQUE) / o.f + peor(velocidad) * COLA;
  return [destino - 1, destino + 1].some(c => Math.abs(c) <= 1 && !objetos.some(x => x !== o && !x.fuera
    && (x.clase === 'obstaculo' || x.clase === 'trampolin') && ocupa(x, c)
    && x.d - TOQUE / factorDe(x) < fin && x.d + ((x.largo || 0) + TOQUE) / factorDe(x) > recorrido));
}

// cambia `o` hacia `destino`: mientras dura la maniobra ocupa los dos carriles (`desde`), como el bus que se cruza
export function iniciar(o, destino) {
  o.corte = { t: 0, desde: o.carril };
  o.desde = o.carril;
  o.carril = destino;
  return o;
}

// e: { recorrido, velocidad, carril (el de Homer ahora), nivel, ultimo (metro del último corte), puede }.
// El carril de destino queda fijado aquí. Devuelve el vehículo que enciende la luz, o undefined
export function buscarCorte(objetos, e, azar = Math.random) {
  const i = Math.min(PROB.length, e.nivel) - 1;
  for (const o of objetos) {
    if (!candidato(o)) continue;
    const falta = (o.d - e.recorrido) * o.f, [min, max] = ventana(e.velocidad, o.f);
    if (falta < min || falta > max) continue;
    o.quiere ??= azar() < PROB[i]; // se decide una sola vez por vehículo
    if (o.quiere && e.puede && e.recorrido >= DESDE && e.recorrido - e.ultimo >= SEPARA[i]
      && permite(objetos, o, e.carril, e.recorrido, e.velocidad)) return iniciar(o, e.carril);
  }
}

// a los `t` segundos de encender: avance de lado (0..1), luz encendida, inclinación y si ya terminó
export function maniobraCorte(t, calma) {
  const k = Math.min(1, Math.max(0, (t - LUZ_SOLA) / CRUCE));
  return { avance: k * k * (3 - 2 * k), luz: k < 1, ladeo: calma ? 0 : 1.5 * LADEO_BUS * Math.sin(Math.PI * k), listo: k === 1 };
}
// suma el tiempo del juego (la pausa no cuenta); al terminar deja libre el carril de antes
export function avanzarCorte(o, dt, calma) {
  const m = maniobraCorte(o.corte.t += dt, calma);
  if (m.listo) delete o.desde;
  return m;
}
