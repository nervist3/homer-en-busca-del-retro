// Un jugador simulado con reflejos limitados: demuestra que un recorrido se puede pasar a la velocidad de verdad.
// Solo lo usan las pruebas. Sigue el mismo orden que paso() en juego.js: mover hacia el carril, apoyarse en
// rampas y techos, saltar y caer, deslizarse y por último lo que se cruza en el piso. Sin poderes ni tabla 67:
// un tropiezo de costado cuenta como perder, y el trampolín se esquiva o se salta (no se usa)
import { choca, cruza, ANCHO, SEGUIR, IMPULSO, BAJADA, DESLIZ, restoDesliz, volar, seApoya } from './logica.js';
import { contacto } from './tramos.js';
import { factorDe, techoSuelto } from './marcha.js';
import { maniobraCorte } from './cortes.js';

export const REACCION = 0.25; // segundos mínimos entre dos gestos (cambiar de carril, saltar, deslizarse)
const SOLIDOS = ['rampa', 'largo', 'movil'];
const DT = 1 / 60;

// estado: carril, x, y, vy, en el piso, lo que queda de deslizarse y cuadros que faltan para el siguiente gesto
function avanzar(s, gesto, cerca, espera, sinBajada, dt) {
  let { c, x, y, vy, piso, desliz } = s, salta = false;
  if (gesto) {
    if (gesto === 'izq') c--;
    else if (gesto === 'der') c++;
    else if (gesto === 'arriba') salta = true;
    else { if (!piso) { if (sinBajada) return null; vy = BAJADA; } desliz = DESLIZ; }
  }
  x += (c * ANCHO - x) * Math.min(1, dt * SEGUIR);
  let suelo = 0;
  for (let vuelta = 0; vuelta < 2; vuelta++) for (const o of cerca) {
    if (!o.solido || (o.tipo === 'rampa') !== (vuelta === 0) || Math.abs(o.carril * ANCHO - x) > 1.1) continue;
    const r = contacto(o, o.z, o.antes, Math.max(y, suelo));
    if (!r) continue;
    if (r.apoyo === undefined) return null; // de frente o de costado
    suelo = Math.max(suelo, r.apoyo);
  }
  for (const o of cerca) { // encima de un vehículo suelto o un carro se corre
    const techo = o.solido ? 0 : techoSuelto(o);
    if (techo && cruza(o.antes, o.z, o.largo) && Math.abs((o.x ?? o.carril * ANCHO) - x) <= 1.1 && seApoya(techo, Math.max(y, suelo))) suelo = Math.max(suelo, techo);
  }
  if (salta && piso) { vy = IMPULSO; piso = false; desliz = 0; }
  [y, vy] = volar(y, vy, dt);
  if (y <= suelo) { y = suelo; vy = 0; piso = true; } else if (y > suelo + 0.05) piso = false;
  desliz = restoDesliz(desliz, piso, dt);
  for (const o of cerca) {
    if (o.solido || !cruza(o.antes, o.z, o.largo) || Math.abs((o.x ?? o.carril * ANCHO) - x) > 1.1) continue;
    if (o.clase === 'trampolin' ? y < 0.7 : choca(o.tipo, y, desliz > 0, techoSuelto(o))) return null;
  }
  return { c, x, y, vy, piso, desliz, espera: gesto ? espera : Math.max(0, s.espera - 1) };
}
// estados casi iguales se juntan (se queda uno de verdad, el que puede actuar antes): solo se pierden caminos
const clave = (s, dt) => (((((s.c + 1) * 64 + Math.round(s.x * 10) + 30) * 128 + Math.round(s.y * 20)) * 128 + Math.round(s.vy * 2) + 60) * 2 + (s.piso ? 1 : 0)) * 64 + Math.round(s.desliz / dt);

