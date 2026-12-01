import assert from 'node:assert/strict';
import { TECHO_CAVA, tramo, contacto, NOMBRES_TRAMOS, disponibles, TECHO, RAMPA, CALMA, calentamiento, arcoZapatos } from './tramos.js';
import { velocidadDe, ALTURA_SALTO } from './logica.js';
import { FACTOR_MOVIL } from './marcha.js';
import { FILAS_OLEADA } from './tramos.js';

// contacto con vehículos y rampas
const bus = { tipo: 'largo', largo: 18 }, rampa = { tipo: 'rampa', largo: RAMPA };
assert.equal(contacto(bus, -3, -3.5, 0), null);
assert.equal(contacto(bus, -0.4, -0.7, 0), 'frente');
assert.equal(contacto(bus, 5, 4.7, 0), 'lado');
assert.deepEqual(contacto(bus, 5, 4.7, TECHO), { apoyo: TECHO });
assert.equal(contacto(bus, 19, 18.6, 0), null, 'ya pasó');
// el camión cava, más alto: desde el techo de un bus hay que brincar; su rampa sube hasta su techo
const cava = { tipo: 'largo', largo: 14, alto: TECHO_CAVA };
assert.equal(contacto(cava, 0.2, -0.6, TECHO), 'frente', 'de bus a cava sin brincar');
assert.deepEqual(contacto(cava, 0.2, -0.6, TECHO_CAVA - 0.3), { apoyo: TECHO_CAVA });
assert.deepEqual(contacto({ tipo: 'rampa', largo: RAMPA, alto: TECHO_CAVA }, 3, 2.7, 1.3), { apoyo: TECHO_CAVA / 2 });
assert.ok(TECHO_CAVA - 0.4 > ALTURA_SALTO && TECHO + ALTURA_SALTO > TECHO_CAVA, 'del piso no se llega; de un techo sí');
// saltando desde el piso no se sube a ningún vehículo largo (versión 38: antes, en lo más alto del salto, sí)
assert.equal(contacto(bus, -0.4, -0.7, ALTURA_SALTO), 'frente');
assert.equal(contacto(bus, 5, 4.7, ALTURA_SALTO), 'lado');
assert.deepEqual(contacto(bus, 5, 4.7, TECHO - 0.2), { apoyo: TECHO }, 'de techo a techo sigue perdonando un poco');
assert.deepEqual(contacto(rampa, 0, -0.3, 0), { apoyo: 0 });
assert.deepEqual(contacto(rampa, 3, 2.7, 1.0), { apoyo: TECHO / 2 });
// subiendo nunca choca, ni despacio ni a la velocidad más alta (cuadros de hasta 2 unidades)
for (const salto of [0.1, 0.3, 0.9, 1.4, 1.8, 2]) for (let inicio = -2.4; inicio < -0.6; inicio += 0.05) {
  let y = 0;
  for (let f = inicio; f < 20; f += salto) {
    let suelo = 0;
    for (const [o, frente] of [[rampa, f], [bus, f - RAMPA]]) {
      const c = contacto(o, frente, frente - salto, Math.max(y, suelo));
      if (c === null) continue;
      assert.ok(c.apoyo !== undefined, `choque subiendo en ${f} con pasos de ${salto}`);
      suelo = Math.max(suelo, c.apoyo);
    }
    y = suelo;
  }
  assert.equal(y, TECHO);
}

