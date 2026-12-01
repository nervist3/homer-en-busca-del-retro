// Bana: qué carril elige mirando por delante, qué lanza y cuánto pesa cada uno de sus clips. Solo números, sin gráficos.
// Los clips son de modelos/bana/bana_cascadeur.glb (se rehacen y comprueban con modelos/v2/sprint_bana.py y ver_bana.py).
import { factorDe, largoDe, choque } from './marcha.js';
import { METROS_POR_NIVEL } from './logica.js';

const BLOQUEAN = ['bloque', 'largo', 'movil']; // lo que Bana no puede atravesar (lo demás lo salta)
const CUERPO = 1.5;      // lo que ocupa Bana por detrás de su z
export const PASEO = 4;  // segundos en un carril libre antes de cambiarse por gusto
export const MARGEN = 4; // si todos están ocupados, solo se cambia si el otro deja esto más de espacio

// ¿un vehículo largo al que se sube por su rampa? Bana sube por ella como Homer
function subible(o, objetos) {
  if (o.tipo !== 'largo') return false;
  for (const r of objetos) if (r.tipo === 'rampa' && r.carril === o.carril && Math.abs(r.d + r.largo - o.d) < 0.1) return true;
  return false;
}
function marcar(peligro, carril, falta) {
  if (carril !== undefined && falta < peligro[carril + 1]) peligro[carril + 1] = falta;
}
// llena peligro[carril + 1] con los metros que faltan para que un vehículo alcance a Bana en ese carril
// (0: ya lo tiene encima; Infinity: libre en `vista` metros). zBana: su z en la escena (negativa).
// El que cambia de carril ocupa los dos; el que viene en contra cuenta como más cerca
export function peligros(objetos, recorrido, zBana, vista, peligro) {
  peligro[0] = peligro[1] = peligro[2] = Infinity;
  for (const o of objetos) {
    if (o.fuera || o.clase !== 'obstaculo' || !BLOQUEAN.includes(o.tipo)) continue;
    const f = factorDe(o);
    const frente = (recorrido - o.d) * f + 0.8;             // la trompa, del lado de Homer
    const cola = frente - largoDe(o) - 1.6;
    if (cola > zBana + CUERPO) continue;                     // ya le pasó
    const falta = Math.max(0, zBana - frente) / f;
    if (falta > vista || subible(o, objetos)) continue;
    marcar(peligro, o.carril, falta);
    marcar(peligro, o.desde, falta);
  }
  return peligro;
}

// el carril al que va Bana. Se queda en el suyo mientras esté libre (sin cambios nerviosos); si se le viene
// algo, va al libre más cercano (empate: el del centro, o al azar). Si no hay ninguno libre, al que deja más
// espacio. quieto: segundos sin cambiarse; pasado PASEO, a veces se cambia a otro libre por gusto.
// vista: metros que cuentan para decidir; peligro puede mirar MIRA_PASEO más allá: de paseo solo va a un carril
// libre también ahí, y entre dos libres prefiere ese (así no se cambia y se arrepiente en el cuadro siguiente)
export const MIRA_PASEO = 12;
export function elegirCarril(peligro, actual, quieto, azar = Math.random, vista = Infinity) {
  const libre = c => peligro[c + 1] >= vista, despejado = c => peligro[c + 1] === Infinity;
  if (libre(actual)) {
    if (quieto < PASEO || azar() > 0.02) return actual;
    const otro = actual === 0 ? (azar() < 0.5 ? -1 : 1) : 0; // de paseo, solo al vecino
    return despejado(otro) ? otro : actual;
  }
  let mejor = actual;
  for (const c of [-1, 0, 1]) {
    if (c === actual) continue;
    if (libre(c)) {
      if (!libre(mejor)) mejor = c;
      else {
        const lejos = despejado(c) - despejado(mejor), d = Math.abs(c - actual) - Math.abs(mejor - actual);
        if (lejos > 0 || (lejos === 0 && (d < 0 || (d === 0 && (c === 0 || (mejor !== 0 && azar() < 0.5)))))) mejor = c;
      }
    } else if (!libre(mejor) && peligro[c + 1] > peligro[mejor + 1] + (mejor === actual ? MARGEN : 0)) mejor = c;
  }
  return mejor;
}

