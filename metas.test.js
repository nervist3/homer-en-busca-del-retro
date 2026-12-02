import assert from 'node:assert/strict';
import { PRECIO_MALTA, CAJAS, sorteoCaja, recogerCaja, abrirPendiente, premioPalabra, comprarMalta, conjunto, multiplicador, leerMetas, avanzar, recogerLetra, palabraDe, abrirCaja, costoRevivir, MAXIMO, cobrarDiario, lograr, LOGROS, DIARIO, DISENOS, EVENTOS, semanaDe, eventoDe, elegirDiseno, avanzarEvento, cobrarEvento, anotarPartida, anotarInfinito, EMPANADAS, elegirEmpanada, anotarRecord, TOPE_RECORDS, ESTELAS, elegirEstela } from './metas.js';

const hoy = '2026-11-29';
const m = leerMetas(null, hoy);
assert.deepEqual(m, { conjunto: 0, viejas: 0, progreso: [0, 0, 0], reto: { fecha: hoy, letras: 0 }, tablas: 3, ventajas: 1, maltas: 0, diario: { fecha: '', racha: 0 }, logros: [],
  disenos: ['clasica'], diseno: 'clasica', estadisticas: { partidas: 0, metros: 0, chapas: 0, mejorMetros: 0 }, evento: { semana: semanaDe(hoy), progreso: 0, cobrado: false },
  infinito: { metros: 0, puntos: 0, tokens: 0 }, empanadas: ['clasica'], empanada: 'clasica', records: [], estelas: ['ninguna'], estela: 'ninguna', cajas: { malta: 0, dorada: 0, diamante: 0 }, porAbrir: [] });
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

// versión 79: quien ya jugaba conserva su grupo de misiones y su avance; las nuevas llegan en los siguientes
const antiguo = leerMetas('{"conjunto":11,"progreso":[53,9,70000]}', hoy);
assert.equal(antiguo.viejas, 12);
assert.deepEqual(antiguo.progreso, [53, 9, 70000]);
assert.deepEqual(conjunto(11, antiguo.viejas).map(x => x.id), ['deslizar', 'saltos', 'puntos']);
assert.equal(leerMetas(JSON.stringify({ ...antiguo, conjunto: 12 }), hoy).viejas, 12, 'se guarda');
assert.deepEqual(conjunto(12, 12).map(x => x.id), ['pelos', 'racha', 'lluvia']);
assert.deepEqual(conjunto(14, 12).map(x => x.id), ['techoSeguidos', 'pelosSeguidos', 'infinitoMetros']);
assert.ok(conjunto(3).some(x => ['chapasSinTabla', 'metrosSinSaltar', 'trucos', 'techoSeguidos', 'pelosSeguidos', 'infinitoMetros'].includes(x.id)));
assert.equal(leerMetas(null, hoy).viejas, 0);
assert.ok(conjunto(98).every(x => x.id !== 'racha' || x.meta <= 60));

const n = palabraDe(hoy).length;
for (let i = 1; i < n; i++) assert.equal(recogerLetra(m), false);
assert.equal(recogerLetra(m), true);
assert.equal(recogerLetra(m), false, 'el premio es una vez al día');
for (const x of [0, 0.5, 0.99]) { const r = abrirCaja(() => x); assert.ok(r.chapas >= 0 && r.tablas >= 0 && r.chapas + r.tablas > 0); }
assert.deepEqual([0, 1, 2, 3].map(costoRevivir), [1, 2, 4, 8]);
// Maltas: datos viejos o dañados empiezan en cero; se compran a 67.000 chapas y se conservan al guardar
assert.equal(PRECIO_MALTA, 67000);
for (const dato of ['{"tablas":2}', '{"maltas":-3}', '{"maltas":"abc"}', '{"maltas":null}', '{"maltas":{}}', '{"maltas":1e999}'])
  assert.equal(leerMetas(dato, hoy).maltas, 0, dato);
assert.equal(leerMetas('{"maltas":2.9}', hoy).maltas, 2);
const b2 = leerMetas(null, hoy);
for (const chapas of [0, PRECIO_MALTA - 1, NaN]) assert.equal(comprarMalta(b2, chapas), null);
assert.equal(b2.maltas, 0);
assert.equal(comprarMalta(b2, PRECIO_MALTA + 5), 5);
assert.equal(leerMetas(JSON.stringify(b2), hoy).maltas, 1);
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
// versión 70: los logros de racha y de esquives se guardan y no borran los anteriores
assert.deepEqual(leerMetas('{"logros":["nervios","racha","combo"]}', hoy).logros, ['combo', 'racha', 'nervios']);
// versión 28: el logro nuevo del Casco no borra los que ya se tenían
const conPerros = leerMetas('{"logros":["ganda","piks","bana"]}', hoy);
assert.deepEqual(conPerros.logros, ['piks', 'ganda', 'bana']);
assert.equal(lograr(conPerros, 'casco').premio, 250);
assert.deepEqual(leerMetas(JSON.stringify(conPerros), hoy).logros, ['piks', 'casco', 'ganda', 'bana']);

