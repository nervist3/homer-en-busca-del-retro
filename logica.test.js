import assert from 'node:assert/strict';
import { premioCaja, DURACION, premioRaspando, nivelDe, choca, fila, leerMejoras, comprar, duracionDe, PRECIOS, METROS_POR_NIVEL as N, velocidadDe, SUBIDA, loQueFalto, velocidadReal, TOPE, TOPE_TURBO } from './logica.js';

assert.equal(nivelDe(0), 1);
assert.equal(nivelDe(N - 1), 1);
assert.equal(nivelDe(N), 2);
assert.equal(nivelDe(N * 3), 4);
assert.equal(N, 2200);

assert.equal(velocidadDe(0), 14);
assert.equal(velocidadDe(N - 1), 19);
assert.equal(velocidadDe(N), 19, 'al cambiar de nivel no salta');
assert.equal(velocidadDe(N + SUBIDA), 21.5);
assert.equal(velocidadDe(N * 2 + 500), 24);
assert.equal(velocidadDe(N * 3 + 500), 26.5, 'URBE de noche');
assert.equal(velocidadDe(N * 4 + 500), TOPE, 'tope en la persecución');
assert.equal(velocidadReal(N * 4 + 500, 1.5), TOPE_TURBO, 'la Monster tampoco pasa de su tope');
assert.equal(velocidadReal(0, 1.5), 21);
for (let m = 1, antes = 14; m < N * 6; m++) { const v = velocidadDe(m); assert.ok(v >= antes && v - antes < 0.1, `salto en ${m} m`); antes = v; }

assert.deepEqual(loQueFalto(900, 0, 1800), ['Siguiente escenario: Paseo de La Chinita, a 400 m'], 'sin récord previo');
assert.equal(loQueFalto(900.7, 1000, 0)[0], 'Te faltaron 100 puntos para tu récord');
assert.equal(loQueFalto(1000, 1000, 0)[0], 'Te faltaron 1 puntos para tu récord');
assert.equal(loQueFalto(1001, 1000, 0)[0], '🏆 ¡Nuevo récord!');
assert.match(loQueFalto(0, 0, N)[0], /Casco Central, a 2.?200 m/);
assert.equal(loQueFalto(0, 0, N * 3 - 100)[0], 'Siguiente escenario: URBE de noche, a 100 m');
assert.equal(loQueFalto(0, 0, N * 4 - 100)[0], 'La persecución final de Bana, a 100 m');
assert.equal(loQueFalto(0, 0, N * 4)[0], '¡Ya estabas persiguiendo a Bana!');

assert.ok(choca('bajo', 0, false));
assert.ok(!choca('bajo', 1.5, false));
assert.ok(choca('alto', 0, false));
assert.ok(choca('alto', 1.5, false), 'saltar no libra un obstáculo alto');
assert.ok(!choca('alto', 0, true));
assert.ok(choca('bloque', 0, true));
for (const t of ['bajo', 'alto', 'bloque']) assert.ok(!choca(t, 3.5, false), 'volando se pasa todo');

for (let i = 0; i < 20000; i++) {
  const f = fila(1 + (i % 6));
  assert.ok(f.length >= 1 && f.length <= 3);
  assert.equal(new Set(f.map(o => o.carril)).size, f.length);
  assert.ok(f.filter(o => o.tipo === 'bloque').length <= 2, 'queda un carril pasable');
}
const cero = leerMejoras(null);
assert.deepEqual(cero, { monster: 0, empanada: 0, verity: 0, iman: 0, doble: 0, zapatos: 0 });
assert.deepEqual(leerMejoras('basura{'), cero);
assert.deepEqual(leerMejoras('{"monster":99,"empanada":-3,"verity":"2","otro":1}'), { monster: 5, empanada: 0, verity: 2, iman: 0, doble: 0, zapatos: 0 });
assert.equal(comprar(99, cero, 'monster'), null);
const c = comprar(100, cero, 'monster');
assert.deepEqual(c, { chapas: 0, niveles: { ...cero, monster: 1 } });
assert.equal(cero.monster, 0, 'no cambia lo anterior');
assert.equal(comprar(1e9, { ...cero, verity: PRECIOS.length }, 'verity'), null, 'tope');
assert.equal(duracionDe('verity', cero), 20);
assert.equal(duracionDe('monster', c.niveles), 10);
assert.deepEqual([1, 3, 5, 9].map(n => premioRaspando(n, 2)), [1000, 3000, 5000, 5000]);
assert.equal(premioRaspando(0, 1), 500);
assert.ok(choca('hueco', 0, true) && !choca('hueco', 0.5, false));
assert.ok(choca('perro', 0, false) && !choca('perro', 1.2, false));
for (let i = 0; i < 3000; i++) { const r = premioCaja(); assert.ok(r.tipo === 'tabla' || r.tipo in DURACION || (r.tipo === 'chapas' && r.cantidad >= 20 && r.cantidad <= 80)); }
console.log('logica: todo bien');

