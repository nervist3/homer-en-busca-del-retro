// Dificultad justa (versión 28): siempre hay un camino a la velocidad real, con REACCION segundos entre gestos
import assert from 'node:assert/strict';
import { pasable, REACCION } from './simular.js';
import { tramo, NOMBRES_TRAMOS, siguienteTramo, huecoDe, HUECO, CARRO, TECHO, TECHO_CAVA, CALMA, disponibles, MALTA_DESDE, EVENTOS_CARRERA, PRIMER_EVENTO } from './tramos.js';
import { velocidadDe, velocidadReal, nivelDe, NIVELES, METROS_POR_NIVEL as N, TOPE, TOPE_TURBO, climaEn, NOCHE_FIJA } from './logica.js';
import { tanda, esperaTiro, libreEn, TIRA_DESDE } from './bana.js';
import { VEL_MAX, velocidadInfinito, proximoToken } from './infinito.js';
import { CRUCE_BUS } from './ruedas.js';
import { ponerEnMarcha, censo, MARCHA, ACERCA, reaccion, REACCION_VISTA, ALTO_SUELTO, ALTO_CARRO, FACTOR_MOVIL, conModelo } from './marcha.js';
import { buscarCorte, permite, iniciar, candidato, ventana as ventanaCorte } from './cortes.js';

const fijo = semilla => () => (semilla = (semilla * 48271) % 2147483647) / 2147483647;
const ob = (tipo, carril, d, largo = 0) => ({ clase: 'obstaculo', tipo, carril, d, largo });
const constante = v => () => v;
const FINAL = NIVELES.length * N;

// el simulador sabe perder
assert.ok(REACCION >= 0.25);
assert.ok(pasable([ob('bajo', 0, 30)], { velocidad: constante(TOPE_TURBO) }).paso);
assert.ok(!pasable([-1, 0, 1].map(c => ob('bloque', c, 30)), { velocidad: constante(14) }).paso, 'muro');
assert.ok(pasable([ob('bloque', 0, 30), ob('bloque', 1, 30)], { velocidad: constante(TOPE_TURBO) }).paso, 'se cambia a tiempo');
// de un lado al otro en 0,2 s: hacen falta dos gestos seguidos, más rápido que REACCION
const vaiven = [ob('bloque', 0, 30), ob('bloque', 1, 30), ob('bloque', -1, 34), ob('bloque', 0, 34)];
assert.ok(!pasable(vaiven, { velocidad: constante(20) }).paso && pasable(vaiven, { velocidad: constante(20), reaccion: 0.05 }).paso, 'cuenta la reacción');

// un recorrido como el de juego.js: tramo tras tramo con su hueco; con `marcha`, esa parte del tráfico en marcha
function armar(nombres, nivel, v, azar, marcha) {
  const objetos = [], estado = {};
  let d = 30, reservado;
  for (const n of nombres) {
    const t = tramo(nivel, azar, reservado, n, 9);
    if (marcha) ponerEnMarcha(t, estado, azar, marcha);
    reservado = t.reservado;
    for (const o of t.objetos) objetos.push({ ...o, d: d + o.d });
    d += t.largo + huecoDe(nivel, v);
  }
  return objetos;
}

// las combinaciones nuevas: saltar y en seguida rodar. Con la bajada rápida hay margen; sin ella, en URBE solo
// sirve un salto tardío y justo, y con la Monster no se puede
const ventana = (nombre, v, sinBajada) => {
  let cuadros = 0;
  for (let c = 0; c < 120; c++) if (pasable(armar([nombre], 4, v, fijo(3)), { velocidad: constante(v), primero: [c, 'arriba'], sinBajada }).paso) cuadros++;
  return cuadros / 60;
};
for (const n of ['saltaYrueda', 'saltaRuedaSalta']) {
  assert.ok(disponibles(2).every(x => x !== n), `${n} no sale en el Puente`);
  const con = ventana(n, 26.5, false), sin = ventana(n, 26.5, true);
  assert.ok(con >= 0.5 && sin <= 0.07, `${n}: ventana ${con} s con bajada y ${sin} s sin ella`);
  assert.ok(pasable(armar([n], 4, TOPE_TURBO, fijo(3)), { velocidad: constante(TOPE_TURBO) }).paso);
}
assert.ok(!pasable(armar(['saltaRuedaSalta'], 4, TOPE_TURBO, fijo(3)), { velocidad: constante(TOPE_TURBO), sinBajada: true }).paso, 'con la Monster obliga');
console.log('bajada rápida: todo bien');

