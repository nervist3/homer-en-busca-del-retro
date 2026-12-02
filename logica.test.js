import assert from 'node:assert/strict';
import { faltaMarca, MARCA_MINIMA, premioCaja, DURACION, premioRaspando, gestoNuevo, pasarGesto, porUnPelo, PELO, PELO_REPOSO, nivelDe, choca, fila, leerMejoras, comprar, duracionDe, PRECIOS, METROS_POR_NIVEL as N, velocidadDe, SUBIDA, loQueFalto, velocidadReal, TOPE, TOPE_TURBO, volar, GRAVEDAD, GRAVEDAD_BAJA, PESO_CAIDA, ALTURA_SALTO, SALTO, duracionSalto, IMPULSO, zancadaDe, calleDe } from './logica.js';

// versión 60: calle de casas 3D, continua, sin dos iguales seguidas (tampoco al dar la vuelta) y con las plazas libres
for (const sitio of ['paseo', 'casco']) for (const lado of [-1, 1]) {
  const calle = calleDe(sitio, lado), seguidas = calle.flatMap(h => h?.casas ?? []);
  assert.equal(calle.length, 20);
  assert.ok(seguidas.every((c, i) => c !== seguidas[(i + 1) % seguidas.length]), `${sitio} ${lado}: ${seguidas}`);
  assert.equal(new Set(seguidas).size, 8, 'salen las ocho');
  assert.ok(calle.every(h => !h || (h.casas.length === 1 ? h.casas[0] < 4 : h.casas.length === 2 && h.casas.every(c => c >= 4))));
  assert.ok(calle.filter(h => !h).length <= 7);
}
assert.ok([11, 12, 13, 14].every(i => !calleDe('casco', -1)[i] && !calleDe('paseo', -1)[i]));

// versión 83: marca de la carrera más larga
assert.equal(faltaMarca(0, 0), null, 'sin marca todavía');
assert.equal(faltaMarca(MARCA_MINIMA - 1, 0), null);
assert.equal(faltaMarca(1000, 700.5), 300);
assert.equal(faltaMarca(1000, 999.9), 1);
assert.equal(faltaMarca(1000, 1500), 0);

assert.equal(nivelDe(0), 1);
assert.equal(nivelDe(N - 1), 1);
assert.equal(nivelDe(N), 2);
assert.equal(nivelDe(N * 3), 4);
assert.equal(N, 2200);

