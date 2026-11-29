import assert from 'node:assert/strict';
import { tramo, contacto, NOMBRES_TRAMOS, disponibles, TECHO, RAMPA } from './tramos.js';

// contacto con vehículos y rampas
const bus = { tipo: 'largo', largo: 18 }, rampa = { tipo: 'rampa', largo: RAMPA };
assert.equal(contacto(bus, -3, -3.5, 0), null);
assert.equal(contacto(bus, -0.4, -0.7, 0), 'frente');
assert.equal(contacto(bus, 5, 4.7, 0), 'lado');
assert.deepEqual(contacto(bus, 5, 4.7, TECHO), { apoyo: TECHO });
assert.equal(contacto(bus, 19, 18.6, 0), null, 'ya pasó');
assert.deepEqual(contacto(rampa, 0, -0.3, 0), { apoyo: 0 });
assert.deepEqual(contacto(rampa, 3, 2.7, 1.0), { apoyo: TECHO / 2 });
// subiendo nunca choca, ni despacio ni a la velocidad más alta (cuadros de hasta 2 unidades)
for (const salto of [0.1, 0.3, 0.9, 1.4, 1.8, 2]) for (let inicio = -2.4; inicio < -0.6; inicio += 0.05) {
  let y = 0;
  for (let f = inicio; f < 20; f += salto) {
    let suelo = 0;
    for (const [o, frente] of [[rampa, f], [bus, f - RAMPA]]) {
      const c = contacto(o, frente, frente - salto, Math.max(y, suelo));
      if (c === null) continue;
      assert.ok(c.apoyo !== undefined, `choque subiendo en ${f} con pasos de ${salto}`);
      suelo = Math.max(suelo, c.apoyo);
    }
    y = suelo;
  }
  assert.equal(y, TECHO);
}

// el recorrido siempre se puede pasar: simula qué carriles se pueden ocupar cada pocos metros
function probar(secuencia) {
  const solidos = [];
  let d = 0, reservado;
  for (const [nivel, nombre] of secuencia) {
    const t = tramo(nivel, Math.random, reservado, nombre);
    reservado = t.reservado;
    const conRampa = new Set(t.objetos.filter(o => o.tipo === 'rampa').map(o => `${o.carril}:${o.d + o.largo}`));
    for (const o of t.objetos) {
      if (!['bloque', 'largo', 'movil'].includes(o.tipo)) continue;
      if (o.tipo === 'largo' && conRampa.has(`${o.carril}:${o.d}`)) continue;
      solidos.push({ carril: o.carril, de: d + o.d - 0.5, a: d + o.d + o.largo + 0.5 });
    }
    d += t.largo + 12;
  }
  const cerrado = (c, x) => solidos.some(s => s.carril === c && x + 4 > s.de && x < s.a);
  let puede = new Set([-1, 0, 1]);
  for (let x = -8; x < d; x += 4) {
    puede = new Set([-1, 0, 1].filter(c => !cerrado(c, x) && [...puede].some(p => Math.abs(p - c) <= 1 && (p === c || !cerrado(p, x - 4)))));
    assert.ok(puede.size, `recorrido cerrado en ${x}`);
  }
}
for (let i = 0; i < 4000; i++) probar(Array.from({ length: 12 }, () => [1 + (i % 4), undefined]));
for (const a of NOMBRES_TRAMOS) for (const b of NOMBRES_TRAMOS) for (let i = 0; i < 40; i++) probar([[1 + (i % 3), a], [3, b]]);
assert.ok(NOMBRES_TRAMOS.length >= 18);
assert.ok(disponibles(0).length >= 6 && disponibles(0).length < disponibles(2).length);
assert.equal(disponibles(9).length, NOMBRES_TRAMOS.length);
console.log('tramos: todo bien');
