// node atributos.test.js
import assert from 'node:assert';
import { DISENOS } from './metas.js';
import * as A from './atributos.js';

for (const d of DISENOS) {
  const a = A.ATRIBUTOS[d.id];
  assert.ok(a && a.nombre && a.texto, `${d.id} no tiene atributo`);
}
assert.equal(Object.keys(A.ATRIBUTOS).length, DISENOS.length, 'sobra algún atributo');
// sin la tabla activa nada cambia
for (const d of DISENOS) {
  assert.equal(A.radioImanTabla(false, d.id), 0);
  assert.equal(A.radioImanLetras(false, d.id), 0);
  assert.equal(A.factorMundoTabla(false, d.id), 1);
  assert.equal(A.factorTruco(false, d.id), 1);
  assert.equal(A.valorChapa(false, d.id), 1);
  assert.equal(A.factorGiro(false, d.id), 1);
  assert.equal(A.aguantaRoce(false, d.id), false);
  assert.equal(A.chapasPorSalto(false, d.id), 0);
  assert.equal(A.factorSalto(false, d.id), 1);
  assert.equal(A.factorCajas(false, d.id), 1);
}
// cada diseño hace lo que promete su texto
assert.equal(A.radioExplosion('candela', 30), 40);
assert.equal(A.radioExplosion('selva', 30), 30);
assert.ok(A.radioImanTabla(true, 'selva') > 0 && A.radioImanTabla(true, 'oro') === 0);
assert.equal(A.factorMundoTabla(true, 'atardecer'), 0.9);
assert.equal(A.factorTruco(true, 'neon'), 2);
assert.equal(A.valorChapa(true, 'oro'), 2);
assert.equal(A.factorGiro(true, 'lago'), 1.5);
assert.equal(A.aguantaRoce(true, 'lago'), true);
assert.equal(A.chapasPorSalto(true, 'feria'), 3);
assert.equal(A.vidasTabla('patacon'), 2);
assert.equal(A.vidasTabla('clasica'), 1);
assert.ok(A.radioImanLetras(true, 'neonUrbe') > 0);
assert.equal(A.factorCajas(true, 'pirata'), 2);
assert.equal(A.factorSalto(true, 'empanadaTurbo'), 1.2);
assert.equal(A.atributoDe('inventada'), A.ATRIBUTOS.clasica);
console.log('atributos: bien');
