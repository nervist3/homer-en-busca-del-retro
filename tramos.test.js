import assert from 'node:assert/strict';
import { tramo, contacto, NOMBRES_TRAMOS, disponibles, TECHO, RAMPA, CALMA, calentamiento, arcoZapatos } from './tramos.js';
import { velocidadDe } from './logica.js';

// contacto con vehículos y rampas
const bus = { tipo: 'largo', largo: 18 }, rampa = { tipo: 'rampa', largo: RAMPA };
assert.equal(contacto(bus, -3, -3.5, 0), null);
assert.equal(contacto(bus, -0.4, -0.7, 0), 'frente');
assert.equal(contacto(bus, 5, 4.7, 0), 'lado');
assert.deepEqual(contacto(bus, 5, 4.7, TECHO), { apoyo: TECHO });
assert.equal(contacto(bus, 19, 18.6, 0), null, 'ya pasó');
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
assert.equal(disponibles(9).length, NOMBRES_TRAMOS.length);
console.log('tramos: todo bien');

// salida tranquila: 6 a 8 segundos de chapas antes del primer tramo (se arranca a 14 m/s)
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