// todos los pares de tramos seguidos (camino que recorre cada par una vez), con el hueco más corto (URBE)
// a la velocidad tope y con la Monster
function todosLosPares(n) {
  const siguientes = Array.from({ length: n }, (_, a) => [...Array(n).keys()].filter(b => b !== a));
  const pila = [0], camino = [];
  while (pila.length) { const v = pila.at(-1); if (siguientes[v].length) pila.push(siguientes[v].pop()); else camino.push(pila.pop()); }
  return camino.reverse().map(i => NOMBRES_TRAMOS[i]);
}
const pares = todosLosPares(NOMBRES_TRAMOS.length);
assert.equal(pares.length, NOMBRES_TRAMOS.length * (NOMBRES_TRAMOS.length - 1) + 1);
for (const [v, semilla] of [[TOPE, 11], [TOPE_TURBO, 12]]) {
  const r = pasable(armar(pares, 4, v, fijo(semilla)), { velocidad: constante(v) });
  assert.ok(r.paso, `pares a ${v} m/s: cerrado en ${r.en} m`);
}
console.log(`pares de tramos: todo bien (${pares.length - 1} pares a ${TOPE} y ${TOPE_TURBO} m/s)`);

// eventos (versión 78): salen en la carrera, rotan por escenario, ninguno en la persecución y la ráfaga deja un carril
{
  const vistos = [];
  for (let semilla = 1; semilla <= 20; semilla++) {
    const azar = fijo(semilla), c = { nivel: 1, tramos: 0, ultimo: '', reservado: undefined, duros: 0, siguiente: CALMA, malta: MALTA_DESDE, evento: PRIMER_EVENTO };
    let antes = -Infinity;
    while (c.siguiente < FINAL + 1000) {
      const inicio = c.siguiente;
      c.nivel = Math.min(NIVELES.length, nivelDe(inicio));
      const t = siguienteTramo(c, azar);
      if (t.evento) {
        assert.ok(EVENTOS_CARRERA[c.nivel].includes(t.evento) && inicio < FINAL - 200 && inicio - antes >= 700, `${t.evento} en ${inicio}`);
        antes = inicio;
        vistos.push(t.evento);
        assert.ok(pasable(t.objetos.map(o => ({ ...o, d: o.d + 20 })), { velocidad: constante(TOPE_TURBO), dt: 1 / 20 }).paso, `${t.evento} cerrado`);
        for (const d of new Set(t.objetos.filter(o => o.tipo === 'bajo').map(o => o.d)))
          assert.equal(t.objetos.filter(o => o.tipo === 'bajo' && o.d === d).length, 2, 'la ráfaga siempre deja un carril');
      }
      c.tramos++;
      c.siguiente += t.largo + huecoDe(c.nivel, 24);
    }
  }
  const porCarrera = vistos.length / 20;
  assert.ok(['lluvia', 'lluviaTecho', 'rafaga'].every(e => vistos.includes(e)) && porCarrera >= 6 && porCarrera <= 12, `${porCarrera} eventos por carrera`);
  console.log(`eventos: todo bien (${porCarrera.toFixed(1)} por carrera hasta Bana)`);
}