// lo que Bana no esquiva de lado: lo salta, o pasa deslizando bajo la valla
const SE_SALTA = ['bajo', 'hueco', 'perro', 'carro'];
export const CAE_TIRO = -15; // z donde cae lo que él tira ('bajo'): más allá todavía va por el aire
const entre0y1 = v => Math.max(0, Math.min(1, v));
// cuánto lleva del salto y del deslizamiento (0 a 1) según lo que le pasa por encima o por debajo. Mira la pieza en
// escena (m.position: su frente; se extiende `largo` hacia -z y avanza hacia +z) en su carril y en al que va
export function acrobacia(objetos, zBana, x, xMeta, velocidad, s) {
  s.salto = s.desliz = 0;
  const antes = Math.max(3.5, velocidad * 0.22);
  for (const o of objetos) {
    const bajo = o.tipo === 'alto';
    if (o.fuera || o.clase !== 'obstaculo' || !(bajo || SE_SALTA.includes(o.tipo))) continue;
    const p = o.m.position;
    if (Math.abs(p.x - x) > 1.2 && Math.abs(p.x - xMeta) > 1.2) continue;
    if (o.tipo === 'bajo' && p.z < CAE_TIRO) continue;
    // d: metros que la pieza ya avanzó desde que llegó a sus pies. Deslizando va echado: el cuerpo llega 3 m atrás
    const d = p.z - zBana, largo = o.largo || 0, despues = bajo ? 3.2 : 2.5;
    if (d < -antes || d > largo + despues) continue;
    if (bajo) s.desliz = Math.max(s.desliz, Math.min(entre0y1((d + antes) / 1.5), entre0y1((largo + despues - d) / 0.8)));
    else s.salto = Math.max(s.salto, d < 0 ? Math.sin((1 + d / antes) * Math.PI / 2) : d <= largo ? 1 : Math.cos((d - largo) / despues * Math.PI / 2));
  }
  s.salto *= 1 - s.desliz;
  return s;
}

// el lanzamiento sigue a la marca: t va de 0 (la marca pasa por z = -45) a 1 (el objeto cae en ella).
// Hasta SUELTA lo sostiene sobre la cabeza (anticipación); luego lo tira y remata hasta FIN
export const SUELTA = 0.3, FIN = 0.62;
const TIRO_SUELTA = 16 / 30, TIRO_DURA = 1; // segundos de Throw_Cafetera: cuándo suelta y cuánto dura
export function tiroDe(t, s) {
  s.peso = s.reloj = 0;
  if (!(t >= 0) || t >= FIN) return s;
  if (t < SUELTA) {
    const a = t / SUELTA;
    s.peso = Math.min(1, a * 5);
    s.reloj = TIRO_SUELTA * a;
  } else {
    const b = (t - SUELTA) / (FIN - SUELTA);
    s.peso = Math.min(1, (1 - b) * 4);
    s.reloj = TIRO_SUELTA + (TIRO_DURA - TIRO_SUELTA) * b;
  }
  return s;
}

