// node menu.test.js
import assert from 'node:assert';
import { PLANOS, DURA_PLANO, encuadreMenu, posePerro, rumbo } from './menu.js';

assert.equal(encuadreMenu(0).i, 0);
assert.equal(encuadreMenu(DURA_PLANO + 0.1).i, 1);
assert.equal(encuadreMenu(DURA_PLANO * PLANOS.length + 0.1).i, 0, 'vuelve a empezar');
assert.deepEqual(encuadreMenu(0).camara, PLANOS[0].camara[0]);
assert.deepEqual(encuadreMenu(DURA_PLANO * 3.5, true), encuadreMenu(0, true), 'con calma nada se mueve');
for (let t = 0; t < DURA_PLANO * PLANOS.length; t += 0.05) {
  const { camara, mira } = encuadreMenu(t);
  assert.ok([...camara, ...mira].every(Number.isFinite));
  assert.ok(camara[1] > 0.5 && Math.hypot(camara[0] - mira[0], camara[2] - mira[2]) > 2, 'la cámara no se mete en Homer ni bajo el piso');
}
// la ciudad solo pasa cuando Homer le da la espalda
for (const p of PLANOS) if (p.avanza) assert.equal(p.giro, 0);

assert.ok(Math.abs(rumbo(0, -1)) < 1e-9 && Math.abs(Math.abs(rumbo(0, 1)) - Math.PI) < 1e-9);
for (const modo of ['juegan', 'saltan', 'corren', 'presos']) for (const i of [0, 1]) {
  let antes = posePerro(modo, 0, i);
  for (let t = 1 / 60; t < 20; t += 1 / 60) {
    const p = posePerro(modo, t, i);
    assert.ok([p.x, p.y, p.z, p.giro, p.cabeceo].every(Number.isFinite), modo);
    assert.ok(p.y >= 0 && Math.abs(p.x) <= 2 && ['cola', 'reposo', 'correr', 'juega'].includes(p.anim), `${modo} ${t}`);
    // sin teletransportes
    assert.ok(Math.hypot(p.x - antes.x, p.z - antes.z, p.y - antes.y) < 0.2, `salto brusco: ${modo} ${i} ${t}`);
    // juntos no se atraviesan
    if (modo === 'juegan' && i === 0) {
      const o = posePerro(modo, t, 1);
      assert.ok(Math.hypot(p.x - o.x, p.z - o.z) > 0.55, `chocan a los ${t.toFixed(2)} s`);
    }
    // ni pasan por dentro de Homer
    if (modo !== 'presos') assert.ok(Math.hypot(p.x, p.z) > 0.55, `pisa a Homer: ${modo} ${t.toFixed(2)}`);
    antes = p;
  }
  assert.deepEqual(posePerro(modo, 5, i, true), posePerro(modo, 9, i, true), 'con calma, quietos');
}
console.log('menu: bien');