// un guardado de la versión 4 conserva todo y gana los campos nuevos
const viejo = { conjunto: 2, progreso: [1, 2, 3], reto: { fecha: hoy, letras: 2 }, tablas: 7, ventajas: 4, diario: { fecha: hoy, racha: 3 }, logros: ['partida'] };
assert.deepEqual(leerMetas(JSON.stringify(viejo), hoy), { ...leerMetas(null, hoy), ...viejo, viejas: 3 });
for (const dato of ['null', '5', '[]', '{"disenos":"oro","diseno":9,"estadisticas":"x","evento":[1]}', '{"evento":null,"estadisticas":null}'])
  assert.deepEqual(leerMetas(dato, hoy), leerMetas(null, hoy), dato);
const roto = leerMetas(`{"disenos":["oro","falso"],"diseno":"neon","estadisticas":{"partidas":-4,"metros":"12.7","chapas":"abc"},"evento":{"semana":${semanaDe(hoy)},"progreso":1e9,"cobrado":"si"}}`, hoy);
assert.deepEqual([roto.disenos, roto.diseno], [['clasica', 'oro'], 'clasica'], 'no se usa un diseño que no se tiene');
assert.deepEqual(roto.estadisticas, { partidas: 0, metros: 12, chapas: 0, mejorMetros: 0 });
assert.deepEqual(roto.evento, { semana: semanaDe(hoy), progreso: eventoDe(semanaDe(hoy)).meta, cobrado: false });

// tablas
// versión 84: estelas. Un guardado sin ellas queda igual y con «Sin estela»
const viejoSinEstela = leerMetas('{"disenos":["clasica","oro"],"diseno":"oro"}', hoy);
assert.deepEqual([viejoSinEstela.diseno, viejoSinEstela.estela], ['oro', 'ninguna']);
assert.equal(elegirEstela(viejoSinEstela, ESTELAS[1].precio - 1, ESTELAS[1].id), null);
assert.equal(elegirEstela(viejoSinEstela, ESTELAS[1].precio, ESTELAS[1].id), 0);
assert.deepEqual(leerMetas(JSON.stringify(viejoSinEstela), hoy).estelas, ['ninguna', ESTELAS[1].id], 'se guarda');
assert.equal(leerMetas(JSON.stringify(viejoSinEstela), hoy).estela, ESTELAS[1].id);
assert.equal(leerMetas('{"estela":"oro"}', hoy).estela, 'ninguna', 'sin comprar no se usa');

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
assert.equal(anotarPartida(q, { metros: 25000, chapas: 0 }), true);
// Modo Infinito (versión 29): un guardado anterior empieza en cero; lo dañado no rompe nada; se guarda lo mejor
const v28 = leerMetas('{"maltas":3,"logros":["bana"]}', hoy);
assert.deepEqual([v28.infinito, v28.maltas, v28.logros], [{ metros: 0, puntos: 0, tokens: 0 }, 3, ['bana']]);
assert.deepEqual(leerMetas('{"infinito":{"metros":"x","puntos":-5,"tokens":2.7}}', hoy).infinito, { metros: 0, puntos: 0, tokens: 2 });
assert.deepEqual(leerMetas('{"infinito":null}', hoy).infinito, { metros: 0, puntos: 0, tokens: 0 });
anotarInfinito(v28, { metros: 1234.9, puntos: 500000.5 });
anotarInfinito(v28, { metros: 100, puntos: 9 });
v28.infinito.tokens++;
assert.deepEqual(leerMetas(JSON.stringify(v28), hoy).infinito, { metros: 1234, puntos: 500000, tokens: 1 });
assert.equal(lograr(v28, 'token').premio, 6700);

// versión 31: apariencias de la empanada y top 10 de récords. Lo viejo o dañado arranca con lo de siempre
const v30 = leerMetas('{"maltas":2,"disenos":["oro"],"diseno":"oro","infinito":{"tokens":1}}', hoy);
assert.deepEqual([v30.empanadas, v30.empanada, v30.records, v30.diseno, v30.maltas], [['clasica'], 'clasica', [], 'oro', 2]);
for (const dato of ['{"empanadas":"oro","empanada":"oro","records":"x"}', '{"empanadas":[1,null],"empanada":null,"records":{"0":{"puntos":5}}}', '{"records":null}'])
  assert.deepEqual([leerMetas(dato, hoy).empanadas, leerMetas(dato, hoy).empanada, leerMetas(dato, hoy).records], [['clasica'], 'clasica', []], dato);