// el recorrido siempre se puede pasar: simula qué carriles se pueden ocupar cada pocos metros
function probar(secuencia) {
  const solidos = [];
  let d = 0, reservado;
  for (const [nivel, nombre] of secuencia) {
    const t = tramo(nivel, Math.random, reservado, nombre);
    reservado = t.reservado;
    const conRampa = new Set(t.objetos.filter(o => o.tipo === 'rampa').map(o => `${o.carril}:${o.d + o.largo}`));
    for (const o of t.objetos) {
      if (!['bloque', 'largo', 'movil'].includes(o.tipo)) continue;
      if (o.tipo === 'largo' && conRampa.has(`${o.carril}:${o.d}`)) continue;
      solidos.push({ carril: o.carril, de: d + o.d - 0.5, a: d + o.d + o.largo + 0.5 });
    }
    d += t.largo + 12;
  }
  const cerrado = (c, x) => solidos.some(s => s.carril === c && x + 4 > s.de && x < s.a);
  let puede = new Set([-1, 0, 1]);
  for (let x = -8; x < d; x += 4) {
    puede = new Set([-1, 0, 1].filter(c => !cerrado(c, x) && [...puede].some(p => Math.abs(p - c) <= 1 && (p === c || !cerrado(p, x - 4)))));
    assert.ok(puede.size, `recorrido cerrado en ${x}`);
  }
}
for (let i = 0; i < 4000; i++) probar(Array.from({ length: 12 }, () => [1 + (i % 4), undefined]));
for (const a of NOMBRES_TRAMOS) for (const b of NOMBRES_TRAMOS) for (let i = 0; i < 40; i++) probar([[1 + (i % 3), a], [3, b]]);
assert.ok(NOMBRES_TRAMOS.length >= 18);
assert.ok(disponibles(0).length >= 6 && disponibles(0).length < disponibles(2).length);
assert.equal(disponibles(9).length, NOMBRES_TRAMOS.length - 3); // los eventos nunca salen al azar
// filas (versión 36): entre las dos filas nunca hay que cruzar dos carriles (a 36 m/s no da tiempo)
for (let i = 0; i < 3000; i++) {
  const t = tramo(4, Math.random, undefined, 'filas'), pasan = d => [-1, 0, 1].filter(c => !t.objetos.some(o => o.d === d && o.carril === c && o.tipo === 'bloque'));
  assert.ok(pasan(22).some(c => pasan(3).some(a => Math.abs(a - c) <= 1)), 'filas: dos carriles de golpe');
}
// oleadas: solo vehículos altos en marcha, cada fila tapa el carril que dejaba libre la anterior y siempre queda salida
for (let s = 1; s <= 2000; s++) {
  const nivel = 1 + (s % 4), t = tramo(nivel, Math.random, undefined, 'oleada'), v = t.objetos.filter(o => o.clase === 'obstaculo');
  assert.ok(v.every(o => o.tipo === 'bloque' && o.f === FACTOR_MOVIL && [0, 1, 2, 3, 5].includes(o.modelo)));
  const filas = [...new Set(v.map(o => o.d))].map(d => v.filter(o => o.d === d).map(o => o.carril));
  assert.equal(filas.length, FILAS_OLEADA[nivel - 1]); // sin pasar dificultad, la del nivel (nunca la salida suave)
  let libres = [-1, 0, 1];
  for (const tapados of filas) {
    assert.ok(tapados.length < 3);
    const ahora = [-1, 0, 1].filter(c => !tapados.includes(c));
    assert.ok(ahora.some(c => libres.some(a => Math.abs(a - c) <= 1)), 'hay salida cerca');
    if (libres.length === 1) assert.ok(tapados.includes(libres[0]), 'obliga a cambiarse');
    libres = ahora;
  }
}
console.log('tramos: todo bien');

// salida tranquila: 6 a 8 segundos de chapas antes del primer tramo (se arranca a 16 m/s)
const salida = calentamiento();
assert.ok(CALMA / velocidadDe(0) >= 6 && CALMA / velocidadDe(0) <= 8);
assert.ok(salida.length >= 30 && salida.every(o => o.clase === 'chapa' && o.d > 0 && o.d < CALMA - 5 && [-1, 0, 1].includes(o.carril)));
for (let i = 1; i < salida.length; i++) assert.ok(salida[i].carril === salida[i - 1].carril || salida[i].d - salida[i - 1].d >= 5, 'hay tiempo de cambiar de carril');
console.log('salida: todo bien');

// respiro obligatorio (versión 11), con azar fijo para que se repita igual
import { siguienteTramo, DIFICILES, DUROS_SEGUIDOS } from './tramos.js';
const fijo = semilla => () => (semilla = (semilla * 48271) % 2147483647) / 2147483647;
assert.ok([...DIFICILES].every(n => NOMBRES_TRAMOS.includes(n)) && !DIFICILES.has('paseo'));
const carrera = (semilla, nivel) => {
  const c = { nivel, tramos: 0, ultimo: '', reservado: undefined, duros: 0 }, azar = fijo(semilla);
  return Array.from({ length: 60 }, () => { const t = siguienteTramo(c, azar); c.tramos++; return t.nombre; });
};
let forzados = 0;
for (let s = 1; s <= 500; s++) {
  const nombres = carrera(s * 7919, 1 + (s % 4));
  assert.equal(nombres[0], 'filas');
  let duros = 0;
  for (const n of nombres) {
    if (duros === DUROS_SEGUIDOS) { assert.equal(n, 'paseo', `semilla ${s}: falta el respiro`); forzados++; }
    duros = n === 'paseo' ? 0 : duros + DIFICILES.has(n);
  }
}
assert.ok(forzados > 500);
assert.deepEqual(carrera(7, 3), carrera(7, 3));
const cansado = { nivel: 3, tramos: 20, ultimo: 'convoy', reservado: 1, duros: DUROS_SEGUIDOS };
const respiro = siguienteTramo(cansado, fijo(1));
assert.ok(respiro.nombre === 'paseo' && respiro.objetos.every(o => o.clase === 'chapa' && o.carril !== 1) && cansado.duros === 0);
console.log('respiro: todo bien');

