// Bana: qué carril elige mirando por delante y las poses que se suman a su animación. Solo números, sin gráficos.
// Las poses se leen de espaldas, a 26 m y en un celular: todo va exagerado. Comprobar con modelos/pose_bana.py.
import { factorDe, choque } from './marcha.js';

const BLOQUEAN = ['bloque', 'largo', 'movil']; // lo que Bana no puede atravesar (lo demás lo salta)
const BUSETA = 2.6;      // largo de una buseta suelta ('bloque' no trae largo)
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
    const cola = frente - (o.largo || BUSETA) - 1.6;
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

// el lanzamiento sigue a la marca: t va de 0 (la marca pasa por z = -45) a 1 (el objeto cae en ella).
// Hasta SUELTA lo sostiene sobre la cabeza (anticipación); luego lo tira y remata hasta FIN
export const SUELTA = 0.3, FIN = 0.62;
const LANZAR_CARGA = 2.9, LANZAR_ARRIBA = 3.25, LANZAR_REMATE = 3.65; // segundos de bana_lanzar
export function tiroDe(t, s) {
  s.cargar = s.soltar = s.peso = 0;
  s.reloj = LANZAR_CARGA;
  if (!(t >= 0) || t >= FIN) return s;
  if (t < SUELTA) {
    const a = t / SUELTA;
    s.cargar = Math.min(1, a * 3);
    s.peso = Math.min(1, a * 5);
    s.reloj = LANZAR_CARGA + (LANZAR_ARRIBA - LANZAR_CARGA) * Math.min(1, a * 1.5);
  } else {
    const b = (t - SUELTA) / (FIN - SUELTA);
    s.cargar = Math.max(0, 1 - b * 5);
    s.soltar = b < 0.15 ? b / 0.15 : 1 - (b - 0.15) / 0.85;
    s.peso = Math.min(1, (1 - b) * 4);
    s.reloj = LANZAR_ARRIBA + (LANZAR_REMATE - LANZAR_ARRIBA) * Math.min(1, b * 2);
  }
  return s;
}

// Lo que tira en la persecución final: uno (a veces cualquier cosa), un par de cafeteras (queda un carril sin
// nada) o tres en diagonal que cruzan la pista. Todo cae en el piso y se salta. libre(carril, d, margen): que no
// haya otro obstáculo en ese carril a menos de `margen` metros. Si algún tiro no cabe, no tira nada
export const PAR = 0.5, DIAGONAL = 0.8;     // azar por debajo de PAR: uno; de DIAGONAL: par; si no, diagonal
export const PASO_DIAGONAL = 9, MARGEN_TIRO = 12;
// el libre() que usa juego.js: ningún obstáculo (ni uno que se está pasando a ese carril) cerca de d y, con el
// recorrido de ahora, ningún vehículo en marcha que vaya a atravesar lo que caiga ahí (marcha.js)
export function libreEn(objetos, carril, d, margen, recorrido) {
  const nuevo = recorrido === undefined ? null : { clase: 'obstaculo', tipo: 'bajo', carril, d, largo: 0, nace: recorrido };
  return !objetos.some(o => o.clase === 'obstaculo' && !o.fuera && (((o.carril === carril || o.desde === carril)
    && d > o.d - margen && d < o.d + (o.largo || 0) + margen) || (nuevo !== null && choque(o, nuevo))));
}
export function tanda(d, libre, azar = Math.random) {
  const x = azar(), carril = Math.floor(azar() * 3) - 1, lado = azar() < 0.5 ? 1 : -1;
  const tiros = x < PAR ? [{ carril, d }]
    : x < DIAGONAL ? [-1, 0, 1].filter(c => c !== carril).map(c => ({ carril: c, d, cafetera: true }))
    : [-1, 0, 1].map((c, i) => ({ carril: c * lado, d: d + i * PASO_DIAGONAL, cafetera: true }));
  return tiros.every(t => libre(t.carril, t.d, MARGEN_TIRO)) ? tiros : [];
}
// segundos hasta la siguiente tanda: las de varios dan un poco más de aire
export const esperaTiro = (n, azar = Math.random) => 1.1 + azar() + (n > 1 ? 0.5 : 0);

// en la persecución final entra en pánico cuando ya le faltan pocas caritas a Homer
export const panicoDe = (faltan, total) => (faltan <= total - 2 ? 1 : 0);

// [hueso, eje, mirar atrás, saludo, cargar, soltar, pánico, aleteo]: giros que se suman a la animación. Mismos ejes
// que POSE de empanada.js (0 = x, positivo inclina adelante; 1 = y, positivo gira hacia su izquierda; 2 = z, positivo
// ladea a su derecha). Saludo y aleteo se multiplican por el vaivén (-1..1)
export const POSE_BANA = [
  // mirar atrás: se tuerce entero hacia su izquierda hasta dar la cara a Homer; en pánico, gira la cabeza a ver si viene
  ['Spine', 1, 25, 0, 0, 0, 10, 0], ['Spine01', 1, 25, 0, 0, 0, 0, 0], ['Spine02', 1, 25, 0, 0, 0, 15, 0],
  ['neck', 1, 20, 0, 0, 0, 25, 0], ['Head', 1, 35, 0, 0, 0, 45, 12], ['Head', 2, 15, 0, 0, 0, 0, 0],
  // cargar: se echa atrás con el objeto en alto; soltar: latigazo hacia adelante. En pánico, erguido hacia atrás
  ['Spine', 0, -8, 0, -30, 30, -12, 0], ['Spine01', 0, 0, 0, -22, 25, 0, 0], ['Spine02', 0, 0, 0, -15, 18, 0, 0],
  ['Head', 0, 0, 0, -15, 12, -10, 0],
  // la mano que saluda y los brazos que se agitan (encima de la pose fija de BRAZOS)
  ['RightForeArm', 2, 0, 0, 0, 0, 0, 35], ['RightArm', 2, 0, 0, 0, 0, 0, 25],
  ['LeftForeArm', 2, 0, 35, 0, 0, 0, 35], ['LeftArm', 2, 0, 0, 0, 0, 0, 25],
];
// Brazos en una pose fija desde el reposo (A), no sumada: la carrera los mueve tanto que sumando quedaban en
// cualquier lado. capa → [hueso, eje, grados]; se mezcla con la animación según el peso de la capa
export const BRAZOS = {
  // al torcerse hacia su izquierda, el brazo izquierdo es el que queda del lado de Homer: arriba diciendo «chau»
  atras: [['LeftArm', 2, 110], ['LeftArm', 0, 30], ['LeftForeArm', 2, 25], ['RightArm', 2, -25]],
  panico: [['RightArm', 2, -115], ['RightForeArm', 2, -25], ['LeftArm', 2, 115], ['LeftForeArm', 2, 25]], // los dos arriba
};
const GRADOS = Math.PI / 180;
// llena `angulos` (radianes, uno por fila) sin crear nada: se llama en cada cuadro. p: { atras, cargar, soltar, panico }
export function poseBana(angulos, p, vaiven) {
  for (let i = 0; i < POSE_BANA.length; i++) {
    const f = POSE_BANA[i];
    angulos[i] = (p.atras * (f[2] + f[3] * vaiven) + p.cargar * f[4] + p.soltar * f[5] + p.panico * (f[6] + f[7] * vaiven)) * GRADOS;
  }
  return angulos;
}
export const conPose = p => p.atras > 0.001 || p.cargar > 0.001 || p.soltar > 0.001 || p.panico > 0.001;
