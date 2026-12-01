import assert from 'node:assert/strict';
import { LADO, FUNDIDO, TRAMO, modoCurva, hayCurva, nuevaCurva, avanzarCurva } from './curva.js';

assert.equal(modoCurva(''), 'todo');
assert.equal(modoCurva('?fps&curva=0'), 'no');
assert.equal(modoCurva('?curva=puente'), 'puente');
assert.ok(hayCurva('puente', 1) && !hayCurva('puente', 2) && !hayCurva('puente', undefined) && hayCurva('todo', 4) && !hayCurva('no', 1));

const dt = 1 / 60;
const c = nuevaCurva();
let antes = 0, salto = 0, cambio = 0, destino = 0;
const vistos = new Set(), tramos = [];
for (let t = 0; t < 200; t += dt) {
  avanzarCurva(c, dt, true, false);
  salto = Math.max(salto, Math.abs(c.lado - antes));
  antes = c.lado;
  assert.ok(Math.abs(c.lado) <= LADO + 1e-12);
  if (c.a !== destino) { if (cambio) tramos.push(t - cambio); cambio = t; destino = c.a; }
  vistos.add(Math.round(c.lado / LADO * 100) / 100);
}
assert.ok(vistos.has(1) && vistos.has(0) && vistos.has(-1), 'derecha, recta e izquierda');
assert.ok(salto < LADO / 100, 'sin tirones');
assert.ok(tramos.length > 5 && tramos.every(d => d > TRAMO[0] - 0.1 && d < TRAMO[1] + 0.1), 'cambia cada 8-14 s');

// salir del escenario: se endereza poco a poco
const s = Object.assign(nuevaCurva(), { peso: 1, de: 1, a: 1, dura: 100 });
avanzarCurva(s, dt, false, false);
assert.ok(s.lado > LADO * 0.99);
for (let t = 0; t < FUNDIDO + 0.1; t += dt) avanzarCurva(s, dt, false, false);
assert.equal(s.lado, 0);
assert.equal(s.peso, 0);

// «reducir movimiento»: sin curva lateral, pero el peso (nubes) sigue entrando
const q = nuevaCurva();
for (let t = 0; t < 60; t += dt) assert.equal(avanzarCurva(q, dt, true, true).lado, 0);
assert.equal(q.peso, 1);
console.log('curva: todo bien');