// carreras enteras como en juego.js: velocidad real, tramos de siguienteTramo y, desde la persecución final,
// lo que tira Bana (uno, par o diagonal). Cada tanda se ve venir: aparece 44 m antes de caer
// además, los cortes de carril como en juego.js, contra un Homer que cambia de carril al azar. paso() devuelve
// true mientras hay uno en marcha (Bana espera)
function cortador(semilla, nivelEn) {
  const azar = fijo(semilla), cortes = [];
  let carril = 0, cambia = 0, ultimo = -Infinity;
  const paso = (rec, lista, velocidad) => {
    if (rec >= cambia) { carril = Math.max(-1, Math.min(1, carril + (azar() < 0.5 ? -1 : 1))); cambia = rec + velocidad * (0.5 + 2 * azar()); }
    const o = buscarCorte(lista, { recorrido: rec, velocidad, carril, nivel: nivelEn(rec), ultimo, puede: true }, azar);
    if (o) { o.rLuz = ultimo = rec; cortes.push(o); }
    return rec - ultimo < velocidad * 0.85;
  };
  return { paso, cortes };
}
function recorrido(semilla, turbo = 1, desde = 0, hasta = FINAL + 1500, proporcion = MARCHA) {
  const azar = fijo(semilla), objetos = [];
  const c = { nivel: 1, tramos: 0, ultimo: '', reservado: undefined, duros: 0, siguiente: desde + CALMA, malta: MALTA_DESDE, proporcion, evento: desde + PRIMER_EVENTO };
  while (c.siguiente < hasta + 100) {
    const visto = Math.max(0, c.siguiente - 95), v = velocidadReal(visto, turbo); // preparar() lo arma 95 m antes
    c.nivel = Math.min(NIVELES.length, nivelDe(visto));
    const t = siguienteTramo(c, azar), inicio = c.siguiente;
    for (const o of t.objetos) if (o.clase === 'obstaculo' || o.clase === 'trampolin') objetos.push({ ...o, d: inicio + o.d });
    c.tramos++;
    c.siguiente = inicio + t.largo + huecoDe(c.nivel, v);
  }
  return objetos;
}
function carrera(semilla, turbo = 1, desde = 0, hasta = FINAL + 1500, proporcion = MARCHA, dt, cortes) {
  const azar = fijo(semilla + 1), objetos = recorrido(semilla, turbo, desde, hasta, proporcion);
  let tiro = 1.5, tandas = 0;
  const tiros = (rec, lista, meter) => {
    if (cortes?.paso(rec, lista, velocidadReal(rec, turbo))) return;
    if (rec < TIRA_DESDE || (tiro -= dt ?? 1 / 60) > 0) return;
    const t = tanda(rec + 44, (carril, d, margen) => libreEn(lista, carril, d, margen, rec), azar);
    for (const x of t) meter({ clase: 'obstaculo', tipo: 'bajo', largo: 0, ...x });
    if (t.length) { tiro = esperaTiro(t.length, azar, rec < FINAL ? nivelDe(rec) : undefined); tandas += t.length > 1; }
  };
  const r = pasable(objetos, { velocidad: m => velocidadReal(m, turbo), desde, hasta, tiros, dt });
  return { ...r, tandas, censo: censo(objetos) };
}
for (const s of [1, 2, 3]) {
  const r = carrera(s * 7919);
  assert.ok(r.paso, `carrera ${s}: cerrada en ${r.en} m`);
  assert.ok(r.tandas >= 5, 'Bana tira pares y diagonales'); // con los tramos largos de la fase 11 una carrera da justo 5
}
for (const s of [4, 5]) { // persecución final con la Monster puesta todo el rato
  const r = carrera(s * 104729, 1.5, FINAL - 200);
  assert.ok(r.paso, `persecución con Monster ${s}: cerrada en ${r.en} m`);
}
console.log('carreras enteras: todo bien');

