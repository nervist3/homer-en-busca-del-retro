import assert from 'node:assert/strict';
import { acrobacia, peligros, elegirCarril, PASEO, MARGEN, MIRA_PASEO, tiroDe, SUELTA, FIN, panicoDe, pesosBana, acercar, ZANCADA, CAMBIO_DURA, FUNDIDO, FASE_CAMBIO } from './bana.js';
import { siguienteTramo, CALMA } from './tramos.js';

const Z = -20, VISTA = 18, p = new Array(3);
const bus = (carril, d, extra = {}) => ({ clase: 'obstaculo', tipo: 'bloque', carril, d, largo: 0, ...extra });
// recorrido 0: un objeto con d = 30 tiene la trompa en z = -30 + 0.8, a unos 9 m de Bana
assert.deepEqual(peligros([], 0, Z, VISTA, p), [Infinity, Infinity, Infinity]);
assert.ok(peligros([bus(0, 30)], 0, Z, VISTA, p)[1] < 10 && p[0] === Infinity && p[2] === Infinity, 'bus delante');
assert.equal(peligros([bus(0, 60)], 0, Z, VISTA, p)[1], Infinity, 'fuera de la vista');
assert.equal(peligros([bus(0, 10)], 0, Z, VISTA, p)[1], Infinity, 'ya le pasó');
assert.equal(peligros([bus(0, 20)], 0, Z, VISTA, p)[1], 0, 'lo tiene encima');
assert.equal(peligros([bus(0, 30, { fuera: true }), { ...bus(1, 30), tipo: 'bajo' }, { ...bus(-1, 30), tipo: 'alto' }], 0, Z, VISTA, p).join(), [Infinity, Infinity, Infinity].join(), 'solo los vehículos');
assert.ok(peligros([bus(1, 30, { desde: 0 })], 0, Z, VISTA, p)[1] < 10 && p[2] < 10, 'el que se cambia ocupa los dos');
const movil = peligros([{ ...bus(-1, 20), tipo: 'movil', largo: 8 }], 0, Z, VISTA, p)[0], quieto = peligros([{ ...bus(-1, 30), tipo: 'largo', largo: 8 }], 0, Z, VISTA, p)[0];
assert.ok(movil < quieto && movil > 0, 'a la misma distancia, el que viene en contra llega antes');
// por la rampa se sube al techo: no estorba; sin rampa, sí
const rampa = { clase: 'obstaculo', tipo: 'rampa', carril: 1, d: 24, largo: 6 }, largo = { clase: 'obstaculo', tipo: 'largo', carril: 1, d: 30, largo: 20 };
assert.equal(peligros([rampa, largo], 0, Z, VISTA, p)[2], Infinity);
assert.ok(peligros([largo], 0, Z, VISTA, p)[2] < VISTA);

// elección
const nunca = () => 1; // azar que nunca pasea
assert.equal(elegirCarril([Infinity, Infinity, Infinity], 0, 0, nunca), 0, 'libre: se queda');
assert.equal(elegirCarril([Infinity, 5, Infinity], 0, 0, () => 0.1), 1, 'empate: al azar');
assert.equal(elegirCarril([Infinity, 5, Infinity], 0, 0, () => 0.9), -1);
assert.equal(elegirCarril([Infinity, Infinity, 5], 1, 0, nunca), 0, 'al libre más cercano');
assert.equal(elegirCarril([Infinity, 3, 5], 1, 0, nunca), -1, 'aunque esté lejos, mejor libre que ocupado');
assert.equal(elegirCarril([2, 3, 5], 1, 0, nunca), 1, 'todos ocupados: no se cambia por poco');
assert.equal(elegirCarril([2, 3 + MARGEN + 1, 1], 1, 0, nunca), 0, 'todos ocupados: al que deja más espacio');
assert.equal(elegirCarril([Infinity, Infinity, Infinity], 0, PASEO - 0.1, () => 0), 0, 'no pasea antes de tiempo');
assert.notEqual(elegirCarril([Infinity, Infinity, Infinity], 0, PASEO, () => 0), 0, 'pasea al vecino');
assert.equal(elegirCarril([Infinity, Infinity, Infinity], 1, PASEO, () => 0), 0);
assert.equal(elegirCarril([Infinity, 4, Infinity], -1, PASEO, () => 0), -1, 'no pasea hacia un ocupado ni salta al lejano');
// mirando más allá de la vista (14 m): lo de más lejos no lo mueve, pero de paseo no va hacia ahí
assert.equal(elegirCarril([20, 30, Infinity], 0, 0, nunca, 14), 0, 'más allá de la vista cuenta como libre');
assert.equal(elegirCarril([20, Infinity, Infinity], 0, PASEO, () => 0, 14), 0, 'no pasea hacia lo que ya se ve venir');
assert.equal(elegirCarril([20, 5, Infinity], 0, 0, nunca, 14), 1, 'entre dos libres, el despejado de verdad');
// al azar: nunca uno ocupado si hay uno libre
let semilla = 7;
const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);
const valores = [0, 3, 9, 17, Infinity];
for (let i = 0; i < 5000; i++) {
  const pel = [0, 1, 2].map(() => valores[Math.floor(azar() * valores.length)]), actual = Math.floor(azar() * 3) - 1;
  const c = elegirCarril(pel, actual, azar() * 6, azar);
  if (pel.includes(Infinity)) assert.equal(pel[c + 1], Infinity, `ocupado con uno libre: ${pel} ${actual} → ${c}`);
}

