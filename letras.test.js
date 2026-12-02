// node letras.test.js — toda palabra del reto se puede dibujar con las letras modeladas
import assert from 'node:assert';
import { PALABRAS } from './metas.js';
import { TRAZOS } from './letras.js';

for (const palabra of PALABRAS) for (const letra of palabra) assert.ok(TRAZOS[letra], `falta la letra ${letra} (${palabra})`);
for (const [letra, trazos] of Object.entries(TRAZOS)) for (const t of trazos) {
  assert.ok(t.length >= 2, letra);
  for (const [x, y] of t) assert.ok(x >= 0 && x <= 1 && y >= 0 && y <= 1, `${letra} fuera del cuadro`);
}
assert.equal(new Set(PALABRAS).size, PALABRAS.length);
assert.ok(PALABRAS.some(p => p.length >= 8), 'hay palabras largas para premios grandes');
console.log('letras: bien');