// tanda 5: noche, lluvia y trampolín
import { climaEn, CICLO, ALTURA_TRAMPOLIN } from './logica.js';
assert.deepEqual(climaEn(0), { lluvia: 0, noche: 0, rayos: 0 });
assert.equal(climaEn(420).lluvia, 1);
assert.equal(climaEn(CICLO + 1000).noche, 1, 'se repite');
for (let m = 0; m < CICLO; m++) { const c = climaEn(m); assert.ok(c.lluvia >= 0 && c.lluvia <= 1 && c.noche >= 0 && c.noche <= 1 && !(c.lluvia && c.noche)); }
// la buseta está 9 m después del trampolín (largo 0 + medio metro de margen): se pasa por encima a cualquier velocidad
const g = 8 * 1.9 / 0.75 ** 2, v = Math.sqrt(2 * g * ALTURA_TRAMPOLIN);
for (let vel = 14; vel <= 36; vel++) { const s = 9 / vel; assert.ok(v * s - g * s * s / 2 >= 2.8, `con velocidad ${vel} choca`); }
console.log('tanda 5: todo bien');

// sensación de juego (versión 10)
import { ladeoCamara, aperturaDe, sacudida, deformacion, DEFORMA, pisoBajo, RACHA, siguienteRacha, volumenMusica, graciaAlAterrizar, GRACIA_CAIDA, reintentaConEspacio } from './logica.js';
const grados = r => Math.round(r * 180 / Math.PI * 1000) / 1000;
assert.equal(grados(ladeoCamara(0.2, 1)), -3);
assert.equal(grados(ladeoCamara(0.2, -1)), 3);
assert.ok(!ladeoCamara(0, 1) && !ladeoCamara(0.2, 0), 'sin cambio de carril no hay giro');
assert.deepEqual([aperturaDe(14, false), aperturaDe(10, false), aperturaDe(19, false), aperturaDe(24, false), aperturaDe(36, true), aperturaDe(14, true)], [60, 60, 69, 78, 78, 64]);
assert.ok(!sacudida(0));
for (let r = 0; r <= 0.25; r += 0.005) assert.ok(Math.abs(sacudida(r)) <= 0.125, 'la sacudida es pequeña');
assert.deepEqual(deformacion(0, 0), [1, 1]);
const [anchoS, altoS] = deformacion(0, DEFORMA / 2), [anchoC, altoC] = deformacion(DEFORMA / 2, 0);
assert.ok(altoS > 1 && anchoS < 1, 'al saltar se estira');
assert.ok(altoC < 1 && anchoC > 1, 'al caer se aplasta');
assert.deepEqual([pisoBajo(0, 3), pisoBajo(2.2, 3.5), pisoBajo(2.2, 2.2), pisoBajo(2.2, 0)], [0, 2.2, 2.2, 0]);
assert.equal(RACHA, 0.5);
assert.deepEqual([siguienteRacha(3, 0.1), siguienteRacha(3, 0)], [4, 0]);
assert.ok(volumenMusica(true) < volumenMusica(false));
assert.equal(GRACIA_CAIDA, 0.8);
assert.deepEqual([graciaAlAterrizar(0, true), graciaAlAterrizar(1.5, true), graciaAlAterrizar(0, false), graciaAlAterrizar(0.3, false)], [0.8, 1.5, 0, 0.3]);
const espacio = { tecla: ' ', repetida: false, modo: 'fin', visible: true, bloqueado: false, enControl: false };
assert.ok(reintentaConEspacio(espacio) && reintentaConEspacio({ ...espacio, modo: 'revivir' }));
for (const cambio of [{ tecla: 'Enter' }, { repetida: true }, { visible: false }, { bloqueado: true }, { enControl: true },
  ...['inicio', 'pausa', 'tienda', 'misiones', 'perfil', 'victoria'].map(modo => ({ modo }))])
  assert.ok(!reintentaConEspacio({ ...espacio, ...cambio }), JSON.stringify(cambio));
console.log('sensación: todo bien');