// carreras simuladas con los tramos de verdad: Bana nunca se queda en un carril con un vehículo encima si
// había uno libre, y no cambia de carril en cuadros seguidos (sin nervios)
for (let carrera = 0; carrera < 30; carrera++) {
  const c = { nivel: 1 + (carrera % 3), tramos: 0, siguiente: CALMA, duros: 0, malta: Infinity }, objetos = [];
  let recorrido = 0, carril = 0, quietoT = 0, ultimo = -1, cambios = 0;
  const dt = 1 / 60, vel = 16 + carrera;
  for (let cuadro = 0; cuadro < 60 * 40; cuadro++) {
    recorrido += vel * dt;
    while (c.siguiente - recorrido < 95) {
      const t = siguienteTramo(c, azar);
      for (const o of t.objetos) objetos.push({ ...o, d: c.siguiente + o.d });
      c.tramos++;
      c.siguiente += t.largo + Math.max(12, vel * 0.75);
    }
    const vista = Math.max(14, vel * 0.9), libre = x => x >= vista; // como en juego.js
    peligros(objetos, recorrido, Z, vista + MIRA_PASEO, p);
    const nuevo = elegirCarril(p, carril, quietoT, azar, vista);
    if (p.some(libre)) assert.ok(libre(p[nuevo + 1]), 'eligió un carril ocupado');
    if (nuevo !== carril) {
      assert.ok(cuadro - ultimo > 1, 'cambios en cuadros seguidos');
      ultimo = cuadro; cambios++; quietoT = 0; carril = nuevo;
    } else quietoT += dt;
    // con el carril ya elegido libre, el vehículo que lo alcanzaría no llega en el siguiente cuadro
    if (!libre(p[carril + 1])) assert.ok(!p.some(libre));
  }
  assert.ok(cambios > 3 && cambios < 40 * 3, `cambios razonables: ${cambios}`);
}

// lanzamiento
const s = {};
assert.equal(tiroDe(-0.1, s).peso, 0);
assert.equal(tiroDe(FIN, s).peso, 0);
tiroDe(SUELTA * 0.5, s);
assert.ok(s.peso > 0.9 && s.reloj > 0.2 && s.reloj < 16 / 30, 'antes de soltar: cargando');
assert.ok(Math.abs(tiroDe(SUELTA, s).reloj - 16 / 30) < 1e-9 && s.peso === 1, 'suelta justo en el cuadro 16 del clip');
tiroDe(SUELTA + 0.05, s);
assert.ok(s.reloj > 16 / 30 && s.peso > 0.5, 'recién suelto: latigazo');
assert.ok(tiroDe(FIN - 1e-6, s).reloj > 0.999 && s.peso < 0.01, 'acaba el clip ya fundido con la carrera');
let antes = -1;
for (let t = 0; t < FIN; t += 0.01) {
  tiroDe(t, s);
  assert.ok(s.peso >= 0 && s.peso <= 1);
  assert.ok(s.reloj >= antes, 'la animación no va hacia atrás');
  antes = s.reloj;
}