// Modo Infinito (versión 29): la velocidad sube hasta VEL_MAX y ahí se queda. Es el tope porque a esa velocidad
// todo se puede pasar también con cuadros largos (el juego nunca avanza más de 0,05 s por cuadro), el bus que
// cambia de carril termina su maniobra con dos reacciones de margen, y por encima se acaba el camino
assert.equal(VEL_MAX, TOPE_TURBO, 'los pares de arriba ya se probaron a esta velocidad');
for (const [fps, semilla] of [[30, 13], [20, 14]]) {
  const r = pasable(armar(pares, 4, VEL_MAX, fijo(semilla)), { velocidad: constante(VEL_MAX), dt: 1 / fps });
  assert.ok(r.paso, `pares a ${VEL_MAX} m/s y ${fps} cuadros por segundo: cerrado en ${r.en} m`);
}
assert.ok(-CRUCE_BUS[1] / VEL_MAX >= 2 * REACCION, 'el bus ya está en su carril con tiempo');
assert.ok(!pasable(armar(pares, 4, 46, fijo(11)), { velocidad: constante(46) }).paso, 'a 46 m/s ya no siempre hay camino');
// carreras infinitas como en juego.js: escenarios en bucle con la dificultad del último, más combinados, el token
// (brincoDeTecho) cada 2.500-3.000 m y Bana tirando todo el rato; con las huidas al máximo y con la Monster
function carreraInfinita(semilla, km, huidas, turbo, proporcion = MARCHA, dt, cortes) {
  const azar = fijo(semilla), objetos = [], inicio = FINAL + 700, hasta = inicio + km * 1000;
  const velocidad = m => velocidadInfinito(m - inicio, huidas, turbo);
  const c = { nivel: NIVELES.length, tramos: 1, ultimo: '', reservado: undefined, duros: 0, siguiente: inicio + 40, malta: inicio + 500, infinito: inicio, token: proximoToken(inicio, azar), proporcion, evento: inicio + PRIMER_EVENTO };
  let brincos = 0;
  while (c.siguiente < hasta + 100) {
    const t = siguienteTramo(c, azar);
    if (t.objetos.some(o => o.clase === 'token')) { brincos++; c.token = proximoToken(c.siguiente, azar); }
    for (const o of t.objetos) if (o.clase === 'obstaculo' || o.clase === 'trampolin') objetos.push({ ...o, d: c.siguiente + o.d });
    c.tramos++;
    c.siguiente += t.largo + huecoDe(NIVELES.length, velocidad(Math.max(inicio, c.siguiente - 95)));
  }
  let tiro = 2.5;
  const tiros = (rec, lista, meter) => {
    if (cortes?.paso(rec, lista, velocidad(rec))) return;
    if ((tiro -= cortes ? dt : 1 / 60) > 0) return;
    const t = tanda(rec + 44, (carril, d, margen) => libreEn(lista, carril, d, margen, rec), azar);
    for (const x of t) meter({ clase: 'obstaculo', tipo: 'bajo', largo: 0, ...x });
    if (t.length) tiro = esperaTiro(t.length, azar);
  };
  return { ...pasable(objetos, { velocidad, desde: inicio, hasta, tiros, dt }), brincos, censo: censo(objetos) };
}
for (const [s, huidas, turbo] of [[6, 0, 1], [7, 3, 1], [8, 0, 1.5]]) {
  const r = carreraInfinita(s * 15485863, 6.5, huidas, turbo);
  assert.ok(r.paso, `infinito ${s}: cerrado en ${r.en} m`);
  assert.ok(r.brincos >= 2, 'con sus tokens');
}
console.log(`modo infinito: todo bien (tope ${VEL_MAX} m/s, a 60, 30 y 20 cuadros por segundo)`);

// Tráfico en marcha. Las carreras y el infinito de arriba ya llevan oleadas y la proporción MARCHA. ¿Sigue habiendo camino? Un vehículo en marcha llega a Homer en el mismo
// metro que quieto, así que el simulador (que ve todo de antemano) solo prueba el camino; el tiempo para verlo
// venir lo declara marcha.js: VISIBLE metros / (velocidad × factor), nunca menos de REACCION_VISTA
for (const f of Object.values(ACERCA)) assert.ok(reaccion(f, VEL_MAX) >= REACCION_VISTA);
const enMarcha = n => `${Math.round(100 * n.sinTechoEnMarcha / n.sinTecho)} % de ${n.sinTecho} sin techo`;
const censo1 = carrera(7919).censo;
assert.ok(censo1.sinTechoEnMarcha / censo1.sinTecho > 0.8, 'casi todo lo suelto se mueve');
for (const [v, semilla] of [[TOPE, 21], [TOPE_TURBO, 22]]) {
  const objetos = armar(pares, 4, v, fijo(semilla), 0.7), r = pasable(objetos, { velocidad: constante(v) });
  assert.ok(r.paso, `pares con 0,7 en marcha a ${v} m/s: cerrado en ${r.en} m`);
}
for (const [fps, semilla] of [[30, 23], [20, 24]]) {
  const r = pasable(armar(pares, 4, VEL_MAX, fijo(semilla), 0.7), { velocidad: constante(VEL_MAX), dt: 1 / fps });
  assert.ok(r.paso, `pares con 0,7 en marcha a ${VEL_MAX} m/s y ${fps} cuadros por segundo: cerrado en ${r.en} m`);
}
const al70 = [];
for (const s of [1, 2, 3]) {
  const r = carrera(s * 7919, 1, 0, FINAL + 1500, 0.7);
  assert.ok(r.paso, `carrera ${s} con 0,7 en marcha: cerrada en ${r.en} m`);
  al70.push(enMarcha(r.censo));
}
assert.ok(carrera(5 * 104729, 1.5, FINAL - 200, FINAL + 1500, 0.7).paso, 'persecución con Monster y 0,7 en marcha');
for (const [s, huidas, turbo, dt] of [[6, 0, 1], [8, 0, 1.5], [9, 3, 1.5, 1 / 20]]) {
  const r = carreraInfinita(s * 15485863, 6, huidas, turbo, 0.7, dt);
  assert.ok(r.paso, `infinito ${s} con 0,7 en marcha: cerrado en ${r.en} m`);
}
console.log(`tráfico en marcha: (${al70.join(', ')}) y sigue habiendo camino en pares, carreras, persecución con Monster e infinito a ${VEL_MAX} m/s y 20 cuadros por segundo`);