// efectos grabados (versión 12)
import { SFX, tonoChapa, variarTono } from './logica.js';
assert.deepEqual([0, 1, 5, 15, 16, 999].map(tonoChapa), [1, 1.04, 1.2, 1.6, 1.6, 1.6]);
assert.equal(tonoChapa(siguienteRacha(9, 0)), 1, 'tras la pausa vuelve a 1');
assert.equal(variarTono(() => 0), 0.94);
assert.ok(Math.abs(variarTono(() => 0.5) - 1) < 1e-9 && Math.abs(variarTono(() => 1) - 1.06) < 1e-9);
for (let i = 0; i < 100; i++) { const v = variarTono(); assert.ok(v >= 0.94 && v <= 1.06); }
const queda = volumenMusica(true) / volumenMusica(false);
assert.ok(queda >= 0.3 && queda <= 0.35, 'con voz la música queda entre 30 y 35 %');
assert.equal(Object.keys(SFX).length, 19); // sin el pedo desde la versión 24
console.log('efectos: todo bien');

// pasos y bucle de la música (versión 13)
import { APOYOS, pisada, bordesBucle } from './logica.js';
const CICLO_CORRER = 0.6333;
for (const cuadros of [20, 30, 60, 144]) for (const ritmo of [1, 1.45, 1.7]) {
  let t = 0, pasos = 0;
  for (let i = 0; i < Math.round(CICLO_CORRER * 10 / ritmo * cuadros); i++) {
    const ahora = (t + ritmo / cuadros) % CICLO_CORRER;
    if (pisada(t, ahora)) pasos++;
    t = ahora;
  }
  assert.ok(Math.abs(pasos - 20) <= 1, `dos pasos por ciclo: ${[cuadros, ritmo, pasos]}`);
}
assert.ok(!pisada(0.1, 0.1) && !pisada(0.2, 0.3) && pisada(0.6, 0.12) && pisada(0.4, 0.05), 'sin repetir y dando la vuelta');
assert.ok(Math.abs(APOYOS[1] - APOYOS[0] - CICLO_CORRER / 2) < 0.01, 'apoyos repartidos en el ciclo');
assert.deepEqual(bordesBucle(32, 32), [0, 0]);
assert.deepEqual(bordesBucle(32, undefined), [0, 0], 'sin duración conocida');
const [ini, fin] = bordesBucle(32.05, 32);
assert.ok(ini > 0.02 && ini < 0.03 && Math.abs(fin - ini - 32) < 1e-9);
assert.ok(bordesBucle(32.01, 32)[1] <= 32.01 + 1e-9, 'el fin no se sale del audio');
console.log('pasos y bucle: todo bien');

// control (versión 11): altura de la cámara y deslizar pedido en el aire
import { alturaCamara, caidaRapida, DESLIZ, restoDesliz } from './logica.js';
// misma altura al cabo de un segundo a 30 o 120 cuadros
const tras = cuadros => { let a = 0; for (let i = 0; i < cuadros; i++) a = alturaCamara(a, 2.2, 1 / cuadros); return a; };
assert.ok(Math.abs(tras(30) - tras(120)) < 1e-9 && Math.abs(tras(60) - 0.99) < 0.01);
assert.ok(alturaCamara(0, 2.2, 1 / 60) < 0.15, 'un cambio brusco de piso no mueve la cámara de golpe');
// encuadre a la altura de Homer con la cámara del juego: (0, 3.8, 6.2) mirando a (0, 1.2, -6), campo 60 (el más cerrado)
const inclinacion = Math.atan(2.6 / 12.2), medio = 30 * Math.PI / 180;
const arriba = 3.8 + 6.2 * Math.tan(medio - inclinacion), abajo = 3.8 - 6.2 * Math.tan(medio + inclinacion);
const gravedad = 8 * 1.9 / 0.75 ** 2;
for (const cuadros of [20, 30, 60, 144]) for (const [piso, alto] of [[0, 1.9], [2.2, 1.9], [0, 3.6], [2.2, 3.6], [0, 4.6]]) for (const picada of [false, true]) {
  const dt = 1 / cuadros;
  let y = piso, vy = Math.sqrt(2 * gravedad * alto), a = piso * 0.45, antes = a;
  for (let t = 0; t < 2.5; t += dt) {
    if (picada && vy < 0) vy = Math.min(vy, -16);
    vy -= gravedad * dt; y = Math.max(0, y + vy * dt); // salta (desde la calle o un techo) y vuelve a la calle
    a = alturaCamara(a, y, dt);
    assert.ok(y + 2.3 < arriba + a && y > abajo + a + 0.3, `se sale del encuadre: ${[cuadros, piso, alto, picada, y, a]}`);
    assert.ok(Math.abs(a - antes) <= 20 * dt, 'sin tirones');
    antes = a;
  }
  assert.ok(a < 0.01, 'vuelve a la altura de la calle');
}
// deslizar: en el aire no se gasta más allá de agacharse; en el piso se cumple lo que queda
let resto = DESLIZ;
for (let i = 0; i < 120; i++) resto = restoDesliz(resto, false, 1 / 60);
assert.ok(resto >= DESLIZ * 0.8 && resto < DESLIZ, 'tras 2 s cayendo sigue casi entero');
let enPiso = 0;
for (; resto > 0; enPiso++) resto = restoDesliz(resto, true, 1 / 60);
assert.ok(enPiso / 60 >= 0.55);
assert.equal(restoDesliz(0, false, 0.1), 0, 'sin pedirlo no aparece');
assert.equal(restoDesliz(0.2, false, 0.1), 0.2, 'al salirse de un techo se guarda para el piso');
const alCaer = alto => -Math.sqrt(2 * gravedad * alto);
assert.equal(caidaRapida(alCaer(1.9), false), false, 'el salto normal no saca líneas');
assert.equal(caidaRapida(-16, false), true, 'bajada de golpe');
assert.equal(caidaRapida(alCaer(3.6), false), true, 'súper salto');
assert.equal(caidaRapida(-16, true), false, 'en el piso no');
console.log('control: todo bien');

