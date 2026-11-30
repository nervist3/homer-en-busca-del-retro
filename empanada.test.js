import assert from 'node:assert/strict';
import { POSE, MONTAR, poseSurf, ola, montar, ladeoEmpanada } from './empanada.js';

const HUESOS = ['Hips', 'Spine02', 'Spine01', 'Spine', 'neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm',
  'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
for (const [hueso, eje] of POSE) assert.ok(HUESOS.includes(hueso) && [0, 1, 2].includes(eje), `${hueso} ${eje}`);
// izquierda y derecha en espejo: lo que inclina hacia adelante (x) va igual; y y z, al revés.
// El vaivén y el ladeo mueven los dos brazos hacia el mismo lado (balanza)
for (const [hueso, eje, ...n] of POSE.filter(p => p[0].startsWith('Left'))) {
  const otra = POSE.find(p => p[0] === hueso.replace('Left', 'Right') && p[1] === eje);
  assert.ok(otra, `falta el espejo de ${hueso}`);
  const signo = eje === 0 ? 1 : -1, espejo = v => v * signo || 0; // sin -0
  assert.equal(otra[2], espejo(n[0]), `${hueso} ${eje} quieto`);
  assert.equal(otra[3], espejo(n[1]), `${hueso} ${eje} flexión`);
}

const a = new Float32Array(POSE.length);
assert.equal(poseSurf(a, 0, 0, 0, 1), a, 'llena el mismo arreglo');
POSE.forEach(([, , base], i) => assert.ok(Math.abs(a[i] - base * Math.PI / 180) < 1e-6));
assert.ok(poseSurf(a, 1, 1, 1, 0).every(v => v === 0), 'peso 0: sin pose');
poseSurf(a, 0, 0, 0, 0.5);
POSE.forEach(([, , base], i) => assert.ok(Math.abs(a[i] - base * Math.PI / 360) < 1e-6, 'peso a medias'));
const rodilla = POSE.findIndex(p => p[0] === 'LeftLeg');
assert.ok(poseSurf(a, 1, 0, 0, 1)[rodilla] > POSE[rodilla][2] * Math.PI / 180, 'flexionar dobla más la rodilla');

const o = {};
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