assert.equal(velocidadDe(0), 16, 'arranque: 15 % más que 14');
assert.ok(Math.abs(velocidadDe(N - 1) - 21) < 0.01, 'el Puente acaba en 21');
assert.equal(velocidadDe(N), 21, 'al cambiar de nivel no salta');
assert.ok(Math.abs(velocidadDe(N + SUBIDA) - 22.5) < 0.1, 'y en seguida da el tirón');
assert.equal(velocidadDe(N * 1.5), 24, 'dentro de cada escenario sigue acelerando');
assert.equal(velocidadDe(N * 2.5), 28);
assert.ok(Math.abs(velocidadDe(N * 3.5) - 30.6) < 1e-9, 'URBE de noche');
for (let n = 0; n < 4; n++) assert.ok(velocidadDe(N * (n + 1) - 1) - velocidadDe(N * n + SUBIDA) >= 1, `en el escenario ${n + 1} se nota que acelera`);
assert.ok(velocidadDe(500) <= 17.2, 'el primer medio minuto sigue suave');
assert.equal(velocidadDe(N * 4 + 500), TOPE, 'tope en la persecución');
assert.equal(velocidadReal(N * 4 + 500, 1.5), TOPE_TURBO, 'la Monster tampoco pasa de su tope');
assert.equal(velocidadReal(0, 1.5), 24);
assert.ok(TOPE === 32 && TOPE_TURBO === 38);
for (let m = 1, antes = 16; m < N * 6; m++) { const v = velocidadDe(m); assert.ok(v >= antes && v - antes < 0.1, `salto en ${m} m`); antes = v; }
// la curva nunca queda por debajo de la original (arrancaba en 14)
for (let m = 0; m < N; m++) assert.ok(velocidadDe(m) >= 14 + Math.min(5, m / 300), `${m} m`);
// las piernas: en proporción a la velocidad desde el arranque (antes 1,01 a 14 m/s), con tope
assert.ok(Math.abs(zancadaDe(16) / (0.4 + 14 / 23) - 16 / 14) < 0.02);
assert.ok(zancadaDe(32) > zancadaDe(28) && zancadaDe(32) < 1.9 && zancadaDe(38) === 1.9);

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
assert.equal(comprar(PRECIOS[0] - 1, cero, 'monster'), null);
const c = comprar(PRECIOS[0], cero, 'monster');
assert.deepEqual(c, { chapas: 0, niveles: { ...cero, monster: 1 } });
assert.equal(cero.monster, 0, 'no cambia lo anterior');
assert.equal(comprar(1e9, { ...cero, verity: PRECIOS.length }, 'verity'), null, 'tope');
assert.equal(duracionDe('verity', cero), 20);
assert.equal(duracionDe('monster', c.niveles), 10);
assert.deepEqual([1, 3, 5, 9].map(n => premioRaspando(n, 2)), [1000, 3000, 5000, 5000]);
assert.equal(premioRaspando(0, 1), 500);
// por un pelo saltando o deslizándose: gesto recién hecho, que libre de verdad y sin repetir seguido
{
  const quieto = { fresco: 0, reposo: 0 }, g = gestoNuevo(quieto);
  assert.equal(g.fresco, PELO);
  assert.ok(porUnPelo('bajo', 1, false, g, quieto) && porUnPelo('hueco', 0.5, false, g, quieto) && porUnPelo('carro', 1, false, g, quieto, 1.1));
  assert.ok(porUnPelo('alto', 0, true, quieto, g));
  assert.ok(!porUnPelo('bajo', 0.5, false, g, quieto), 'si choca no hay premio');
  assert.ok(!porUnPelo('alto', 0, true, g, quieto), 'bajo la valla cuenta deslizarse, no saltar');
  assert.ok(!porUnPelo('alto', 3, false, g, g), 'ni pasarle por encima');
  assert.ok(!porUnPelo('bloque', 3, false, g, g, 2.1), 'a los vehículos altos se les premia al cambiar de carril');
  pasarGesto(g, PELO + 0.01);
  assert.ok(!porUnPelo('bajo', 1, false, g, quieto), 'con tiempo de sobra no es por un pelo');
  let s = gestoNuevo(quieto);
  for (let i = 0; i < 30; i++) { pasarGesto(s, 0.15); s = gestoNuevo(s); assert.equal(s.fresco, 0, 'deslizando sin parar no paga'); }
  pasarGesto(s, PELO_REPOSO);
  assert.equal(gestoNuevo(s).fresco, PELO);
}
assert.ok(choca('hueco', 0, true) && !choca('hueco', 0.5, false));
assert.ok(choca('perro', 0, false) && !choca('perro', 1.2, false));
for (let i = 0; i < 3000; i++) { const r = premioCaja(); assert.ok(r.tipo === 'tabla' || r.tipo in DURACION || (r.tipo === 'chapas' && r.cantidad >= 20 && r.cantidad <= 80)); }
console.log('logica: todo bien');

// tanda 5: noche, lluvia y trampolín
import { climaEn, CICLO, ALTURA_TRAMPOLIN } from './logica.js';
assert.deepEqual(climaEn(0), { lluvia: 0, noche: 0, rayos: 0, ocaso: 0 });
assert.equal(climaEn(760).ocaso, 1, 'el ocaso llega antes de la noche');
assert.equal(climaEn(420).ocaso, 0, 'con lluvia no hay ocaso');
assert.equal(climaEn(420).lluvia, 1);
assert.equal(climaEn(CICLO + 1000).noche, 1, 'se repite');
for (let m = 0; m < CICLO; m++) { const c = climaEn(m); assert.ok(c.lluvia >= 0 && c.lluvia <= 1 && c.noche >= 0 && c.noche <= 1 && !(c.lluvia && c.noche)); }
// la buseta está 9 m después del trampolín (largo 0 + medio metro de margen): se pasa por encima a cualquier velocidad
const v = Math.sqrt(2 * GRAVEDAD * ALTURA_TRAMPOLIN);
// (contado desde el rebote: de la trompa, a 9 m, hasta la cola del suelto más largo, 0,7 + 0,7 + 2,1 después)
for (let vel = 14; vel <= 38; vel++) for (let x = 9; x <= 12.5; x += 0.25) assert.ok(volar(0, v, x / vel)[0] >= 2.8, `con velocidad ${vel} choca a ${x} m`);
console.log('tanda 5: todo bien');

