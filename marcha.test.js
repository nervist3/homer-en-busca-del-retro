// Tráfico en marcha (fase 4): ritmo por tipo, tiempo para verlos venir y que nunca atraviesen nada
import assert from 'node:assert/strict';
import { MARCHA, ACERCA, FACTOR_MOVIL, SUELTOS, NIEBLA, VISIBLE, REACCION_VISTA, reaccion, factorDe, choque, estorba, ponerEnMarcha, censo } from './marcha.js';
import { siguienteTramo, huecoDe, CALMA, NOMBRES_TRAMOS, tramo } from './tramos.js';
import { tanda, libreEn } from './bana.js';
import { NIVELES, METROS_POR_NIVEL as N, TOPE_TURBO, velocidadReal, nivelDe } from './logica.js';
import { VEL_MAX } from './infinito.js';

const fijo = semilla => () => (semilla = (semilla * 48271) % 2147483647) / 2147483647;
const ob = (tipo, carril, d, extra = {}) => ({ clase: 'obstaculo', tipo, carril, d, largo: 0, ...extra });

// cada tipo a su ritmo, todos más rápido que la calle; y a la velocidad más alta del juego se ven venir con tiempo
assert.ok(MARCHA > 0 && MARCHA <= 0.7);
assert.ok(new Set(Object.values(ACERCA)).size === 4 && Object.values(ACERCA).every(f => f > 1));
for (const f of [...Object.values(ACERCA), FACTOR_MOVIL]) assert.ok(reaccion(f, VEL_MAX) >= REACCION_VISTA, `a ${VEL_MAX} m/s con factor ${f}: ${reaccion(f, VEL_MAX)} s`);
assert.ok(VISIBLE < NIEBLA && 95 * Math.min(...Object.values(ACERCA)) > NIEBLA, 'juego.js los crea a 95 m: en marcha nacen tras la niebla');
assert.equal(SUELTOS[4], null, 'el carrito no anda');

// choque: solo a distinto ritmo, en el mismo carril y mientras se ven
const bus = ob('bloque', 0, 40, { f: 1.5 });
assert.equal(factorDe(ob('movil', 0, 0)), FACTOR_MOVIL);
assert.ok(choque(bus, ob('alto', 0, 50)), 'la valla de atrás quedaría atravesada');
assert.ok(!choque(bus, ob('alto', 1, 50)), 'otro carril');
assert.ok(!choque(bus, ob('alto', 0, 30)), 'lo de delante ya se fue');
assert.ok(!choque(bus, ob('alto', 0, 150)), 'cuando se ve la valla, el bus ya pasó');
assert.ok(choque(bus, ob('perro', 1, 50, { desde: 0 })), 'el que se cambia ocupa los dos carriles');
assert.ok(!choque(bus, ob('bloque', 0, 50, { f: 1.5 })), 'al mismo ritmo no se alcanzan');
assert.ok(!choque(bus, { clase: 'chapa', carril: 0, d: 50, y: 3.3 }) && choque(bus, { clase: 'chapa', carril: 0, d: 50, y: 0.8 }), 'por debajo de una chapa alta sí pasa');
assert.ok(!choque(ob('carro', 0, 40, { f: 1.65 }), { clase: 'chapa', carril: 0, d: 42, y: 1.32 }), 'el carro pasa bajo el arco');
assert.ok(!choque(bus, { clase: 'charco', carril: 0, d: 50, y: 0.015 }));
assert.ok(!estorba([bus], { ...ob('bajo', 0, 50), nace: 49 }), 'lo que cae cuando el bus ya pasó no estorba');
assert.ok(estorba([bus], { ...ob('bajo', 0, 50), nace: 0 }) && !estorba([{ ...bus, fuera: true }], { ...ob('bajo', 0, 50), nace: 0 }));

