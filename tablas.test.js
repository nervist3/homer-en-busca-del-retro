// Pruebas de inclinación, culebreo y trucos de salto de la tabla (tablas.js)
import assert from 'node:assert/strict';
import { TRUCOS, sortearTruco, inclinacionTabla, trucoTabla, culebra, SERPENTEO } from './tablas.js';

const fijo = semilla => () => (semilla = (semilla * 48271) % 2147483647) / 2147483647;
const derecho = angulo => Math.abs(Math.sin(angulo)) < 1e-9 && Math.cos(angulo) > 1 - 1e-9;

// 1. Sorteo de trucos: salen ambos y con «reducir movimiento» (calma) no sale ninguno
assert.deepEqual(TRUCOS, ['backsideFlip', 'shuvit360']);
const vistos = new Set();
const azar = fijo(12345);
for (let i = 0; i < 60; i++) vistos.add(sortearTruco(azar));
assert.equal(vistos.size, TRUCOS.length, 'deben salir los dos trucos');
assert.equal(sortearTruco(azar, { calma: true }), null, 'en calma no hay trucos');
console.log('sorteo de trucos: todo bien');

// 2. Trucos de salto: derecha al empezar (0) y al terminar (1), continuo, estable para Homer, quieto en calma
for (const nombre of TRUCOS) {
  const inicio = trucoTabla(nombre, 0);
  const medio = trucoTabla(nombre, 0.5);
  const fin = trucoTabla(nombre, 1);

  for (const r of [inicio.rx, inicio.ry, inicio.rz, fin.rx, fin.ry, fin.rz]) {
    assert.ok(derecho(r), `${nombre}: debe quedar derecha al inicio y al final (ángulo ${r})`);
  }
  assert.equal(inicio.rodillas, 0, `${nombre}: rodillas en 0 al despegar`);
  assert.ok(Math.abs(fin.rodillas) < 1e-9, `${nombre}: rodillas en 0 al aterrizar`);
  assert.ok(medio.rodillas > 0 && medio.rodillas <= 0.25, `${nombre}: flexión leve de rodillas (${medio.rodillas})`);

  if (nombre === 'backsideFlip') {
    assert.ok(Math.abs(medio.rx - Math.PI) < 1e-9, 'backsideFlip da media vuelta a la mitad');
    assert.ok(Math.abs(fin.rx - Math.PI * 2) < 1e-9, 'backsideFlip completa la voltereta');
  } else {
    assert.ok(Math.abs(medio.ry - Math.PI) < 1e-9, 'shuvit360 da medio giro vertical a la mitad');
    assert.ok(Math.abs(fin.ry - Math.PI * 2) < 1e-9, 'shuvit360 completa 360°');
  }

  // continuidad sin saltos bruscos de 0 a 1
  let prev = trucoTabla(nombre, 0);
  for (let i = 1; i <= 50; i++) {
    const cur = trucoTabla(nombre, i / 50);
    assert.ok(Math.abs(cur.rx - prev.rx) < 0.25 && Math.abs(cur.ry - prev.ry) < 0.25 && Math.abs(cur.rz - prev.rz) < 0.1,
      `${nombre}: salto brusco en ${i / 50}`);
    prev = cur;
  }

  // calma y límites fuera de [0, 1]
  assert.deepEqual(trucoTabla(nombre, 0.5, { calma: true }), { rx: 0, ry: 0, rz: 0, rodillas: 0 });
  assert.deepEqual(trucoTabla(nombre, -0.4), inicio);
  assert.deepEqual(trucoTabla(nombre, 1.8), fin);
}
assert.deepEqual(trucoTabla(null, 0.5), { rx: 0, ry: 0, rz: 0, rodillas: 0 });
console.log('trucos de salto: todo bien');

// 3. Serpenteo al cambiar de carril: latigazo hacia donde va, contragolpe y derecha otra vez
assert.equal(culebra(0), 0);
assert.equal(culebra(1), 0);
assert.ok(culebra(0.25) > 0.8 && culebra(0.75) < -0.5, 'va y vuelve');
assert.ok(Math.abs(culebra(0.75)) < culebra(0.25), 'el contragolpe es menor');
const izq = inclinacionTabla(0.25, -1, 0), der = inclinacionTabla(0.25, 1, 0);
assert.ok(izq.ry > 0.6 && der.ry < -0.6 && Math.abs(izq.ry + der.ry) < 1e-9, 'la nariz apunta hacia donde va');
assert.ok(izq.rx < -0.3 && der.rx > 0.3, 'se ladea hacia dentro de la curva');
assert.equal(izq.rz, der.rz);
assert.ok(inclinacionTabla(0.75, -1, 0).ry < 0, 'contragolpe');
// yendo recto serpentea: va de lado a lado, la nariz apunta hacia donde va y se ladea en la curva
let minX = 0, maxX = 0;
for (let i = 0; i < 60; i++) {
  const t = i * 0.1, { rx, ry, rz, x } = inclinacionTabla(1, 0, t), despues = inclinacionTabla(1, 0, t + 0.001).x;
  assert.equal(rz, 0);
  assert.ok(Math.abs(ry) <= SERPENTEO.nariz + 1e-9 && Math.abs(rx) <= SERPENTEO.ladeo + 1e-9 && Math.abs(x) <= SERPENTEO.lado + 1e-9);
  if (Math.abs(ry) > 0.05) assert.equal(Math.sign(despues - x), -Math.sign(ry), 'la nariz apunta hacia donde se mueve');
  minX = Math.min(minX, x);
  maxX = Math.max(maxX, x);
}
assert.ok(minX < -0.15 && maxX > 0.15, 'serpentea a ambos lados');
assert.deepEqual(inclinacionTabla(0.25, 1, 2.5, { calma: true }), { rx: 0, ry: 0, rz: 0, x: 0 }, 'en calma sin inclinación ni culebreo');
console.log('inclinación y culebreo: todo bien');
console.log('tablas: todo bien');