// Lo que tira en la persecución final: uno (a veces cualquier cosa), un par de cafeteras (queda un carril sin
// nada) o tres en diagonal que cruzan la pista. Todo cae en el piso y se salta. libre(carril, d, margen): que no
// haya otro obstáculo en ese carril a menos de `margen` metros. Si algún tiro no cabe, no tira nada
export const PAR = 0.5, DIAGONAL = 0.8;     // azar por debajo de PAR: uno; de DIAGONAL: par; si no, diagonal
export const PASO_DIAGONAL = 9, MARGEN_TIRO = 14, MARGEN_BARRERA = 23; // junto a una valla que se pasa agachado hace falta más aire (saltar y luego deslizar)
// el libre() que usa juego.js: ningún obstáculo (ni uno que se está pasando a ese carril) cerca de d y, con el
// recorrido de ahora, ningún vehículo en marcha que vaya a atravesar lo que caiga ahí (marcha.js)
export function libreEn(objetos, carril, d, margen, recorrido) {
  const nuevo = recorrido === undefined ? null : { clase: 'obstaculo', tipo: 'bajo', carril, d, largo: 0, nace: recorrido };
  return !objetos.some(o => o.clase === 'obstaculo' && !o.fuera && (((o.carril === carril || o.desde === carril)
    && Math.abs(d - o.d - Math.max(0, Math.min(d - o.d, o.largo || 0))) < (o.tipo === 'alto' ? Math.max(margen, MARGEN_BARRERA) : margen)) || (nuevo !== null && choque(o, nuevo))));
}
export function tanda(d, libre, azar = Math.random) {
  const x = azar(), carril = Math.floor(azar() * 3) - 1, lado = azar() < 0.5 ? 1 : -1;
  const tiros = x < PAR ? [{ carril, d }]
    : x < DIAGONAL ? [-1, 0, 1].filter(c => c !== carril).map(c => ({ carril: c, d, cafetera: true }))
    : [-1, 0, 1].map((c, i) => ({ carril: c * lado, d: d + i * PASO_DIAGONAL, cafetera: true }));
  return tiros.every(t => libre(t.carril, t.d, MARGEN_TIRO)) ? tiros : [];
}
// Bana ya tira desde el segundo escenario (en el Puente, solo si Homer tropieza): [segundos de espera, lo que
// varían] por escenario antes de la persecución
export const TIRA_DESDE = METROS_POR_NIVEL;
export const ESPERA_ANTES = { 2: [5, 2], 3: [3.8, 1.7], 4: [3, 1.5] };
// durante un evento (versión 81) Bana no tira: la lluvia va sin obstáculos y la ráfaga ya trae su carril limpio.
// zona: { d, largo } del tramo del evento; cuenta todo lo que podría caer en una tanda lanzada hacia d
export const enEvento = (d, zona) => !!zona && d < zona.d + zona.largo + MARGEN_TIRO && d + 2 * PASO_DIAGONAL > zona.d - MARGEN_TIRO;
// segundos hasta la siguiente tanda: las de varios dan un poco más de aire. Sin `nivel`: persecución e infinito
export function esperaTiro(n, azar = Math.random, nivel) {
  const [base, mas] = ESPERA_ANTES[nivel] ?? [0.85, 0.85];
  return base + mas * azar() + (n > 1 ? 0.45 : 0);
}

// en la persecución final entra en pánico cuando ya le faltan pocas caritas a Homer
export const panicoDe = (faltan, total) => (faltan <= total - 2 ? 1 : 0);

// Las caritas que suelta en la persecución (versión 80), según cuántas faltan: quieta, alta (hay que saltar,
// la marca un arco de chapas) o en zigzag entre dos carriles. La primera siempre es la fácil
export const patronCarita = faltan => ['zigzag', 'alta', 'zigzag', 'alta'][faltan - 1] ?? 'quieta';
export const CARITA_ALTA = 2.9, CARITA_QUIETA = 18; // altura de la alta; metros en que la del zigzag ya no se mueve
// carril (con decimales) de la del zigzag cuando le faltan `falta` metros: acaba en el suyo
export function zigzag(carril, falta) {
  const otro = carril === 0 ? 1 : 0;
  return carril + (otro - carril) * Math.abs(Math.sin(Math.max(0, falta - CARITA_QUIETA) * Math.PI / 16));
}

// ---------- mezcla de sus clips ----------
export const ZANCADA = 20 / 30; // segundos de una zancada de Run_Base; Run_Taunt y Panic_Run traen dos
export const CAMBIO_DURA = 16 / 30, FUNDIDO = 0.08; // Lane_Switch_L/R y lo que tarda en entrar y salir
// en qué parte de la zancada empieza cada cambio de carril (avanza al ritmo de la carrera: al salir, ya coinciden)
export const FASE_CAMBIO = { izq: 0, der: 0.5 };
export const acercar = (peso, meta, dt) => peso + Math.max(-dt / FUNDIDO, Math.min(dt / FUNDIDO, meta - peso));
// reparte el cuerpo entre los clips (suman 1): el cambio de carril manda; del resto, el pánico y luego mirar atrás
export function pesosBana(atras, panico, izq, der, s) {
  const cambio = izq + der, parte = cambio > 1 ? 1 / cambio : 1, resto = Math.max(0, 1 - cambio);
  const p = Math.min(1, panico), a = Math.min(atras, 1 - p);
  s.izq = izq * parte;
  s.der = der * parte;
  s.panico = resto * p;
  s.burla = resto * a;
  s.correr = resto * (1 - p - a);
  return s;
}