// ponerEnMarcha: sin crédito no mueve nada; con todo el crédito mueve lo que puede sin atravesar nada
const t1 = { largo: 40, objetos: [ob('bloque', 0, 5), ob('carro', 1, 5, { largo: 2.8 }), ob('alto', 1, 20)] };
ponerEnMarcha(t1, {}, () => 0, 0);
assert.ok(t1.objetos.every(o => o.f === undefined));
const t2 = { largo: 40, objetos: [ob('bloque', 0, 5), ob('carro', 1, 5, { largo: 2.8 }), ob('alto', 1, 20), ob('bloque', 0, 30, { desde: 1 })] };
ponerEnMarcha(t2, {}, () => 0, 1); // modelo 0: camioneta
assert.equal(t2.objetos[0].f, undefined, 'detrás viene el bus que se cambia a su carril');
assert.equal(t2.objetos[1].f, undefined, 'detrás hay una valla');
const t6 = { largo: 30, objetos: [ob('carro', 1, 4, { largo: 2.8 }), ob('carro', 1, 20, { largo: 2.8 })] };
ponerEnMarcha(t6, {}, () => 0, 1);
assert.ok(t6.objetos.every(o => o.f === ACERCA.carro) && t6.largo === 30 && t6.reservado === undefined, 'dos carros seguidos van juntos al mismo ritmo');
console.log('marcha: reglas bien');

// carreras como en juego.js (tramos, sus huecos y lo que tira Bana desde la persecución): nada en marcha atraviesa
// nada mientras se ve; se mide la proporción. proporcion: la pedida en los tramos quietos (0 o MARCHA)
export function trafico(semilla, proporcion, hasta = N * NIVELES.length + 3000) {
  const azar = fijo(semilla), objetos = [], final = N * NIVELES.length;
  const c = { nivel: 1, tramos: 0, ultimo: '', reservado: undefined, duros: 0, siguiente: CALMA, malta: 1500, proporcion };
  let rec = 0, tiro = 1.5;
  while (rec < hasta) {
    rec += 0.5;
    const v = velocidadReal(rec, 1);
    while (c.siguiente - rec < 95) {
      c.nivel = Math.min(NIVELES.length, nivelDe(rec));
      const t = siguienteTramo(c, azar);
      for (const o of t.objetos) objetos.push({ ...o, d: c.siguiente + o.d });
      c.tramos++;
      c.siguiente += t.largo + huecoDe(c.nivel, v);
    }
    if (rec >= final && (tiro -= 0.5 / v) <= 0) {
      const t = tanda(rec + 44, (carril, d, margen) => libreEn(objetos, carril, d, margen, rec), azar);
      for (const x of t) objetos.push({ clase: 'obstaculo', tipo: 'bajo', largo: 0, ...x, nace: rec });
      if (t.length) tiro = 1.5;
    }
  }
  const moviles = objetos.filter(o => factorDe(o) !== 1);
  for (const m of moviles) for (const o of objetos) if (o !== m && Math.abs(o.d - m.d) < 200) assert.ok(!choque(m, o), `semilla ${semilla}: ${m.tipo} en ${m.d} atraviesa ${o.tipo} en ${o.d}`);
  return { ...censo(objetos), tramos: c.tramos, metros: c.siguiente - CALMA };
}
const sumar = (lista) => lista.reduce((a, n) => { for (const k in n) a[k] = (a[k] ?? 0) + n[k]; return a; }, {});
const pc = (a, b) => `${Math.round(100 * a / b)} %`;
for (const p of [0, MARCHA]) {
  const n = sumar([1, 2, 3, 4, 5, 6, 7, 8].map(s => trafico(s * 7919, p)));
  const parte = n.sinTechoEnMarcha / n.sinTecho;
  
  // entre las oleadas (todas en marcha) y lo pedido en los tramos quietos, la gran mayoría se mueve
  assert.ok(parte > (p === 0 ? 0.4 : 0.6), `pedido ${p}, salió ${parte}`);
  console.log(`proporción ${p}: ${Math.round(n.vehiculos / 8)} vehículos por carrera; en marcha ${pc(n.enMarcha, n.vehiculos)} del total y ${pc(n.sinTechoEnMarcha, n.sinTecho)} de los sin techo; con techo ${pc(n.conTecho, n.vehiculos)}; se cambian ${pc(n.cambian, n.vehiculos)}; ${(n.metros / n.tramos).toFixed(1)} m por tramo`);
}
console.log(`marcha: todo bien (a ${TOPE_TURBO} m/s se ven venir con ${reaccion(ACERCA.carro, TOPE_TURBO).toFixed(2)} s el más rápido)`);