// sensación de juego (versión 10)
import { ladeoCamara, aperturaDe, sacudida, deformacion, DEFORMA, pisoBajo, RACHA, siguienteRacha, volumenMusica, graciaAlAterrizar, GRACIA_CAIDA, reintentaConEspacio } from './logica.js';
const grados = r => Math.round(r * 180 / Math.PI * 1000) / 1000;
assert.equal(grados(ladeoCamara(0.2, 1)), -3);
assert.equal(grados(ladeoCamara(0.2, -1)), 3);
assert.ok(!ladeoCamara(0, 1) && !ladeoCamara(0.2, 0), 'sin cambio de carril no hay giro');
assert.deepEqual([aperturaDe(13, false), aperturaDe(10, false), aperturaDe(22.5, false), aperturaDe(32, false), aperturaDe(38, true), aperturaDe(13, true)], [61, 61, 70.5, 80, 80, 65]);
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
import { hayFuegos } from './logica.js';
assert.deepEqual([1, 2, 3, 4].map(n => hayFuegos(n, { ahorro: false, calma: false })), [false, true, false, true]);
assert.ok(!hayFuegos(4, { ahorro: true, calma: false }) && !hayFuegos(4, { ahorro: false, calma: true }));
import { puedeSaltar, COYOTE, premioRacha, CADA_RACHA } from './logica.js';
assert.deepEqual([puedeSaltar(true, 0), puedeSaltar(false, COYOTE), puedeSaltar(false, 0), puedeSaltar(false, -1)], [true, true, false, false]);
assert.deepEqual([1, CADA_RACHA - 1, CADA_RACHA, CADA_RACHA * 2, CADA_RACHA * 9].map(n => premioRacha(n, 2)), [0, 0, 2000, 4000, 10000]);
assert.deepEqual([0, 1, 5, 15, 16, 999].map(tonoChapa), [1, 1.04, 1.2, 1.6, 1.6, 1.6]);
assert.equal(tonoChapa(siguienteRacha(9, 0)), 1, 'tras la pausa vuelve a 1');
assert.equal(variarTono(() => 0), 0.94);
assert.ok(Math.abs(variarTono(() => 0.5) - 1) < 1e-9 && Math.abs(variarTono(() => 1) - 1.06) < 1e-9);
for (let i = 0; i < 100; i++) { const v = variarTono(); assert.ok(v >= 0.94 && v <= 1.06); }
const queda = volumenMusica(true) / volumenMusica(false);
assert.ok(queda >= 0.3 && queda <= 0.35, 'con voz la música queda entre 30 y 35 %');
assert.equal(Object.keys(SFX).length, 20); // sin el pedo desde la versión 24; con la corneta desde la 35
console.log('efectos: todo bien');