// Cortes de carril (fase 5). 1) Cada corte permitido en todos los pares de tramos, uno por uno, encendido lo más
// lejos y lo más justo: Homer está en el carril invadido, tarda REACCION en moverse y sigue vivo 25 m después de
// que pase. A velocidad constante y agarrando la Monster justo al encenderse, a 60, 30 y 20 cuadros por segundo
function forzados(v, despues, dt, semilla) {
  const objetos = armar(pares, 4, despues, fijo(semilla), 0.7);
  let probados = 0;
  for (const o of objetos.filter(candidato)) for (const destino of [o.carril - 1, o.carril + 1]) {
    if (Math.abs(destino) > 1) continue;
    const [min, max] = ventanaCorte(v, o.f);
    for (const falta of [max - 0.01, min + 0.01]) {
      const rec = o.d - falta / o.f, cerca = objetos.filter(x => x.d > rec - 60 && x.d < o.d + 120);
      if (!permite(cerca, o, destino, rec, v)) continue;
      const correr = lista => pasable(lista, { velocidad: constante(despues), desde: rec, hasta: o.d + 25, inicio: destino, dt });
      const cortado = { ...iniciar({ ...o }, destino), rLuz: rec };
      const r = correr(cerca.map(x => (x === o ? cortado : x)));
      // si ni sin el corte se podía arrancar ahí (debajo de algo de ese carril), no es un caso posible
      if (!r.paso && !correr(cerca).paso) continue;
      assert.ok(r.paso, `corte sin salida a ${v}→${despues} m/s, dt ${dt}: ${o.tipo} en ${o.d} al carril ${destino}, cerrado en ${r.en} m`);
      probados++;
    }
  }
  return probados;
}
let probados = 0;
for (const [v, despues] of [[14, 14], [19, 19], [24, 24], [28, 28], [32, 32], [38, 38], [21, 31.5], [26, 38]])
  for (const fps of [60, 30, 20]) probados += forzados(v, despues, 1 / fps, 31 + v);
assert.ok(probados > 300, `solo ${probados} cortes probados`);
// el corte sí amenaza: quien no llega a reaccionar, choca
const solo = { ...iniciar(ob('bloque', 1, 60), 0), f: 1.5 };
solo.rLuz = 60 - ventanaCorte(36, 1.5)[0] / 1.5;
const frente = reaccion => pasable([solo], { velocidad: constante(36), desde: solo.rLuz, hasta: 70, inicio: 0, reaccion }).paso;
assert.ok(frente(REACCION) && !frente(2));
console.log(`cortes forzados: todo bien (${probados} casos de 14 a 38 m/s, a 60, 30 y 20 cuadros por segundo, también agarrando la Monster)`);

// 2) carreras enteras e infinito con los cortes puestos
let hechos = 0;
for (const [s, dt] of [[1, 1 / 60], [2, 1 / 30], [3, 1 / 20]]) {
  const c = cortador(s * 31, m => Math.min(NIVELES.length, nivelDe(m)));
  const r = carrera(s * 7919, 1, 0, FINAL + 1500, MARCHA, dt, c);
  assert.ok(r.paso, `carrera ${s} con cortes: cerrada en ${r.en} m`);
  hechos += c.cortes.length;
}
const monster = cortador(77, () => 4);
assert.ok(carrera(4 * 104729, 1.5, FINAL - 200, FINAL + 1500, MARCHA, 1 / 20, monster).paso, 'persecución con Monster y cortes');
hechos += monster.cortes.length;
for (const [s, huidas, turbo, dt, p] of [[6, 0, 1, 1 / 60, MARCHA], [8, 0, 1.5, 1 / 30, MARCHA], [9, 3, 1.5, 1 / 20, 0.7]]) {
  const c = cortador(s * 53, () => 4), r = carreraInfinita(s * 15485863, 6, huidas, turbo, p, dt, c);
  assert.ok(r.paso, `infinito ${s} con cortes: cerrado en ${r.en} m`);
  hechos += c.cortes.length;
}
assert.ok(hechos > 40, `solo ${hechos} cortes en carrera`);
console.log(`carreras con cortes: todo bien (${hechos} cortes)`);

