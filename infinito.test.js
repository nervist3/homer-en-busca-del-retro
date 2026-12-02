// Modo Infinito (versión 29): velocidad con tope, escenarios en bucle, el Token Pirata y su glitch
import assert from 'node:assert/strict';
import { VEL_MAX, velocidadInfinito, VUELTA, enVuelta, climaInfinito, AMANECE, proximoToken, TOKEN_CADA, HUIDAS, seEscapa, CERCA_TOKEN,
  COMBINADOS, combinadosDe, glitch, GLITCH_CADA, GLITCH_DURA, FESTEJO, INTRO_TOKEN, introToken } from './infinito.js';
import { TOPE, TOPE_TURBO, NIVELES, METROS_POR_NIVEL as N, nivelDe, climaEn, NOCHE_FIJA } from './logica.js';
import { siguienteTramo, CALMA, NOMBRES_TRAMOS, huecoDe, DIFICILES, DUROS_SEGUIDOS, TECHO } from './tramos.js';

const fijo = semilla => () => (semilla = (semilla * 48271) % 2147483647) / 2147483647;

// velocidad: empieza donde quedó la persecución, sube con los metros y las huidas, nunca pasa del tope (ni con Monster)
assert.equal(VEL_MAX, TOPE_TURBO, 'el tope ya demostrado en simular.test.js');
assert.equal(velocidadInfinito(0), TOPE);
assert.ok(velocidadInfinito(1000) > velocidadInfinito(0) && velocidadInfinito(1000, 1) > velocidadInfinito(1000));
for (let extra = 0; extra < 50000; extra += 137) for (const h of [0, 1, 5, 99]) for (const turbo of [1, 1.5]) {
  const v = velocidadInfinito(extra, h, turbo);
  assert.ok(v >= TOPE && v <= VEL_MAX, `${extra} m, ${h} huidas, turbo ${turbo}: ${v}`);
}
assert.equal(velocidadInfinito(4000), VEL_MAX, 'a los 4.000 m ya va al tope');
assert.equal(velocidadInfinito(-50), TOPE);

// escenarios en bucle: Puente → Paseo → Casco → URBE de noche → Puente…
const desde = 9321.5;
assert.equal(enVuelta(5000, undefined), 5000, 'fuera del infinito no cambia nada');
const orden = [0, N, 2 * N, 3 * N, VUELTA, VUELTA + N].map(x => nivelDe(enVuelta(desde + x + 1, desde)));
assert.deepEqual(orden, [1, 2, 3, 4, 1, 2]);
assert.equal(VUELTA, NIVELES.length * N);
// clima: el de la vuelta; URBE es de noche y al volver al Puente amanece poco a poco, no de golpe
assert.deepEqual(climaInfinito(5000, undefined), climaEn(5000));
assert.equal(climaInfinito(desde + NOCHE_FIJA + 300, desde).noche, 1);
assert.equal(climaInfinito(desde + 10, desde).noche, climaEn(10).noche, 'la primera vuelta empieza de día');
let antes = 1;
for (let m = 0; m <= AMANECE; m += 5) {
  const n = climaInfinito(desde + VUELTA + m, desde).noche;
  assert.ok(n <= antes + 1e-9 && antes - n < 0.05, `amanece suave (${m} m: ${n})`);
  antes = n;
}
assert.equal(climaInfinito(desde + VUELTA + AMANECE + 10, desde).noche, climaEn(AMANECE + 10).noche);

// token: cada 2.500-3.000 m; de cada cuatro apariciones, tres huye y la cuarta se deja tocar
for (let s = 1; s < 500; s++) {
  const d = proximoToken(1000, fijo(s));
  assert.ok(d >= 1000 + TOKEN_CADA[0] && d <= 1000 + TOKEN_CADA[1]);
}
assert.equal(HUIDAS, 3);
assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map(seEscapa), [true, true, true, false, true, true, true, false]);
assert.ok(CERCA_TOKEN / VEL_MAX > 0.5, 'decide con tiempo para verlo irse');
assert.ok(FESTEJO >= 4, 'da tiempo a la voz de Bana y a la de Homer');

// combinados: más con los metros, nunca más de la mitad
assert.ok(combinadosDe(0) === 0.2 && combinadosDe(3000) === 0.5 && combinadosDe(1e6) === 0.5);
assert.ok(COMBINADOS.every(n => NOMBRES_TRAMOS.includes(n) && DIFICILES.has(n)));

