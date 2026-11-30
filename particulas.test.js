import assert from 'node:assert/strict';
import { PASO, NUEVA, nacer, mover, chispaDe, ondaDe, DURA_ONDA } from './particulas.js';

const d = new Float32Array(PASO * 2);
nacer(d, 0, { ...NUEVA, vx: 4, vy: 4, tam: 0.2, vida: 1, crece: -0.5, gravedad: 10, freno: 2, estira: 0.1 });
assert.ok(Math.abs(d[8] - 0.4) < 1e-6, 'la chispa nace orientada');
assert.equal(mover(d, 0), 1);
assert.deepEqual([d[0], d[1], d[7]], [0, 0, 1], 'sin tiempo no se mueve');
for (let i = 0; i < 30; i++) mover(d, 1 / 60);
assert.ok(d[0] > 0 && d[3] < 0.2 && d[7] < 1, 'avanza, encoge y se apaga');
assert.ok(d[9] < d[8], 'la gravedad la tuerce hacia abajo');
assert.ok(d[8] < 0.4, 'al frenar se acorta');
assert.equal(mover(d, 1), 0);
assert.deepEqual([d[3], d[7]], [0, 0], 'muerta: no se ve');

nacer(d, 1, { ...NUEVA, ex: 0.6, vida: 1 });
mover(d, 0.1);
assert.ok(Math.abs(d[PASO + 8] - 0.6) < 1e-6 && d[PASO] === 0, 'destello quieto: conserva su eje');

let finas = 0;
for (let i = 0; i < 60; i++) {
  const p = chispaDe(i, 60, false, { ...NUEVA }), q = chispaDe(i, 60, true, { ...NUEVA });
  assert.ok(Math.hypot(p.x / 0.6, p.y) > 0.99 && p.z < 0 && p.vz <= 0, 'nace en la silueta y por detrás');
  assert.ok(p.x * p.vx >= 0, 'sale hacia afuera');
  assert.ok(Math.hypot(q.vx, q.vy) < Math.hypot(p.vx, p.vy) && !q.estira, 'reducir movimiento: suave');
  assert.ok(p.vida <= 0.6 && p.tam <= 0.25, 'corta y pequeña: poco sobredibujo');
  finas += p.estira > 0;
}
assert.equal(finas, 24);

assert.equal(DURA_ONDA, 0.35);
const a = ondaDe(0, false, {}), b = ondaDe(DURA_ONDA, false, {});
assert.ok(a.radio >= 1.2 && b.radio > a.radio && b.alfa === 0);
assert.ok(ondaDe(0, true, {}).alfa < a.alfa);
console.log('partículas: todo bien');