const alto = arcoZapatos(1, 100, 24, 3.6);
assert.ok(alto.length === 9 && alto.every(c => c.clase === 'chapa' && c.carril === 1));
assert.deepEqual([alto[0].d, alto[8].d], [100, 124]);
assert.ok(Math.abs(alto[4].y - 4.4) < 1e-9 && Math.abs(alto[0].y - 0.8) < 1e-9 && Math.abs(alto[8].y - 0.8) < 1e-9);
console.log('arco de zapatos: todo bien');

// lo que se prepara al cargar cubre todo vehículo largo que sale en carreras al azar
import { vehiculos, claveVehiculo } from './tramos.js';
const preparados = new Set(vehiculos().map(([tipo, largo, alto]) => claveVehiculo({ tipo, largo, alto })));
for (let s = 0; s < 300; s++) {
  const c = { nivel: 1 + (s % 3), tramos: s % 30, ultimo: '', reservado: undefined, duros: 0 };
  for (const o of siguienteTramo(c).objetos) if (o.tipo === 'largo' || o.tipo === 'movil') assert.ok(preparados.has(claveVehiculo(o)), `${claveVehiculo(o)} sin preparar`);
}
console.log('vehículos preparados: todo bien');

// el bus que cambia de carril: va al vecino, siempre queda un carril libre y nunca pisa el reservado
for (let s = 1; s <= 2000; s++) {
  const reservado = [undefined, -1, 0, 1][s % 4], { objetos } = tramo(1 + (s % 3), fijo(s * 6151), reservado, 'intruso');
  const bus = objetos.find(o => o.desde !== undefined);
  assert.ok(reservado === undefined || objetos.every(o => o.carril !== reservado && o.desde !== reservado));
  if (reservado === undefined) assert.ok(bus);
  if (!bus) continue;
  assert.ok(bus.tipo === 'bloque' && Math.abs(bus.carril - bus.desde) === 1);
  const libre = -bus.carril - bus.desde; // los tres carriles suman 0
  assert.ok([-1, 0, 1].includes(libre) && objetos.every(o => o.clase !== 'obstaculo' || (o.carril !== libre && o.desde !== libre)));
}
console.log('bus que cambia de carril: todo bien');

// la Malta: rara y solo en sitios de riesgo
import { MALTA_DESDE, MALTA_CADA, aLimpiar, RADIO_REVIVIR, RADIO_TABLA } from './tramos.js';
import { METROS_POR_NIVEL, NIVELES } from './logica.js';
assert.ok(NOMBRES_TRAMOS.every(n => tramo(3, fijo(5), undefined, n).objetos.every(o => o.clase !== 'malta')), 'sin turno no hay Malta');
let total = 0, enZona = 0;
for (let s = 1; s <= 600; s++) {
  const c = { nivel: 1, tramos: 0, ultimo: '', reservado: undefined, duros: 0, siguiente: CALMA, malta: MALTA_DESDE }, azar = fijo(s * 7919);
  let anterior = -Infinity;
  while (c.siguiente < 12000) {
    c.nivel = Math.min(NIVELES.length, 1 + Math.floor(c.siguiente / METROS_POR_NIVEL));
    const reservado = c.reservado, t = siguienteTramo(c, azar), maltas = t.objetos.filter(o => o.clase === 'malta');
    assert.ok(maltas.length <= 1);
    for (const m of maltas) {
      total++;
      assert.ok(c.siguiente >= MALTA_DESDE && c.siguiente - anterior >= MALTA_CADA, 'demasiado seguida');
      assert.notEqual(m.carril, reservado);
      anterior = c.siguiente;
      if (t.nombre === 'cafeteras') { // en medio de las cafeteras de la persecución final
        enZona++;
        assert.ok(c.siguiente >= NIVELES.length * METROS_POR_NIVEL);
        const filas = t.objetos.filter(o => o.cafetera);
        assert.ok(filas.length === 6 && filas.some(o => o.d < m.d) && filas.some(o => o.d > m.d));
      } else { // sobre el techo de un vehículo, en un tramo con rampa
        assert.ok(m.y > TECHO && t.objetos.some(o => o.tipo === 'rampa'), t.nombre);
        assert.ok(t.objetos.some(o => o.tipo === 'largo' && o.carril === m.carril && m.d > o.d && m.d < o.d + o.largo), `${t.nombre} sin techo`);
      }
    }
    c.tramos++;
    c.siguiente += t.largo + 18;
  }
}
const cada = 600 * 12000 / total;
assert.ok(enZona > 0 && cada > 2500 && cada < 6000, `una cada ${cada} m`);
console.log(`Malta: todo bien (una cada ${Math.round(cada)} m; ${enZona} de ${total} en cafeteras)`);