// pasos y bucle de la música (versión 13)
import { APOYOS, SPRINT, pisada, bordesBucle, posicionBucle } from './logica.js';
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
const CICLO_SPRINT = 16 / 30;
assert.ok(Math.abs(SPRINT.apoyos[1] - SPRINT.apoyos[0] - CICLO_SPRINT / 2) < 0.01, 'sprint: apoyos repartidos en su ciclo');
assert.ok(pisada(0.5, 0.05, SPRINT.apoyos) && pisada(0.25, 0.3, SPRINT.apoyos) && !pisada(0.05, 0.25, SPRINT.apoyos), 'sprint: un paso por apoyo');
assert.deepEqual(bordesBucle(32, 32), [0, 0]);
assert.deepEqual(bordesBucle(32, undefined), [0, 0], 'sin duración conocida');
const [ini, fin] = bordesBucle(32.05, 32);
assert.ok(ini > 0.02 && ini < 0.03 && Math.abs(fin - ini - 32) < 1e-9);
assert.ok(bordesBucle(32.01, 32)[1] <= 32.01 + 1e-9, 'el fin no se sale del audio');
assert.deepEqual(bordesBucle(110.2, [0, 109.6]), [0, 109.6]);
assert.deepEqual(bordesBucle(100, [0.2, 101]), [0.2, 100], 'el fin no se sale del audio');
assert.equal(posicionBucle(2, 3, 1, 0, 10), 5);
assert.ok(Math.abs(posicionBucle(9, 4, 1.5, 1, 11) - 5) < 1e-9, 'da la vuelta dentro del bucle, con otro ritmo');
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
for (const cuadros of [20, 30, 60, 144]) for (const [piso, alto] of [[0, 1.9], [2.2, 1.9], [0, 3.6], [2.2, 3.6], [0, 4.6]]) for (const picada of [false, true]) {
  const dt = 1 / cuadros;
  let y = piso, vy = Math.sqrt(2 * GRAVEDAD * alto), a = piso * 0.45, antes = a;
  for (let t = 0; t < 2.5; t += dt) {
    if (picada && vy < 0) vy = Math.min(vy, -16);
    [y, vy] = volar(y, vy, dt); y = Math.max(0, y); // salta (desde la calle o un techo) y vuelve a la calle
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
assert.ok(DESLIZ === 0.55 && enPiso / 60 >= DESLIZ * 0.8);
assert.equal(restoDesliz(0, false, 0.1), 0, 'sin pedirlo no aparece');
assert.equal(restoDesliz(0.2, false, 0.1), 0.2, 'al salirse de un techo se guarda para el piso');
const alCaer = alto => -Math.sqrt(2 * GRAVEDAD_BAJA * alto);
assert.equal(caidaRapida(alCaer(1.9), false), false, 'el salto normal no saca líneas');
assert.equal(caidaRapida(-16, false), true, 'bajada de golpe');
assert.equal(caidaRapida(alCaer(3.6), false), true, 'súper salto');
assert.deepEqual([2.2, 3.0].map(h => caidaRapida(alCaer(h), false)), [false, true], 'como antes: rueda al caer del cava, no de un bus');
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
  const { estallidoDe, viento } = await import('./logica.js');
  const { default: assert } = await import('node:assert/strict');
  const normal = estallidoDe(false, false), ahorro = estallidoDe(true, false), calma = estallidoDe(false, true);
  assert.ok(normal.particulas === 60 && normal.destello);
  assert.ok(normal.pausa >= 0.025 && normal.pausa <= 0.03);
  assert.ok(ahorro.particulas < 25 && !ahorro.destello, 'ahorro: menos partículas y sin destello');
  assert.ok(!calma.destello && calma.pausa === 0 && calma.calma && !normal.calma, 'reducir movimiento: sin destello ni pausa, y suave');
  assert.deepEqual([viento(0), viento(13), viento(22.5), viento(32), viento(38)], [0, 0, 0.5, 1, 1]);
  console.log('estallidos y velocidad: todo bien');
}

// cuenta regresiva para revivir
import { PLAZO_REVIVIR, restoRevivir } from './logica.js';
assert.equal(PLAZO_REVIVIR, 5);
assert.equal(restoRevivir(5, 1, false), 4);
assert.equal(restoRevivir(5, 1, true), 5, 'bloqueada u oculta no corre');
assert.equal(restoRevivir(0.02, 0.05, false), 0);
console.log('revivir: todo bien');

// vehículos: encima no se choca (con perdón); por debajo sí, y a los altos no se sube de un salto desde la calle
import { cruza, seApoya, PERDON, ALTURA_SALTO as SALTA } from './logica.js';
import { ALTO_CARRO, ALTO_SUELTO, techoSuelto } from './marcha.js';
assert.ok(choca('carro', ALTO_CARRO - PERDON - 0.01, true, ALTO_CARRO) && !choca('carro', ALTO_CARRO - PERDON, false, ALTO_CARRO));
assert.ok(choca('carro', 0, true, ALTO_CARRO), 'desde la calle sin saltar, choca');
for (const alto of ALTO_SUELTO) {
  assert.ok(alto > SALTA && !seApoya(alto, SALTA) && choca('bloque', SALTA, false, alto), `de un salto no se sube a ${alto}`);
  assert.ok(seApoya(alto, alto) && seApoya(alto, Math.max(alto - PERDON, SALTA + 0.05)) && seApoya(alto, alto + 1), `cayendo encima de ${alto}`);
}
assert.ok(techoSuelto({ tipo: 'bloque', modelo: 1 }) === ALTO_SUELTO[1] && techoSuelto({ tipo: 'bloque' }) && !techoSuelto({ tipo: 'bajo' }));
assert.ok(cruza(3, 3.1, 2.8) && !cruza(3.6, 3.7, 2.8) && cruza(0.6, 0.7) && !cruza(0.8, 0.9));
console.log('carro bajo: todo bien');

// el salto: sube a 1,9, baja con más peso, dura entre 0,65 y 0,75 s y sale igual a cualquier velocidad de cuadros
{
  assert.ok(PESO_CAIDA >= 1.3 && PESO_CAIDA <= 1.65 && Math.abs(GRAVEDAD_BAJA / GRAVEDAD - PESO_CAIDA) < 1e-9);
  assert.ok(SALTO >= 0.65 && SALTO <= 0.75 && Math.abs(duracionSalto(ALTURA_SALTO) - SALTO) < 1e-9);
  const arriba = IMPULSO / GRAVEDAD;
  assert.ok(Math.abs(volar(0, IMPULSO, arriba)[0] - ALTURA_SALTO) < 1e-9, 'lo más alto no cambia');
  assert.ok(Math.abs(volar(0, IMPULSO, SALTO)[0]) < 1e-9, 'toca el piso justo a los SALTO segundos');
  assert.ok(SALTO - arriba < arriba, 'baja más rápido de lo que sube');
  for (const cuadros of [20, 30, 60]) {
    let y = 0, vy = IMPULSO, alto = 0;
    for (let i = 1; i / cuadros <= 0.65; i++) {
      [y, vy] = volar(y, vy, 1 / cuadros);
      alto = Math.max(alto, y);
      assert.ok(Math.abs(y - volar(0, IMPULSO, i / cuadros)[0]) < 1e-9, `${cuadros} cuadros: misma trayectoria`);
    }
    // nunca pasa de ALTURA_SALTO: de eso depende que del piso no se suba a un bus (tramos.js)
    assert.ok(alto <= ALTURA_SALTO + 1e-9 && alto > ALTURA_SALTO - 0.04, `${cuadros} cuadros: ${alto}`);
  }
  console.log('salto: todo bien');
}
// deslizando se pasa una valla a cualquier velocidad y cuadros: dura mucho más que el cruce
{
  const { cruza } = await import('./logica.js');
  for (const cuadros of [20, 30, 60]) for (let vel = 16; vel <= 36; vel++) {
    let resto = DESLIZ, antes = -0.7 - vel / cuadros, cruzados = 0;
    // se pide justo antes de llegar y también 0,35 s antes
    for (const margen of [0, 0.35]) {
      resto = DESLIZ; antes = -0.7 - vel * margen - 0.01; cruzados = 0;
      for (let z = antes + vel / cuadros; antes <= 0.7; antes = z, z += vel / cuadros) {
        resto = restoDesliz(resto, true, 1 / cuadros);
        if (cruza(antes, z)) { cruzados++; assert.ok(!choca('alto', 0, resto > 0), `${vel} m/s, ${cuadros} cuadros, ${margen} s`); }
      }
      assert.ok(cruzados > 0);
    }
  }
  console.log('deslizar bajo las vallas: todo bien');
}
// choque, ladeo y cámara en vuelo
{
  const { zDeChoque, SALIENTE, HOLGURA_CHOQUE, ladeoCuerpo, seguirCamara, ANCHO, deformacion, DEFORMA } = await import('./logica.js');
  for (const tipo in SALIENTE) for (const z of [-3, -0.7, 0, 0.7, 2]) {
    const final = zDeChoque(tipo, z);
    assert.ok(final <= z && final + SALIENTE[tipo] <= -HOLGURA_CHOQUE + 1e-9, `${tipo} en ${z}`);
  }
  assert.equal(zDeChoque('hueco', 0.3), 0.3, 'el hueco no se mueve');
  const { vueloChoque, VUELO } = await import('./logica.js');
  assert.deepEqual(vueloChoque(0, 2, 0), { base: 2, y: 2, z: 0 }, 'el vuelo empieza donde chocó');
  assert.ok(vueloChoque(VUELO.aire / 2, 0, 0).y >= 1, 'sube al menos un metro');
  for (const [y0, piso] of [[0, 0], [1.9, 0], [3, 3], [0, 2.5]]) for (let s = 0; s <= 1.2; s += 1 / 60) {
    const v = vueloChoque(s, y0, piso);
    assert.ok(v.y >= Math.min(y0, piso) - 1e-9 && v.z >= 0 && v.z <= VUELO.atras, 'sin hundirse en el piso');
  }
  assert.deepEqual(vueloChoque(1.2, 1.9, 0), { base: 0, y: 0, z: VUELO.atras }, 'termina quieto en el piso');
  for (const cuadros of [20, 30, 60]) {
    let giro = 0, tope = 0;
    for (let t = 1 / cuadros; t < 0.38; t += 1 / cuadros) {
      giro += (ladeoCuerpo(t / 0.38, 1, false) - giro) * Math.min(1, 12 / cuadros); // como en gesticular()
      tope = Math.min(tope, giro);
    }
    const grados = -tope * 180 / Math.PI;
    assert.ok(grados >= 14 && grados <= 20, `${cuadros} cuadros: se ladea ${grados.toFixed(1)}° a la derecha`);
  }
  assert.ok(ladeoCuerpo(0.5, -1, false) > 0 && !ladeoCuerpo(0.5, 0, false));
  assert.ok(deformacion(DEFORMA / 2, 0)[1] < deformacion(DEFORMA / 2, 0, true)[1], 'con reducir movimiento se aplasta menos');
  // volando en un carril lateral, en 375x812 y el campo más cerrado (60): Homer con la empanada (1,1 a cada lado) cabe
  const medio = 6.4 * Math.tan(Math.PI / 6) * 375 / 812; // media pantalla a la distancia de Homer
  const sobra = peso => medio - (ANCHO * (1 - seguirCamara(peso)) + 1.1);
  assert.equal(seguirCamara(0), 0.5, 'corriendo, como siempre');
  assert.ok(sobra(0) < 0 && sobra(1) > 0.2, `${sobra(0)} ${sobra(1)}`);
  console.log('choque, ladeo y vuelo: todo bien');
}

// los pugs: nunca bajo el piso, sin pegarse a la cámara ni meterse sobre Homer, y quietos con «reducir movimiento»
{
  const { trotePerro, brincoPerro } = await import('./logica.js');
  for (let t = 0; t < 40; t += 0.05) for (const i of [0, 1]) {
    const { x, z } = trotePerro(t, i, false);
    assert.ok(Math.abs(x) <= 0.12 && z >= 0.6 && z <= 1.4);
    for (const celebra of [false, true]) { const y = brincoPerro(t, i, celebra, false); assert.ok(y >= 0 && y <= 0.2); }
  }
  assert.deepEqual(trotePerro(3, 1, true), { x: 0, z: 1 });
  assert.equal(brincoPerro(0.2, 0, true, true), 0);
}

// la Monster frena el mundo, nunca por debajo de lo probado
const { velocidadMundo, MUNDO_LENTO, MINIMA_LENTA } = await import('./logica.js');
assert.equal(velocidadMundo(30, 0), 30);
assert.equal(velocidadMundo(32, 1), 32 * MUNDO_LENTO);
assert.equal(velocidadMundo(16, 1), MINIMA_LENTA);
assert.equal(velocidadMundo(12, 1), 12, 'nunca la acelera');
assert.ok(velocidadMundo(32, 0.5) > velocidadMundo(32, 1), 'entra poco a poco');
console.log('mundo lento: todo bien');