// objetos: { clase, tipo, carril, d, largo } con d en metros de la carrera. velocidad(metros) en m/s.
// tiros(metros, objetos, meter): opcional, se llama cada cuadro; meter(o) añade un obstáculo (lo que tira Bana).
// primero: [cuadro, gesto] obliga a quedarse quieto hasta ese cuadro y hacer ahí ese gesto (para medir ventanas).
// dt: duración de un cuadro (el juego nunca da pasos de más de 0,05 s, ni a 20 cuadros por segundo).
// inicio: carril en que arranca Homer (su primera reacción cuenta desde ahí). Un vehículo con `corte` (cortes.js)
// se mete de lado desde el metro `rLuz`; tiros también puede empezar cortes en los objetos que recibe.
// bot(estado): el único gesto que se le permite en cada cuadro (así se mide cuánto aguanta quien solo salta);
// sinCambiar: puede saltar y deslizarse con toda la puntería que quiera, pero nunca cambia de carril;
// contar: además devuelve en `cambios` los mínimos cambios de carril con que se puede pasar (los obligados).
// altura: Homer arranca en el aire a esa altura, cayendo.
// Devuelve { paso: true, t } o { paso: false, en: metros donde ya no quedaba camino, t: segundos aguantados }
export function pasable(objetos, { velocidad, desde = 0, hasta, reaccion = REACCION, sinBajada = false, tiros, primero, inicio, dt = DT, bot, sinCambiar = false, contar = false, altura = 0 } = {}) {
  // copias propias, ordenadas por d: cada cuadro solo se miran las que están cerca
  const lista = objetos.filter(o => o.clase === 'obstaculo' || o.clase === 'trampolin')
    .map(o => ({ ...o, solido: SOLIDOS.includes(o.tipo), f: factorDe(o) })).sort((a, b) => a.d - b.d);
  const meter = o => { const n = { ...o, solido: false, f: 1 }, i = lista.findIndex(x => x.d > n.d); lista.splice(i < 0 ? lista.length : i, 0, n); };
  hasta ??= Math.max(...lista.map(o => o.d + (o.largo || 0))) + 4;
  const espera = Math.round(reaccion / dt) - 1;
  const c0 = inicio ?? 0, arranque = { c: c0, x: c0 * ANCHO, y: altura, vy: 0, piso: !altura, desliz: 0, espera: inicio === undefined ? 0 : espera, n: 0 };
  let estados = new Map([[0, arranque]]), rec = desde, ini = 0, t = 0;
  const cerca = [];
  for (let cuadro = 0; rec < hasta; cuadro++) {
    const antes = rec;
    rec += velocidad(rec) * dt;
    t += dt;
    tiros?.(rec, lista, meter);
    while (ini < lista.length && lista[ini].d + (lista[ini].largo || 0) + 4 < antes) ini++;
    for (let i = ini; i < lista.length && lista[i].d < rec + 90; i++) {
      const o = lista[i];
      if (!o.corte) continue;
      if (rec >= o.rLuz) o.t = (o.t ?? 0) + dt;
      o.x = (o.corte.desde + (o.carril - o.corte.desde) * maniobraCorte(o.t ?? 0).avance) * ANCHO;
    }
    cerca.length = 0;
    for (let i = ini; i < lista.length && lista[i].d < rec + 4; i++) {
      const o = lista[i];
      o.z = (rec - o.d) * o.f;
      o.antes = (antes - o.d) * o.f;
      if (o.z > -4 && o.z - (o.largo || 0) < 4) cerca.push(o);
    }
    const nuevos = new Map();
    for (const s of estados.values()) {
      const gestos = primero && cuadro <= primero[0] ? [cuadro === primero[0] ? primero[1] : null]
        : bot ? [bot(s)] : s.espera > 0 ? [null] : [null, ...(s.c > -1 && !sinCambiar ? ['izq'] : []), ...(s.c < 1 && !sinCambiar ? ['der'] : []), ...(s.piso ? ['arriba'] : []), 'abajo'];
      for (const g of gestos) {
        const n = avanzar(s, g, cerca, espera, sinBajada, dt);
        if (!n) continue;
        const k = clave(n, dt), otro = nuevos.get(k);
        n.n = s.n + (g === 'izq' || g === 'der');
        if (!otro || (contar && n.n !== otro.n ? n.n < otro.n : n.espera < otro.espera)) nuevos.set(k, n);
      }
    }
    if (!nuevos.size) return { paso: false, en: Math.round(rec * 10) / 10, t };
    estados = nuevos;
  }
  return { paso: true, t, cambios: Math.min(...[...estados.values()].map(s => s.n)) };
}