const caraE = EMPANADAS.at(-1);
const em = leerMetas(null, hoy);
assert.equal(EMPANADAS[0].precio, 0);
assert.equal(elegirEmpanada(em, caraE.precio - 1, caraE.id), null);
assert.equal(elegirEmpanada(em, NaN, caraE.id), null);
assert.equal(elegirEmpanada(em, caraE.precio + 7, caraE.id), 7);
assert.equal(elegirEmpanada(em, 0, 'clasica'), 0);
assert.equal(elegirEmpanada(em, 0, caraE.id), 0, 'la empanada comprada no se cobra otra vez');
assert.equal(elegirEmpanada(em, 1e9, 'inventada'), null);
assert.deepEqual([em.disenos, em.diseno], [['clasica'], 'clasica'], 'la empanada no toca la tabla');
assert.deepEqual(leerMetas(JSON.stringify(em), hoy), em);
// récords: se ordenan, se quedan 10, entran con su puesto y lo dañado se descarta
const rc = leerMetas(null, hoy);
assert.equal(anotarRecord(rc, { puntos: 0 }), 0, 'una partida sin puntos no entra');
assert.equal(anotarRecord(rc, { puntos: 'x' }), 0);
for (let i = 1; i <= TOPE_RECORDS; i++) assert.equal(anotarRecord(rc, { puntos: i * 100, metros: i, fecha: hoy }), 1);
assert.equal(rc.records.length, TOPE_RECORDS);
assert.equal(anotarRecord(rc, { puntos: 50 }), 0, 'por debajo del décimo no entra');
assert.equal(anotarRecord(rc, { puntos: 550.7, metros: 9.9, infinito: 300, tokens: 2, fecha: hoy }), 6);
assert.deepEqual(rc.records[5], { puntos: 550, metros: 9, infinito: 300, tokens: 2, fecha: hoy });
assert.equal(rc.records.length, TOPE_RECORDS);
assert.equal(rc.records.at(-1).puntos, 200, 'se cae el último');
assert.equal(anotarRecord(rc, { puntos: 1000 }), 2, 'en empate queda delante la más vieja');
assert.deepEqual(leerMetas(JSON.stringify(rc), hoy).records, rc.records);
const rotos = leerMetas(`{"records":[{"puntos":10,"fecha":"ayer","tokens":-1},null,7,"x",{"puntos":-5},{"puntos":30,"tokens":1,"fecha":"${hoy}"},${'{"puntos":1},'.repeat(20)}{"puntos":2}]}`, hoy).records;
assert.deepEqual(rotos.slice(0, 3), [{ puntos: 30, metros: 0, infinito: 0, tokens: 1, fecha: hoy }, { puntos: 10, metros: 0, infinito: 0, tokens: 0, fecha: '' }, { puntos: 2, metros: 0, infinito: 0, tokens: 0, fecha: '' }]);
assert.equal(rotos.length, TOPE_RECORDS);
// desbloqueo del Modo Infinito: cerrado hasta atrapar a Bana; abierto con guardados viejos; seguro con datos dañados
import { infinitoAbierto } from './metas.js';
assert.equal(infinitoAbierto(leerMetas(null)), false, 'nuevo empieza cerrado');
assert.equal(infinitoAbierto(leerMetas(JSON.stringify({ logros: ['piks', 'casco', 'ganda'] }))), false, 'sin atrapar a Bana sigue cerrado');
assert.equal(infinitoAbierto(leerMetas(JSON.stringify({ logros: ['bana'] }))), true, 'con el logro de Bana se abre');
assert.equal(infinitoAbierto(leerMetas(JSON.stringify({ infinito: { metros: 50 } }))), true, 'guardado viejo con metros de infinito');
assert.equal(infinitoAbierto(leerMetas(JSON.stringify({ infinito: { puntos: 12000 } }))), true, 'guardado viejo con puntos de infinito');
assert.equal(infinitoAbierto(leerMetas(JSON.stringify({ infinito: { tokens: 1 } }))), true, 'guardado viejo con tokens');
assert.equal(infinitoAbierto(leerMetas(JSON.stringify({ records: [{ puntos: 20000, metros: 9500, infinito: 120, tokens: 0 }] }))), true, 'guardado viejo con récord en infinito');
assert.equal(infinitoAbierto(leerMetas('{basura')), false, 'guardado dañado no explota');
assert.equal(infinitoAbierto(leerMetas('{"logros":"no","infinito":null,"records":"mal"}')), false, 'tipos rotos');
assert.equal(infinitoAbierto(null), false);
assert.equal(infinitoAbierto({}), false);

