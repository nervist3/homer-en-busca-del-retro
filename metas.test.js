import assert from 'node:assert/strict';
import { conjunto, multiplicador, leerMetas, avanzar, recogerLetra, palabraDe, abrirCaja, costoRevivir, MAXIMO, cobrarDiario, lograr, DIARIO } from './metas.js';

const hoy = '2026-11-29';
const m = leerMetas(null, hoy);
assert.deepEqual(m, { conjunto: 0, progreso: [0, 0, 0], reto: { fecha: hoy, letras: 0 }, tablas: 3, ventajas: 1, diario: { fecha: '', racha: 0 }, logros: [] });
assert.deepEqual(leerMetas('{mal', hoy), m);
assert.equal(leerMetas('{"tablas":0}', hoy).tablas, 0, 'cero tablas se respeta');
assert.equal(leerMetas(`{"reto":{"fecha":"2026-11-28","letras":3}}`, hoy).reto.letras, 0, 'otro día reinicia');
assert.equal(leerMetas(`{"reto":{"fecha":"${hoy}","letras":99}}`, hoy).reto.letras, palabraDe(hoy).length);

const [a, b, c] = conjunto(0);
assert.equal(avanzar(m, a.id, a.meta - 1).cumplidas.length, 0);
assert.equal(avanzar(m, a.id, 5).cumplidas.length, 1);
assert.equal(avanzar(m, a.id, 5).cumplidas.length, 0, 'no se cumple dos veces');
avanzar(m, b.id, b.meta);
const fin = avanzar(m, c.id, c.meta);
assert.ok(fin.completo);
assert.equal(m.conjunto, 1);
assert.deepEqual(m.progreso, [0, 0, 0]);
assert.equal(multiplicador(m), 2);
assert.equal(multiplicador({ conjunto: 99 }), MAXIMO);
// "puntos en una partida" no se acumula entre partidas
const p = { conjunto: 1, progreso: [0, 0, 0] };
avanzar(p, 'puntos', 5000); avanzar(p, 'puntos', 3000);
assert.equal(p.progreso[conjunto(1).findIndex(x => x.id === 'puntos')], 5000);

const n = palabraDe(hoy).length;
for (let i = 1; i < n; i++) assert.equal(recogerLetra(m), false);
assert.equal(recogerLetra(m), true);
assert.equal(recogerLetra(m), false, 'el premio es una vez al día');
for (const x of [0, 0.5, 0.99]) { const r = abrirCaja(() => x); assert.ok(r.chapas >= 0 && r.tablas >= 0 && r.chapas + r.tablas > 0); }
assert.deepEqual([0, 1, 2].map(costoRevivir), [200, 400, 800]);
const d = leerMetas(null, hoy);
assert.equal(cobrarDiario(d, '2026-11-01').chapas, DIARIO[0]);
assert.equal(cobrarDiario(d, '2026-11-01'), null, 'una vez al día');
assert.equal(cobrarDiario(d, '2026-10-30'), null, 'atrasar el reloj no paga');
for (let dia = 2; dia <= 7; dia++) assert.equal(cobrarDiario(d, `2026-11-0${dia}`).racha, dia);
assert.deepEqual([d.tablas, d.ventajas], [4, 2], 'el séptimo día regala tabla y ventaja');
assert.equal(cobrarDiario(d, '2026-11-08').racha, 1, 'la semana vuelve a empezar');
assert.equal(cobrarDiario(d, '2026-11-20').racha, 1, 'saltarse días corta la racha');
assert.equal(lograr(d, 'combo').id, 'combo');
assert.equal(lograr(d, 'combo'), null);
assert.equal(lograr(d, 'inventado'), null);
assert.deepEqual(leerMetas(JSON.stringify(d), hoy).logros, ['combo']);
console.log('metas: todo bien');