// mezcla de clips: siempre suman 1 y ninguno es negativo
const w = {};
for (const atras of [0, 0.4, 1]) for (const panico of [0, 0.7, 1]) for (const izq of [0, 0.5, 1]) for (const der of [0, 0.8]) {
  pesosBana(atras, panico, izq, der, w);
  const v = Object.values(w);
  assert.ok(v.every(x => x >= -1e-9 && x <= 1) && Math.abs(v.reduce((a, b) => a + b) - 1) < 1e-9, `${atras} ${panico} ${izq} ${der}: ${v}`);
}
assert.equal(pesosBana(1, 0, 0, 0, w).burla, 1);
assert.equal(pesosBana(1, 1, 0, 0, w).panico, 1, 'en pánico ya no se burla');
assert.equal(pesosBana(1, 1, 1, 0, w).izq, 1, 'el cambio de carril manda');
assert.equal(acercar(0, 1, FUNDIDO / 2), 0.5);
assert.equal(acercar(0.2, 0, 1), 0);
// el cambio de carril avanza la zancada al ritmo de la carrera: sale en la fase 0,8 (izquierda) y 0,3 (derecha)
assert.ok(Math.abs(FASE_CAMBIO.izq + CAMBIO_DURA / ZANCADA - 0.8) < 1e-9 && Math.abs((FASE_CAMBIO.der + CAMBIO_DURA / ZANCADA) % 1 - 0.3) < 1e-9);
// el GLB trae los clips que pide el juego, con las duraciones que supone la mezcla
{
  const { readFileSync } = await import('node:fs');
  const b = readFileSync(new URL('./modelos/bana/bana_cascadeur.glb', import.meta.url));
  const g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  const dura = Object.fromEntries(g.animations.map(a => [a.name, Math.max(...a.samplers.map(x => g.accessors[x.input].max[0]))]));
  const piden = { Run_Base: ZANCADA, Run_Taunt: 2 * ZANCADA, Panic_Run: 32 / 30, Throw_Cafetera: 1, Lane_Switch_L: CAMBIO_DURA, Lane_Switch_R: CAMBIO_DURA, Caught_Defeat: 46 / 30 };
  for (const [nombre, t] of Object.entries(piden)) assert.ok(Math.abs(dura[nombre] - t) < 1e-3, `${nombre}: ${dura[nombre]}`);
}
assert.equal(panicoDe(5, 5), 0);
assert.equal(panicoDe(4, 5), 0);
assert.equal(panicoDe(3, 5), 1);
console.log('bana: todo bien');
// junto a una valla de agacharse (ronda 3) no cae nada a menos de MARGEN_BARRERA; junto a lo demás, MARGEN_TIRO
{
  const { libreEn, MARGEN_TIRO, MARGEN_BARRERA } = await import('./bana.js');
  const con = tipo => [{ clase: 'obstaculo', tipo, carril: 0, d: 100, largo: 0 }];
  for (const lado of [-1, 1]) {
    assert.ok(!libreEn(con('alto'), 0, 100 + lado * (MARGEN_BARRERA - 1), MARGEN_TIRO), 'muy cerca de la valla');
    assert.ok(libreEn(con('alto'), 0, 100 + lado * (MARGEN_BARRERA + 1), MARGEN_TIRO), 'con aire de la valla');
    assert.ok(libreEn(con('bajo'), 0, 100 + lado * (MARGEN_TIRO + 1), MARGEN_TIRO), 'lo demás como antes');
  }
  const { TOPE } = await import('./logica.js');
  assert.ok(MARGEN_BARRERA / TOPE >= 0.7, 'al menos 0,7 s para saltar y deslizarse, a la velocidad normal más alta');
  // antes de la persecución: nunca en el Puente, y cada escenario más seguido
  const { TIRA_DESDE, esperaTiro } = await import('./bana.js');
  assert.equal(TIRA_DESDE, 2200);
  for (const n of [3, 4]) assert.ok(esperaTiro(1, () => 0.5, n) < esperaTiro(1, () => 0.5, n - 1));
  assert.ok(esperaTiro(1, () => 0) >= 0.8 && esperaTiro(1, () => 0.99) < esperaTiro(1, () => 0, 4), 'en la persecución, mucho más seguido');
  console.log('margen junto a vallas: todo bien');
}