// Versión 38: mucho tráfico, hay que cambiarse de carril y saltar sin parar no sirve
const vel = m => velocidadReal(m, 1);
const segundos = m => { let s = 0; for (let x = 0; x < m; x++) s += 1 / vel(x); return s; };
for (const v of [14, 19, 24, 32, 38]) for (const fps of [60, 30, 20]) {
  const solo = { ...ob('bloque', 0, 60), f: 1.7 }, correr = (o, mas) => pasable([o], { velocidad: constante(v), hasta: 90, dt: 1 / fps, ...mas });
  for (const y of ['arriba', 'abajo']) assert.ok(!correr(solo, { bot: s => (s.piso ? y : null) }).paso);
  assert.ok(!correr(solo, { sinCambiar: true }).paso, 'una buseta no se salta');
  assert.ok(!correr(ob('largo', 0, 60, 20), { sinCambiar: true }).paso, 'ni un bus largo sin rampa');
}
let minuto = 0;
while (segundos(minuto) < 60) minuto += 10;
const partes = [['minuto 1', 0, minuto], ...NIVELES.map((n, i) => [n, i * N, (i + 1) * N])];
const medido = partes.map(() => ({ marcha: 0, cambios: 0 }));
let sinVer = 0;
const semillas = Array.from({ length: 8 }, (_, i) => (i + 1) * 7919);
for (const s of semillas) {
  const objetos = recorrido(s);
  partes.forEach(([, a, b], i) => {
    const min = (segundos(b) - segundos(a)) / 60;
    const moviles = objetos.filter(o => o.clase === 'obstaculo' && o.f && o.d >= a && o.d < b);
    medido[i].marcha += moviles.length / min / semillas.length;
    if (!i) {
      const d = moviles.map(o => o.d).sort((x, y) => x - y);
      for (let k = 1; k < d.length; k++) sinVer = Math.max(sinVer, segundos(d[k]) - segundos(d[k - 1]));
    }
    const r = pasable(objetos.filter(o => o.d >= a && o.d < b + 30), { velocidad: vel, desde: Math.max(0, a - 20), hasta: b, dt: 1 / 30, contar: true });
    assert.ok(r.paso);
    medido[i].cambios += r.cambios / min / semillas.length;
  });
}
console.log(medido.map((t, i) => `${partes[i][0]}: ${t.marcha.toFixed(0)} en marcha y ${t.cambios.toFixed(1)} cambios obligados por minuto`).join(' · '));
console.log(`primer minuto: como mucho ${sinVer.toFixed(1)} s entre un vehículo en marcha y el siguiente`);
assert.ok(medido[0].marcha >= 20 && medido.slice(1).every((t, i, a) => t.marcha >= (i ? a[i - 1].marcha : 20)), 'cada vez más tráfico');
assert.ok(sinVer <= 7.5, `primer minuto: ${sinVer.toFixed(1)} s sin ver uno`);
assert.ok(medido[0].cambios >= 12 && medido[0].cambios <= 20, 'primer minuto: un cambio cada 3-5 s');
assert.ok(medido.slice(1).every(t => t.cambios >= 16 && t.cambios <= 40), 'después, uno cada 1,5-3,7 s');
const azarBot = fijo(99);
const bots = { quieto: { bot: () => null }, 'que solo salta': { bot: s => (s.piso ? 'arriba' : null) },
  'que salta y se agacha': { bot: s => (s.piso && s.desliz <= 0 ? (azarBot() < 0.5 ? 'arriba' : 'abajo') : null) },
  'perfecto sin cambiar de carril': { sinCambiar: true } };
for (const [nombre, opciones] of Object.entries(bots)) {
  const aguanta = Array.from({ length: 40 }, (_, i) => Math.max(0, pasable(recorrido((i + 1) * 104729), { velocidad: vel, hasta: FINAL, ...opciones }).t - segundos(CALMA))).sort((a, b) => a - b);
  const media = aguanta.reduce((a, b) => a + b) / aguanta.length;
  assert.ok(media <= 30 && aguanta[36] <= 40, `${nombre} aguanta ${media.toFixed(1)} s`);
  console.log(`bot ${nombre}: ${media.toFixed(1)} s de media tras la calma (9 de cada 10, menos de ${aguanta[36].toFixed(1)} s)`);
}

