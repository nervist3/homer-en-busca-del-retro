// Cortes de carril (fase 5): cuándo se permite, cuánto avisa y cómo se mueve
import assert from 'node:assert/strict';
import { LUZ_SOLA, CRUCE, AVISO, CERCA, LEJOS, DESDE, PROB, SEPARA, ventana, candidato, permite, iniciar, buscarCorte, maniobraCorte, avanzarCorte } from './cortes.js';
import { ACERCA, NIEBLA } from './marcha.js';
import { TOPE_TURBO } from './logica.js';

const ob = (tipo, carril, d, extra = {}) => ({ clase: 'obstaculo', tipo, carril, d, largo: 0, ...extra });
const carro = () => ob('bloque', 1, 530, { f: 1.5 }); // a 45 m cuando Homer lleva 500

// aviso: nunca menos de AVISO (0,8 s o más) hasta el primer toque, a cualquier velocidad, aunque agarre la Monster
assert.ok(AVISO >= 0.8 && LUZ_SOLA === 0.5 && LUZ_SOLA + CRUCE < AVISO, 'termina de meterse antes de poder tocar');
for (let v = 14; v <= TOPE_TURBO; v++) for (const f of Object.values(ACERCA)) {
  const [min, max] = ventana(v, f);
  assert.ok(min >= CERCA && max >= LEJOS && max < NIEBLA && max - min >= 10 - 1e-9);
  assert.ok((min - 0.8) / (Math.min(TOPE_TURBO, v * 1.5) * f) >= AVISO - 1e-9, `${v} m/s, factor ${f}`);
}
assert.deepEqual(ventana(14, 1.3), [CERCA, LEJOS], 'despacio: entre 35 y 50 m');

// quién puede cortar: en marcha y sin techo
assert.ok(candidato(carro()) && candidato(ob('carro', 0, 0, { f: 1.65 })));
for (const o of [ob('bloque', 0, 0), ob('movil', 0, 0, { f: 1.5 }), ob('largo', 0, 0), ob('bloque', 0, 0, { f: 1.5, desde: 1 }), ob('perro', 0, 0, { f: 1.5 }), { ...carro(), corte: {} }, { ...carro(), fuera: true }]) assert.ok(!candidato(o));

// el camino y el carril de escape
const pide = (extra, destino = 0) => { const o = carro(); return permite([o, ...extra], o, destino, 500, 20); };
assert.ok(pide([]));
assert.ok(!pide([], -1), 'dos carriles de golpe no');
assert.ok(!pide([], 1), 'ya está en el suyo');
for (const x of [ob('alto', 0, 540), ob('hueco', 0, 533), ob('bloque', 0, 531), ob('rampa', 0, 538, { largo: 6 }), ob('largo', 0, 525, { largo: 20 }), { clase: 'poder', tipo: 'iman', carril: 0, d: 540 }, { clase: 'malta', tipo: 'malta', carril: 0, d: 540, y: 1.1 }])
  assert.ok(!pide([x]), `atravesaría ${x.tipo}`);
assert.ok(pide([{ clase: 'chapa', carril: 0, d: 540 }, ob('alto', 0, 620)]), 'chapas y lo lejano no estorban');
// Homer en el centro: escapes posibles, el de origen (1) y el -1
assert.ok(pide([ob('alto', -1, 530)]) && pide([ob('alto', 1, 545)]), 'basta con uno libre');
assert.ok(!pide([ob('alto', -1, 530), ob('alto', 1, 545)]), 'sin escape no corta');
// Homer en un borde (destino 1, desde 0): el único vecino es el 0
const borde = ob('bloque', 0, 530, { f: 1.5 });
assert.ok(permite([borde, ob('alto', -1, 530)], borde, 1, 500, 20) && !permite([borde, ob('alto', 0, 545)], borde, 1, 500, 20), 'el libre tiene que estar al lado');

// buscarCorte: calma inicial, separación, permiso y destino fijado al encender
const e = { recorrido: 500, velocidad: 20, carril: 0, nivel: 4, ultimo: -Infinity, puede: true };
assert.ok(!buscarCorte([carro()], { ...e, puede: false }, () => 0));
assert.ok(!buscarCorte([carro()], { ...e, ultimo: 500 - SEPARA[3] + 1 }, () => 0));
assert.ok(!buscarCorte([ob('bloque', 1, DESDE - 1 + 30, { f: 1.5 })], { ...e, recorrido: DESDE - 1 }, () => 0), 'calma');
assert.ok(!buscarCorte([carro()], { ...e, nivel: 1 }, () => PROB[0]), 'no quiso');
assert.ok(!buscarCorte([ob('bloque', 1, 600, { f: 1.5 })], e, () => 0), 'todavía lejos');
const o = buscarCorte([carro()], e, () => 0);
assert.ok(o.carril === 0 && o.desde === 1 && o.corte.desde === 1);
assert.equal(buscarCorte([o], { ...e, carril: 1 }, () => 0), undefined, 'no vuelve a cambiar');

// la maniobra: 0,5 s de luz, se mete, y deja libre el carril de antes. La pausa (sin dt) no avanza
assert.deepEqual(maniobraCorte(0.49, false), { avance: 0, luz: true, ladeo: 0, listo: false });
assert.ok(maniobraCorte(LUZ_SOLA + CRUCE / 2, false).ladeo > 0 && maniobraCorte(LUZ_SOLA + CRUCE / 2, true).ladeo === 0);
avanzarCorte(o, 0.6);
assert.equal(o.desde, 1);
const fin = avanzarCorte(o, 0.3);
assert.ok(fin.listo && !fin.luz && fin.avance === 1 && o.desde === undefined && o.carril === 0);
console.log('cortes: todo bien');