// versión 80: las caritas de la persecución
{
  const { patronCarita, zigzag, CARITA_QUIETA } = await import('./bana.js');
  const { ALTURA_SALTO } = await import('./logica.js');
  const { CARITA_ALTA } = await import('./bana.js');
  assert.deepEqual([5, 4, 3, 2, 1].map(patronCarita), ['quieta', 'alta', 'zigzag', 'alta', 'zigzag']);
  // la alta solo se alcanza saltando (se recoge a menos de 1,4 del pecho de Homer, 0,9 sobre los pies)
  assert.ok(CARITA_ALTA - 0.9 >= 1.4 && CARITA_ALTA - 0.9 - ALTURA_SALTO < 1);
  for (const c of [-1, 0, 1]) for (let f = 0; f <= 45; f += 0.5) {
    const x = zigzag(c, f);
    assert.ok(x >= -1 && x <= 1 && Math.abs(x - c) <= 1);
    if (f <= CARITA_QUIETA) assert.equal(x, c, 'llega quieta a su carril');
    assert.ok(Math.abs(zigzag(c, f + 0.1) - x) < 0.03, 'sin saltos');
  }
  console.log('caritas: todo bien');
}
// ningún tiro cae sobre un evento (versión 81)
{
  const { enEvento, tanda, MARGEN_TIRO } = await import('./bana.js');
  const zona = { d: 500, largo: 100 };
  assert.ok(!enEvento(300, undefined));
  for (let d = 400; d < 700; d++) for (const x of [0.2, 0.6, 0.9]) {
    if (enEvento(d, zona)) continue;
    for (const t of tanda(d, () => true, () => x)) assert.ok(t.d <= zona.d - MARGEN_TIRO || t.d >= zona.d + zona.largo, `tiro en ${t.d}`);
  }
  assert.ok(enEvento(550, zona) && !enEvento(450, zona) && !enEvento(620, zona));
  console.log('eventos sin tiros: todo bien');
}

// salto y deslizamiento ante lo que no esquiva de lado (versión 93)
{
  const pieza = (tipo, z, extra = {}) => ({ clase: 'obstaculo', tipo, largo: 0, m: { position: { x: 0, z } }, ...extra });
  const en = (o, v = 16, x = 0, meta = x) => ({ ...acrobacia(Array.isArray(o) ? o : [o], -20, x, meta, v, {}) });
  assert.deepEqual(en(pieza('alto', -30)), { salto: 0, desliz: 0 }, 'todavía lejos');
  assert.deepEqual(en(pieza('alto', -20)), { salto: 0, desliz: 1 }, 'bajo la valla va echado del todo');
  assert.equal(en(pieza('alto', -18)).desliz, 1, 'sigue echado mientras la valla le pasa por el cuerpo');
  assert.equal(en(pieza('alto', -16)).desliz, 0, 'ya pasó');
  assert.equal(en(pieza('alto', -22)).desliz, 1, 'ya está echado 2 m antes de llegar');
  for (const tipo of ['hueco', 'perro', 'carro']) assert.equal(en(pieza(tipo, -20)).salto, 1, `salta: ${tipo}`);
  assert.equal(en(pieza('carro', -17, { largo: 3.9 })).salto, 1, 'en el aire todo lo largo del carro');
  assert.deepEqual(en(pieza('bloque', -20)), { salto: 0, desliz: 0 }, 'los vehículos se esquivan de lado');
  assert.deepEqual(en(pieza('alto', -20, { fuera: true })), { salto: 0, desliz: 0 });
  assert.deepEqual(en(pieza('alto', -20), 16, 2.3), { salto: 0, desliz: 0 }, 'otro carril');
  assert.equal(en(pieza('alto', -20), 16, 2.3, 0).desliz, 1, 'el carril al que va también cuenta');
  assert.equal(en(pieza('bajo', -20)).salto, 0, 'lo que él tira, aún en el aire, no se salta');
  assert.equal(acrobacia([pieza('bajo', -11)], -11, 0, 0, 16, {}).salto, 1, 'ya caído, si va más cerca de Homer, sí');
  assert.equal(en([pieza('alto', -20), pieza('hueco', -20)]).salto, 0, 'echado no salta');
  const rapido = en(pieza('hueco', -26), 32).salto;
  assert.ok(rapido > 0 && en(pieza('hueco', -26), 16).salto === 0, 'más deprisa, empieza antes');
}
console.log('acrobacias de Bana: todo bien');
