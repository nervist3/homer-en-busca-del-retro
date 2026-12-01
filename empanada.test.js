import assert from 'node:assert/strict';
import { MONTAR, OLA, ola, montar, ladeoEmpanada } from './empanada.js';

const o = {};
// el cuadro 10 de 40 del clip (estirado) cae en lo alto de la ola y el 30 (agachado) abajo
assert.ok(ola(OLA / 4, false, o).sube > 0.159 && ola(OLA * 3 / 4, false, o).sube < -0.159);
for (let t = 0; t < 4; t += 0.05) {
  ola(t, false, o);
  assert.ok(Math.abs(o.sube) <= 0.16 + 1e-9 && Math.abs(o.vaiven) <= 1);
  assert.ok(o.sube * o.flex <= 1e-12, 'abajo dobla las rodillas, arriba las estira');
}
assert.deepEqual(ola(1.1, true, {}), { sube: 0, flex: 0, vaiven: 0 }, 'reducir movimiento');

const m = {};
montar(MONTAR, false, m);
assert.deepEqual([m.alto, m.flex, m.tam], [0, 0, 0], 'al empezar el salto la empanada no se ve');
montar(0, false, m);
assert.ok(m.alto < 1e-9 && m.flex < 1e-9 && m.tam === 1, 'al terminar queda parado y la empanada entera');
montar(MONTAR / 2, false, m);
assert.ok(m.alto > 1 && m.flex > 0.8, 'en medio del salto va alto y encogido');
let pasa = 0;
for (let r = MONTAR; r >= 0; r -= 0.01) pasa = Math.max(pasa, montar(r, false, m).tam);
assert.ok(pasa > 1.05 && pasa < 1.2, 'rebota un poco de tamaño');
assert.equal(montar(MONTAR / 2, true, m).alto, 0, 'reducir movimiento: sin salto');
assert.equal(montar(-1, false, m).tam, 1);

assert.equal(ladeoEmpanada(0, 1, false), 0);
assert.ok(Math.abs(ladeoEmpanada(1, 1, false)) < 1e-9);
assert.equal(ladeoEmpanada(0.5, 1, false), 1, 'a mitad del cambio va lo más inclinado');
assert.equal(ladeoEmpanada(0.5, -1, false), -1);
assert.equal(ladeoEmpanada(0.5, 1, true), 0.5, 'reducir movimiento: la mitad');
console.log('empanada: todo bien');