// caer encima de cualquier vehículo nunca mata: se apoya, corre por el techo y baja al acabarse (versión 53)
{
  const quieto = () => null; // sin ningún gesto: lo que pase lo decide solo la caída
  const casos = [['carro', ALTO_CARRO, ob('carro', 0, 1, CARRO)], ...ALTO_SUELTO.map((alto, modelo) => [`suelto ${modelo}`, alto, conModelo(ob('bloque', 0, 1), modelo)]),
    ['bus largo', TECHO, ob('largo', 0, 1, 14)], ['bus en marcha', TECHO, { ...ob('movil', 0, 1, 14), f: FACTOR_MOVIL }], ['cava', TECHO_CAVA, { ...ob('largo', 0, 1, 14), alto: TECHO_CAVA }]];
  for (const [nombre, alto, o] of casos) for (const v of [16, TOPE_TURBO]) for (const fps of [60, 30, 20]) for (const f of [o.f, o.tipo === 'bloque' ? ACERCA.camioneta : o.tipo === 'carro' ? ACERCA.carro : o.f]) {
    const objeto = { ...o, f }, opciones = { velocidad: constante(v), hasta: 60, dt: 1 / fps, bot: quieto };
    assert.ok(pasable([objeto], { ...opciones, altura: alto + 0.5 }).paso, `cayendo sobre ${nombre} a ${v} m/s, ${fps} cuadros`);
    assert.ok(!pasable([{ ...objeto, d: 30 }], opciones).paso, `${nombre} desde la calle sigue chocando`);
  }
}

// el carro, ahora más largo, se sigue pudiendo saltar sin cambiarse, quieto o en marcha, a cualquier velocidad
for (let v = 14; v <= TOPE_TURBO; v++) for (const fps of [60, 30, 20]) for (const f of [undefined, ACERCA.carro])
  assert.ok(pasable([{ ...ob('carro', 0, 60, CARRO), f }], { velocidad: constante(v), hasta: 90, dt: 1 / fps, sinCambiar: true }).paso, `carro a ${v} m/s`);

// lo que tira Bana: siempre cabe un camino y nunca encima de otro obstáculo de su carril
for (let s = 1; s <= 3000; s++) {
  const azar = fijo(s), t = tanda(100, () => true, azar);
  assert.ok([1, 2, 3].includes(t.length));
  if (t.length === 2) assert.ok(t[0].d === t[1].d && t[0].carril !== t[1].carril, 'par: deja un carril');
  if (t.length === 3) assert.ok(new Set(t.map(x => x.carril)).size === 3 && t.every((x, i) => i === 0 || Math.abs(x.carril - t[i - 1].carril) === 1 && x.d > t[i - 1].d), 'diagonal');
  assert.equal(tanda(100, (carril) => carril !== 0, fijo(s)).every(x => x.carril !== 0), true, 'si no cabe, no tira');
}
assert.ok(!libreEn([ob('alto', 1, 110)], 1, 100, 12) && libreEn([ob('alto', 1, 110)], 0, 100, 12) && libreEn([ob('alto', 1, 130)], 1, 100, 12));

// el primer escenario: nunca por debajo de la curva original, su hueco y la noche del ciclo
for (let m = 0; m < N; m += 7) {
  const v = velocidadDe(m);
  assert.ok(v >= 14 + Math.min(5, m / 300), `${m} m`);
  assert.equal(huecoDe(1, v), Math.max(12, v * HUECO[0]));
  assert.equal(climaEn(m).noche, climaEn(m).rayos);
}
assert.equal(climaEn(NOCHE_FIJA + 200).noche, 1, 'URBE es de noche');
assert.equal(climaEn(FINAL + 900).noche, 1, 'y la persecución también');

// tiempos estimados para llegar a cada escenario (sin Monster ni ventaja)
let t = 0;
const llegadas = [];
for (let m = 0, k = 1; m <= FINAL; m += 1) {
  if (m === k * N) { llegadas.push(`${k < NIVELES.length ? NIVELES[k] : 'Bana'} ${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')}`); k++; }
  t += 1 / velocidadDe(m);
}
assert.equal(llegadas.length, NIVELES.length);
console.log(`tiempos: ${llegadas.join(' · ')}`);
console.log('simular: todo bien');