// la espuma al revivir
const cosa = (tipo, d, largo = 0, carril = 0, clase = 'obstaculo') => ({ clase, tipo, d, largo, carril });
const lejos = cosa('bajo', 100 + RADIO_REVIVIR + 1), atras = cosa('bajo', 100 - RADIO_REVIVIR - 1), borde = cosa('alto', 100 + RADIO_REVIVIR),
  encima = cosa('largo', 60, 20, 1), rampaCerca = cosa('rampa', 128, RAMPA, -1), suBus = cosa('largo', 128 + RAMPA, 20, -1),
  suMalta = cosa('malta', 150, 0, -1, 'malta'), maltaLejos = cosa('malta', 180, 0, 0, 'malta'), moneda = cosa(undefined, 105, 0, 0, 'chapa'),
  contra = cosa('movil', 135, 8), poder = cosa('iman', 105, 0, 0, 'poder');
assert.deepEqual(new Set(aLimpiar([lejos, atras, borde, encima, rampaCerca, suBus, suMalta, maltaLejos, moneda, contra, poder], 100)),
  new Set([borde, encima, rampaCerca, suBus, suMalta]));
console.log('espuma: todo bien');

// la tabla 67 al romperse (versión 98): radio más corto, y se van las chapas de los techos que quita
{
  const cerca = cosa('bajo', 100 + RADIO_TABLA), fueraDeRadio = cosa('bajo', 100 + RADIO_TABLA + 1), camion = cosa('largo', 110, 20, 1),
    enTechoSuyo = { ...cosa(undefined, 115, 0, 1, 'chapa'), piso: 2.2 }, deRampa = { ...cosa(undefined, 112, 0, 1, 'chapa'), rampa: true },
    otroCarril = { ...cosa(undefined, 115, 0, 0, 'chapa'), piso: 2.2 }, delPiso = cosa(undefined, 115, 0, 1, 'chapa');
  assert.deepEqual(new Set(aLimpiar([cerca, fueraDeRadio, camion, enTechoSuyo, deRampa, otroCarril, delPiso], 100, RADIO_TABLA)),
    new Set([cerca, camion, enTechoSuyo, deRampa]));
  console.log('explosión de la tabla: todo bien');
}

// gandolas con rampa y efecto túnel: flanquean el centro (-1 y 1) y salen con buena frecuencia
import { GANDOLAS } from './tramos.js';
assert.ok([...GANDOLAS].every(n => NOMBRES_TRAMOS.includes(n)));
for (const nombre of ['pasillo', 'tunel', 'tunelDoble', 'tunelCava']) {
  const t = tramo(2, fijo(13), undefined, nombre);
  const carriles = new Set(t.objetos.filter(o => o.tipo === 'largo').map(o => o.carril));
  assert.ok(carriles.has(-1) && carriles.has(1), `${nombre}: debe flanquear el centro`);
}
let totalTramos = 0, conRampa = 0, conTunel = 0;
for (let s = 1; s <= 100; s++) {
  const c = { nivel: 1 + (s % 4), tramos: 0, ultimo: '', reservado: undefined, duros: 0 }, azar = fijo(s * 5381);
  for (let k = 0; k < 40; k++) {
    const t = siguienteTramo(c, azar);
    totalTramos++;
    if (t.objetos.some(o => o.tipo === 'rampa')) conRampa++;
    const largos = new Set(t.objetos.filter(o => o.tipo === 'largo').map(o => o.carril));
    if (largos.has(-1) && largos.has(1)) conTunel++;
    c.tramos++;
  }
}
assert.ok(conRampa / totalTramos > 0.22, `muy pocas rampas: ${(100 * conRampa / totalTramos).toFixed(1)}%`);
assert.ok(conTunel / totalTramos > 0.08, `muy pocos túneles: ${(100 * conTunel / totalTramos).toFixed(1)}%`);
console.log(`gandolas y túneles: todo bien (${(100 * conRampa / totalTramos).toFixed(1)}% con rampa, ${(100 * conTunel / totalTramos).toFixed(1)}% túnel)`);
