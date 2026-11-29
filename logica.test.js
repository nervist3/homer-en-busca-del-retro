import assert from 'node:assert/strict';
import { premioCaja, DURACION, premioRaspando, nivelDe, choca, fila, leerMejoras, comprar, duracionDe, PRECIOS, PUNTOS_POR_NIVEL as N } from './logica.js';

assert.equal(nivelDe(0), 1);
assert.equal(nivelDe(N - 1), 1);
assert.equal(nivelDe(N), 2);
assert.equal(nivelDe(N * 3), 4);

assert.ok(choca('bajo', 0, false));
assert.ok(!choca('bajo', 1.5, false));
assert.ok(choca('alto', 0, false));
assert.ok(choca('alto', 1.5, false), 'saltar no libra un obstáculo alto');
assert.ok(!choca('alto', 0, true));
assert.ok(choca('bloque', 0, true));
for (const t of ['bajo', 'alto', 'bloque']) assert.ok(!choca(t, 3.5, false), 'volando se pasa todo');

for (let i = 0; i < 20000; i++) {
  const f = fila(1 + (i % 6));
  assert.ok(f.length >= 1 && f.length <= 3);
  assert.equal(new Set(f.map(o => o.carril)).size, f.length);
  assert.ok(f.filter(o => o.tipo === 'bloque').length <= 2, 'queda un carril pasable');
}
const cero = leerMejoras(null);
assert.deepEqual(cero, { monster: 0, empanada: 0, verity: 0, iman: 0, doble: 0, zapatos: 0 });
assert.deepEqual(leerMejoras('basura{'), cero);
assert.deepEqual(leerMejoras('{"monster":99,"empanada":-3,"verity":"2","otro":1}'), { monster: 5, empanada: 0, verity: 2, iman: 0, doble: 0, zapatos: 0 });
assert.equal(comprar(99, cero, 'monster'), null);
const c = comprar(100, cero, 'monster');
assert.deepEqual(c, { chapas: 0, niveles: { ...cero, monster: 1 } });
assert.equal(cero.monster, 0, 'no cambia lo anterior');
assert.equal(comprar(1e9, { ...cero, verity: PRECIOS.length }, 'verity'), null, 'tope');
assert.equal(duracionDe('verity', cero), 20);
assert.equal(duracionDe('monster', c.niveles), 10);
assert.deepEqual([1, 3, 5, 9].map(n => premioRaspando(n, 2)), [1000, 3000, 5000, 5000]);
assert.equal(premioRaspando(0, 1), 500);
assert.ok(choca('hueco', 0, true) && !choca('hueco', 0.5, false));
assert.ok(choca('perro', 0, false) && !choca('perro', 1.2, false));
for (let i = 0; i < 3000; i++) { const r = premioCaja(); assert.ok(r.tipo === 'tabla' || r.tipo in DURACION || (r.tipo === 'chapas' && r.cantidad >= 20 && r.cantidad <= 80)); }
console.log('logica: todo bien');

// tanda 5: noche, lluvia y trampolín
import { climaEn, CICLO, ALTURA_TRAMPOLIN } from './logica.js';
assert.deepEqual(climaEn(0), { lluvia: 0, noche: 0 });
assert.equal(climaEn(420).lluvia, 1);
assert.equal(climaEn(CICLO + 1000).noche, 1, 'se repite');
for (let m = 0; m < CICLO; m++) { const c = climaEn(m); assert.ok(c.lluvia >= 0 && c.lluvia <= 1 && c.noche >= 0 && c.noche <= 1 && !(c.lluvia && c.noche)); }
// la buseta está 9 m después del trampolín (largo 0 + medio metro de margen): se pasa por encima a cualquier velocidad
const g = 8 * 1.9 / 0.75 ** 2, v = Math.sqrt(2 * g * ALTURA_TRAMPOLIN);
for (let vel = 14; vel <= 36; vel++) { const s = 9 / vel; assert.ok(v * s - g * s * s / 2 >= 2.8, `con velocidad ${vel} choca`); }
console.log('tanda 5: todo bien');