// misiones difíciles y logros nuevos + preservación de logros viejos
const todosViejos = ['partida', 'chapas', 'combo', 'racha', 'nervios', 'salvado', 'trampolin', 'piks', 'casco', 'ganda', 'bana', 'token'];
assert.deepEqual(leerMetas(JSON.stringify({ logros: todosViejos }), hoy).logros, todosViejos);
for (const id of ['sinTabla', 'sinSaltar', 'techoLargo', 'trucos5', 'paseoSinRevivir', 'urbeSinRevivir', 'infinito1000']) {
  assert.ok(LOGROS.some(l => l.id === id), id);
}
const pUnica = { conjunto: 3, viejas: 0, progreso: [0, 0, 0] };
const grp3 = conjunto(3, 0);
assert.deepEqual(grp3.map(x => x.id), ['chapasSinTabla', 'metrosSinSaltar', 'trucos']);
avanzar(pUnica, 'chapasSinTabla', 80);
avanzar(pUnica, 'chapasSinTabla', 50);
assert.equal(pUnica.progreso[0], 80, 'misión de una partida no acumula entre partidas');

// cajas de la carrera: Maltas según el tipo y cuántas se han encontrado
assert.deepEqual(Object.values(CAJAS).map(c => [c.min, c.max]), [[1, 6], [3, 8], [5, 10]]);
assert.deepEqual([0, 0.79, 0.8, 0.94, 0.95, 0.999].map(x => sorteoCaja(() => x)), ['malta', 'malta', 'dorada', 'dorada', 'diamante', 'diamante']);
const cj = leerMetas(null, hoy);
for (const [id, c] of Object.entries(CAJAS)) {
  assert.equal(recogerCaja(cj, id, () => 0), c.min);
  assert.equal(recogerCaja(cj, id, () => 0.999999), c.max);
}
assert.equal(cj.maltas, 33);
assert.deepEqual(cj.cajas, { malta: 2, dorada: 2, diamante: 2 });
assert.deepEqual(leerMetas(JSON.stringify(cj), hoy).cajas, cj.cajas);
assert.deepEqual(leerMetas('{"cajas":"mal","coleccion":["urbe"]}', hoy).cajas, { malta: 0, dorada: 0, diamante: 0 });

// guardadas para abrir al final: salen en orden y lo dañado se descarta
const pa = leerMetas(JSON.stringify({ porAbrir: ['dorada', 'toString', 7, null, 'malta'] }), hoy);
assert.deepEqual(pa.porAbrir, ['dorada', 'malta']);
assert.deepEqual(abrirPendiente(pa, () => 0), { tipo: 'dorada', n: 3 });
assert.deepEqual(abrirPendiente(pa, () => 0), { tipo: 'malta', n: 1 });
assert.equal(abrirPendiente(pa), null);
assert.equal(pa.maltas, 4);
assert.deepEqual(leerMetas('{"porAbrir":"mal"}', hoy).porAbrir, []);

// la caja de la palabra: más larga, mejor premio; se guarda para abrirla al terminar
for (const [a, b] of [[4, 5], [5, 7], [7, 9]]) {
  const x = premioPalabra(a, () => 0), y = premioPalabra(b, () => 0);
  assert.ok(y.chapas > x.chapas && y.maltas >= x.maltas && (y.tablas ?? 0) >= (x.tablas ?? 0), `${a} vs ${b}`);
}
assert.deepEqual(premioPalabra(4, () => 0), { chapas: 800, maltas: 2, tablas: 1 });
assert.deepEqual(premioPalabra(9, () => 0.9), { chapas: 1800, maltas: 7, ventajas: 3 });
const pal = leerMetas(JSON.stringify({ porAbrir: ['palabra9', 'palabra', 'palabra123', 'malta'], maltas: 1, tablas: 0, ventajas: 0 }), hoy);
assert.deepEqual(pal.porAbrir, ['palabra9', 'malta']);
const salio = abrirPendiente(pal, () => 0);
assert.deepEqual([salio.tipo, salio.chapas, pal.maltas, pal.tablas, pal.ventajas], ['palabra9', 1800, 8, 3, 0]);
assert.match(salio.texto, /1\.?800 chapas · 7 Maltas · 3 tablas/);

console.log('metas: todo bien');
