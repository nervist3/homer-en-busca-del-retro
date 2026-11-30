import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MEDIDAS, ejesDe, giroDe, maniobra, destella, LUZ, CRUCE_BUS, LADEO_BUS } from './ruedas.js';

// las medidas anotadas calzan con la geometría real de los modelos (las dos versiones)
function puntos(ruta) {
  const b = readFileSync(new URL(ruta, import.meta.url)), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l));
  const a = j.accessors[j.meshes[0].primitives[0].attributes.POSITION], v = j.bufferViews[a.bufferView];
  return Array.from({ length: a.count }, (_, i) => [0, 4, 8].map(k => b.readFloatLE(28 + l + (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 12) + k)));
}
let peor = 0;
const cerca = (a, b, margen, que) => { peor = Math.max(peor, Math.abs(a - b)); assert.ok(Math.abs(a - b) <= margen, `${que}: ${a} contra ${b}`); };
for (const [nombre, { caja: [cx, L, abajo, H, W], ejes }] of Object.entries(MEDIDAS)) for (const version of ['cerca', 'props']) {
  const P = puntos(`modelos/${version}/${nombre}.glb`), eje = k => P.map(p => p[k]);
  const [xs, ys, zs] = [0, 1, 2].map(eje), [x0, x1, y0, y1, z0, z1] = [xs, ys, zs].flatMap(l => [Math.min(...l), Math.max(...l)]);
  for (const [medida, real] of [[cx, (x0 + x1) / 2], [L, x1 - x0], [abajo, y0], [H, y1 - y0], [W, z1 - z0]]) cerca(medida, real, 0.006, `caja de ${nombre} ${version}`);
  for (const [x, y, radio, cara] of ejes) for (const lado of [-1, 1]) {
    const donde = `${nombre} ${version} x=${x} lado ${lado}`;
    // cara de afuera: lo que más sobresale dentro del círculo de la rueda
    const disco = P.filter(p => p[2] * lado > 0 && Math.hypot(p[0] - x, p[1] - y) < radio * 0.97);
    cerca(cara, Math.max(...disco.map(p => p[2] * lado)), 0.006, `cara de ${donde}`);
    cerca(y - radio, y0, 0.006, `apoyo de ${donde}`);
    // la parte baja de la llanta (bajo la carrocería) queda centrada en x
    const bajo = P.filter(p => p[2] * lado > 0 && Math.abs(p[0] - x) < radio * 1.4 && p[1] < y0 + 0.08).map(p => p[0]);
    cerca(x, (Math.min(...bajo) + Math.max(...bajo)) / 2, 0.012, `centro de ${donde}`);
  }
}
console.log(`ruedas sobre los modelos: todo bien (mayor diferencia ${peor.toFixed(4)} unidades de modelo)`);

// en el juego: apoyan en el piso, la delantera mira a +z y giran según lo avanzado
for (const nombre of Object.keys(MEDIDAS)) {
  const [del, tras] = ejesDe(nombre, { ancho: 1.82, alto: 2.28, largo: 4.92 });
  assert.ok(del.z > 1 && tras.z < -0.8);
  for (const e of [del, tras]) assert.ok(Math.abs(e.y - e.ry) < 0.02 && e.x > 0.7 && e.x < 0.91);
}
const rueda = { ry: 0.3, rz: 0.3 };
assert.equal(giroDe(0, rueda), 0);
assert.ok(Math.abs(giroDe(0.3 * 1.5, rueda) - 1.5) < 1e-9);

// la luz avisa antes de moverse, termina lejos de Homer y la inclinación está entre 3 y 4 grados
assert.ok(LUZ < CRUCE_BUS[0] && CRUCE_BUS[1] < -15);
assert.ok(LADEO_BUS >= 3 * Math.PI / 180 && LADEO_BUS <= 4 * Math.PI / 180);
assert.deepEqual(maniobra(LUZ - 1, false), { avance: 0, luz: false, ladeo: 0 });
assert.deepEqual(maniobra(LUZ, false), { avance: 0, luz: true, ladeo: 0 });
const medio = maniobra((CRUCE_BUS[0] + CRUCE_BUS[1]) / 2, false);
assert.ok(medio.avance === 0.5 && medio.luz && medio.ladeo === LADEO_BUS);
assert.equal(maniobra(-27, true).ladeo, 0, 'reducir movimiento: sin inclinación');
const fin = maniobra(0, false);
assert.ok(fin.avance === 1 && !fin.luz && Math.abs(fin.ladeo) < 1e-9);
assert.ok(destella(0, false) && !destella(0.3, false) && destella(0.3, true));
console.log('maniobra: todo bien');