// el recorrido del infinito como lo arma juego.js (preparar)
function infinito(semilla, km, { huidas = 0 } = {}) {
  const azar = fijo(semilla), inicio = 9000;
  const c = { nivel: 4, tramos: 1, ultimo: '', reservado: undefined, duros: 0, siguiente: inicio + 40, malta: 9500, infinito: inicio, token: proximoToken(inicio, azar) };
  const tokens = [], nombres = [];
  let aparicion = 0;
  while (c.siguiente < inicio + km * 1000) {
    const t = siguienteTramo(c, azar);
    nombres.push(t.nombre);
    for (const o of t.objetos.filter(o => o.clase === 'token')) {
      tokens.push({ ...o, d: c.siguiente + o.d, nombre: t.nombre, toca: !seEscapa(aparicion++) });
      // juego.js lo resuelve al acercarse (a CERCA_TOKEN m) y programa el siguiente desde ahí
      c.token = proximoToken(c.siguiente + o.d - CERCA_TOKEN, azar);
    }
    c.tramos++;
    c.siguiente += t.largo + huecoDe(NIVELES.length, velocidadInfinito(c.siguiente - inicio, huidas));
  }
  return { tokens, nombres, inicio };
}
for (const s of [1, 2, 3, 4]) {
  const { tokens, nombres, inicio } = infinito(s * 7919, 40);
  // siempre en el hueco entre los dos techos de brincoDeTecho, alto: hay que saltar desde el techo
  assert.ok(tokens.every(t => t.nombre === 'brincoDeTecho' && t.y === TECHO + 2.4));
  const huecos = tokens.map((t, i) => t.d - (i ? tokens[i - 1].d : inicio));
  assert.ok(huecos[0] >= TOKEN_CADA[0] && huecos.every(h => h >= TOKEN_CADA[0] - CERCA_TOKEN && h <= TOKEN_CADA[1] + 400), `token cada ${huecos.map(Math.round)}`);
  const primero = tokens.find(t => t.toca).d - inicio;
  assert.ok(primero > 9000 && primero < 12500, `el primero que se deja tocar, a ${Math.round(primero)} m`);
  // sigue habiendo respiro y salen más combinados que en la persecución normal
  let duros = 0;
  for (const n of nombres) { duros = n === 'paseo' ? 0 : duros + DIFICILES.has(n); assert.ok(duros <= DUROS_SEGUIDOS + 1); }
  const parte = nombres.filter(n => COMBINADOS.includes(n)).length / nombres.filter(n => n !== 'oleada').length; // sin contar las oleadas
  assert.ok(parte > 0.35, `combinados: ${Math.round(parte * 100)} %`);
}
// fuera del infinito nunca sale el token
const normal = { nivel: 4, tramos: 1, ultimo: '', reservado: undefined, duros: 0, siguiente: 9000, malta: 99999, token: 0 };
for (let i = 0; i < 400; i++) { assert.ok(siguienteTramo(normal, fijo(i + 1)).objetos.every(o => o.clase !== 'token')); normal.siguiente += 40; }

// glitch: ráfagas cortas y acotadas; con «reducir movimiento» no tiembla ni separa colores
const g = {};
let rafaga = 0, total = 0;
for (let t = 0; t < 60; t += 1 / 60) {
  glitch(t, false, g);
  assert.ok(Math.abs(g.dx) <= 0.12 && Math.abs(g.dy) <= 0.05 && g.separa <= 0.16 && g.pulso > 0 && g.pulso <= 1.3);
  rafaga += g.dx !== 0; total++;
  glitch(t, true, g);
  assert.ok(g.dx === 0 && g.dy === 0 && g.separa === 0 && g.pulso >= 0.6 && g.pulso <= 1);
}
assert.ok(Math.abs(rafaga / total - GLITCH_DURA / GLITCH_CADA) < 0.03, `ráfagas el ${Math.round(rafaga / total * 100)} % del tiempo`);
assert.equal(glitch(0.5, false, g), g, 'sin objetos nuevos');

// arranque con el Token Pirata: 2 a 3 s, empieza pegado a la cámara y sale disparado; suave con «reducir movimiento»
assert.ok(INTRO_TOKEN >= 2 && INTRO_TOKEN <= 3);
assert.equal(introToken(-0.1).activo, false);
assert.equal(introToken(INTRO_TOKEN).activo, false);
const cerca = introToken(INTRO_TOKEN * 0.2, false);
const sale = introToken(INTRO_TOKEN * 0.45, false);
const lejos = introToken(INTRO_TOKEN * 0.95, false);
assert.ok(cerca.activo && cerca.z > 3.5 && cerca.escala > 1 && !cerca.destello);
assert.ok(sale.activo && sale.destello && sale.estela && sale.sacude > 0 && sale.giroY > 0);
assert.ok(lejos.activo && lejos.z < -45 && lejos.escala < 0.6);
// con «reducir movimiento»: sin giro, sin sacudida ni estela, pero se aleja igual
for (let i = 0; i < 20; i++) {
  const c = introToken(INTRO_TOKEN * i / 20, true);
  assert.ok(c.activo && c.giroY === 0 && c.giroZ === 0 && c.sacude === 0 && !c.estela && c.x === 0);
}
assert.ok(introToken(INTRO_TOKEN * 0.95, true).z < -45);
console.log('infinito: todo bien');

// el infinito del menú arranca a velocidad normal, nunca baja y respeta el tope
const { velocidadSolo, VEL_MAX: TOPE_SOLO } = await import('./infinito.js');
const { velocidadDe: deHistoria } = await import('./logica.js');
assert.equal(velocidadSolo(0), deHistoria(0));
for (let m = 100, antes = velocidadSolo(0); m < 20000; m += 100) { const v = velocidadSolo(m); assert.ok(v >= antes - 1e-9 && v <= TOPE_SOLO, `${m}`); antes = v; }
assert.equal(velocidadSolo(1e6), TOPE_SOLO);
console.log('infinito del menú: bien');
