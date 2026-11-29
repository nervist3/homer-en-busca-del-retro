import assert from 'node:assert/strict';
import { conjunto, multiplicador, leerMetas, avanzar, recogerLetra, palabraDe, abrirCaja, costoRevivir, MAXIMO, cobrarDiario, lograr, DIARIO, DISENOS, EVENTOS, semanaDe, eventoDe, elegirDiseno, avanzarEvento, cobrarEvento, anotarPartida } from './metas.js';

const hoy = '2026-11-29';
const m = leerMetas(null, hoy);
assert.deepEqual(m, { conjunto: 0, progreso: [0, 0, 0], reto: { fecha: hoy, letras: 0 }, tablas: 3, ventajas: 1, diario: { fecha: '', racha: 0 }, logros: [],
  disenos: ['clasica'], diseno: 'clasica', estadisticas: { partidas: 0, metros: 0, chapas: 0, mejorMetros: 0 }, evento: { semana: semanaDe(hoy), progreso: 0, cobrado: false } });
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

// un guardado de la versión 4 conserva todo y gana los campos nuevos
const viejo = { conjunto: 2, progreso: [1, 2, 3], reto: { fecha: hoy, letras: 2 }, tablas: 7, ventajas: 4, diario: { fecha: hoy, racha: 3 }, logros: ['partida'] };
assert.deepEqual(leerMetas(JSON.stringify(viejo), hoy), { ...leerMetas(null, hoy), ...viejo });
for (const dato of ['null', '5', '[]', '{"disenos":"oro","diseno":9,"estadisticas":"x","evento":[1]}', '{"evento":null,"estadisticas":null}'])
  assert.deepEqual(leerMetas(dato, hoy), leerMetas(null, hoy), dato);
const roto = leerMetas(`{"disenos":["oro","falso"],"diseno":"neon","estadisticas":{"partidas":-4,"metros":"12.7","chapas":"abc"},"evento":{"semana":${semanaDe(hoy)},"progreso":1e9,"cobrado":"si"}}`, hoy);
assert.deepEqual([roto.disenos, roto.diseno], [['clasica', 'oro'], 'clasica'], 'no se usa un diseño que no se tiene');
assert.deepEqual(roto.estadisticas, { partidas: 0, metros: 12, chapas: 0, mejorMetros: 0 });
assert.deepEqual(roto.evento, { semana: semanaDe(hoy), progreso: eventoDe(semanaDe(hoy)).meta, cobrado: false });

// tablas
const t = leerMetas(null, hoy), caro = DISENOS[1];
assert.equal(DISENOS[0].precio, 0);
assert.equal(elegirDiseno(t, caro.precio - 1, caro.id), null);
assert.equal(t.diseno, 'clasica');
assert.equal(elegirDiseno(t, caro.precio, 'inventado'), null);
assert.equal(elegirDiseno(t, caro.precio + 5, caro.id), 5);
assert.equal(elegirDiseno(t, 0, 'clasica'), 0);
assert.equal(elegirDiseno(t, 0, caro.id), 0, 'lo comprado no se cobra otra vez');
assert.deepEqual(leerMetas(JSON.stringify(t), hoy), t);

// semana de lunes a domingo, y rotación de retos
assert.equal(semanaDe('2026-11-23'), semanaDe('2026-11-29'));
assert.equal(semanaDe('2026-11-30'), semanaDe('2026-11-29') + 1);
const s0 = semanaDe(hoy);
assert.equal(new Set(EVENTOS.map((_, i) => eventoDe(s0 + i).id)).size, EVENTOS.length);

const e = leerMetas(null, '2026-11-23'), reto = eventoDe(e.evento.semana);
assert.equal(cobrarEvento(e), 0, 'sin cumplir no paga');
assert.equal(avanzarEvento(e, 'otra', 1e6), false);
assert.equal(avanzarEvento(e, reto.id, reto.meta - 1), false);
const domingo = leerMetas(JSON.stringify(e), hoy);
assert.equal(domingo.evento.progreso, reto.meta - 1, 'se acumula en la misma semana');
assert.equal(avanzarEvento(domingo, reto.id, 50), true);
assert.equal(avanzarEvento(domingo, reto.id, 50), false, 'se cumple una vez');
assert.equal(cobrarEvento(domingo), reto.premio);
assert.equal(cobrarEvento(domingo), 0, 'una vez por semana');
assert.equal(cobrarEvento(leerMetas(JSON.stringify(domingo), hoy)), 0);
const siguiente = leerMetas(JSON.stringify(domingo), '2026-11-30');
assert.deepEqual(siguiente.evento, { semana: s0 + 1, progreso: 0, cobrado: false });
siguiente.evento.cobrado = true;
assert.equal(leerMetas(JSON.stringify(siguiente), hoy).evento.cobrado, true, 'atrasar el reloj no reabre el premio');
assert.equal(leerMetas('{"evento":{"semana":999999,"cobrado":true}}', hoy).evento.semana, s0);

// estadísticas
const q = leerMetas(null, hoy);
q.evento.semana = EVENTOS.length * 500 + EVENTOS.findIndex(x => x.id === 'metros');
assert.equal(anotarPartida(q, { metros: 500.9, chapas: 30 }), false);
assert.equal(anotarPartida(q, { metros: 200, chapas: 5 }), false);
assert.deepEqual(q.estadisticas, { partidas: 2, metros: 700, chapas: 35, mejorMetros: 500 });
assert.equal(q.evento.progreso, 700);
assert.equal(anotarPartida(q, { metros: 9000, chapas: 0 }), true);
console.log('metas: todo bien');