{
  const { resumenCuadros } = await import('./logica.js');
  const { default: assert } = await import('node:assert/strict');
  assert.equal(resumenCuadros([16, 16]), null);
  assert.deepEqual(resumenCuadros([...Array(29).fill(16), 80]), { fps: 55, peor: 80 });
  console.log('medidor: todo bien');
}

{
  const { nitidez, vigilarFluidez, LENTOS_SEGUIDOS } = await import('./logica.js');
  const { default: assert } = await import('node:assert/strict');
  assert.equal(nitidez(3, false), 1.5);
  assert.equal(nitidez(3, true), 1.25);
  assert.equal(nitidez(1, true), 1, 'nunca sube por encima de la pantalla');
  const jugar = (v, ms, segundos) => { let pide = false; for (let t = 0; t < segundos * 1000; t += ms) pide = vigilarFluidez(v, ms) || pide; return pide; };
  const v = { tiempo: 0, cuadros: 0, lentos: 0 };
  assert.equal(jugar(v, 16.7, 30), false, '60 fps: nunca');
  assert.equal(jugar(v, 28, LENTOS_SEGUIDOS - 1.5), false, 'a 36 fps, pero poco rato');
  assert.equal(jugar(v, 16.7, 1.5), false, 'un segundo bueno vuelve a empezar la cuenta');
  assert.equal(jugar(v, 28, LENTOS_SEGUIDOS - 1.5), false);
  assert.equal(jugar(v, 28, 3), true, 'lento sostenido');
  const w = { tiempo: 0, cuadros: 0, lentos: 0 };
  assert.equal(jugar(w, 400, 20), false, 'cuadros de pausa o carga no cuentan');
  console.log('ahorro: todo bien');
}

{
  const { estallidoDe, poderDeEstela, viento } = await import('./logica.js');
  const { default: assert } = await import('node:assert/strict');
  const normal = estallidoDe(false, false), ahorro = estallidoDe(true, false), calma = estallidoDe(false, true);
  assert.ok(normal.particulas >= 35 && normal.particulas <= 50 && normal.destello);
  assert.ok(normal.pausa >= 0.025 && normal.pausa <= 0.03);
  assert.ok(ahorro.particulas < 25 && !ahorro.destello, 'ahorro: menos partículas y sin destello');
  assert.ok(!calma.destello && calma.pausa === 0, 'reducir movimiento: sin destello ni pausa');
  assert.equal(poderDeEstela({}), null);
  assert.equal(poderDeEstela({ monster: 0, iman: 0 }), null, 'un poder gastado no pinta');
  assert.equal(poderDeEstela({ empanada: 3 }), 'empanada', 'volando');
  assert.equal(poderDeEstela({ iman: 2, verity: 1 }), 'verity');
  assert.deepEqual([viento(0), viento(14), viento(19), viento(24), viento(36)], [0, 0, 0.5, 1, 1]);
  console.log('estallidos y velocidad: todo bien');
}

// cuenta regresiva para revivir
import { PLAZO_REVIVIR, restoRevivir } from './logica.js';
assert.equal(PLAZO_REVIVIR, 5);
assert.equal(restoRevivir(5, 1, false), 4);
assert.equal(restoRevivir(5, 1, true), 5, 'bloqueada u oculta no corre');
assert.equal(restoRevivir(0.02, 0.05, false), 0);
console.log('revivir: todo bien');

// el carro bajo se salta, pero se choca mientras se pase por encima de todo su largo
import { cruza, ALTO_CARRO } from './logica.js';
assert.ok(choca('carro', ALTO_CARRO - 0.01, true) && !choca('carro', ALTO_CARRO, false));
assert.ok(cruza(3, 3.1, 2.8) && !cruza(3.6, 3.7, 2.8) && cruza(0.6, 0.7) && !cruza(0.8, 0.9));
console.log('carro bajo: todo bien');
