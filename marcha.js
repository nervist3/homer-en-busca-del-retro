// Tráfico en marcha (fase 4): qué vehículos vienen conduciendo hacia Homer y a qué ritmo. Sin gráficos
// (se prueba con: node marcha.test.js; que se siga pudiendo pasar lo demuestra simular.test.js).
// Un vehículo en marcha está en z = (recorrido - d) * f: llega a Homer en el mismo metro `d` que si estuviera
// quieto, así cada tramo se pasa igual que antes; solo se ve venir más rápido. Los de techo (rampa, largo) no se mueven
export const MARCHA = 0.7; // parte pedida de los vehículos sueltos de un tramo quieto que va en marcha
export const FACTOR_MOVIL = 1.7; // el bus largo en contra y las oleadas de tráfico (todos al mismo ritmo: no se alcanzan)
// factor de acercamiento según el tipo: cuántas veces más rápido que la calle se le acerca a Homer
export const ACERCA = { bus: 1.45, porpuesto: 1.55, camioneta: 1.65, moto: 1.7, carro: 1.75 };
// los sueltos ('bloque') por su índice en SUELTOS de piezas.js; null no anda (el carrito de perros calientes, el de
// cepillados y el puesto de empanadas). La moto va un 18 % más grande que su archivo: así, como los demás, no se
// la pasa de un salto
export const SUELTOS = ['camioneta', 'camioneta', 'bus', 'porpuesto', null, 'moto', null, null];
export const MOTO = 5;
export const EN_MARCHA = [0, 1, 2, 3, MOTO]; // los que andan
// de dónde se sortea un suelto: los que andan salen el doble, así sigue habiendo casi el mismo tráfico
export const REPARTO = [...EN_MARCHA, ...EN_MARCHA, MOTO, 4, 6, 7]; // la moto sale algo más que los demás
// alto visible de cada suelto (piezas.js usa estas medidas) y del carro bajo: encima de ellos se corre
export const ALTO_SUELTO = [2.1, 2.1, 2.4, 2.3, 2.0, 2.0, 1.95, 2.5], ALTO_CARRO = 1.1;
// techo de un vehículo suelto (0: no es uno). Sin modelo, el más alto
export const techoSuelto = o => (o.tipo === 'carro' ? ALTO_CARRO : o.tipo === 'bloque' ? ALTO_SUELTO[o.modelo ?? 2] : 0);
export const BUS_RUEDAS = 2; // bus_claro: el único suelto con las ruedas medidas (ruedas.js)
// largo del modelo de cada suelto; su trompa queda FRENTE_SUELTO por delante de su sitio y el resto, hacia atrás
export const LARGO_SUELTO = [3.2, 3.2, 3.3, 3.6, 1.1, 2.19, 1.09, 2.03];
export const FRENTE_SUELTO = 0.8;
// pone el modelo y, con él, lo que se alarga el choque por detrás: Homer choca desde z = -0,7 hasta 0,7 + largo
export const conModelo = (o, i) => Object.assign(o, { modelo: i, largo: Math.max(0, LARGO_SUELTO[i] - FRENTE_SUELTO - 0.7) });
export const NIEBLA = 100;   // escenarios.js: más allá no se ve nada
export const VISIBLE = 55;   // metros por delante de Homer en que un vehículo ya se distingue bien
export const REACCION_VISTA = 0.8; // segundos mínimos desde que se distingue hasta que llega a Homer
export const reaccion = (f, velocidad) => VISIBLE / (velocidad * f);
const FUERA = 7;             // juego.js lo quita cuando su cola pasa z = 7
const HOLGURA = 0.5;

export const factorDe = o => o.f ?? (o.tipo === 'movil' ? FACTOR_MOVIL : 1);
// lo que ocupa de la trompa a la cola (el suelto, el largo de su modelo; sin modelo, 2,6)
export const largoDe = o => (o.tipo === 'bloque' ? Math.max(2.6, (o.largo || 0) + FRENTE_SUELTO + 0.7) : o.largo || 0);
const altoDe = o => (o.tipo === 'carro' ? 1 : 2.8);
const carriles = o => (o.desde === undefined ? [o.carril] : [o.carril, o.desde]); // el que se cambia ocupa los dos
// lo que se recoge solo estorba si va más bajo que el techo del otro (por encima pasa); los charcos son adorno
const cuenta = (cosa, otro) => cosa.clase === 'obstaculo' || cosa.clase === 'trampolin'
  || (cosa.clase !== 'charco' && (cosa.y ?? 1.1) < altoDe(otro) + 0.3);
// metros de la carrera en que se ve: desde que sale de la niebla (o se crea: `nace`) hasta que juego.js lo quita
const desde = o => Math.max(o.nace ?? -Infinity, o.d - NIEBLA / factorDe(o));
export const hasta = o => o.d + (FUERA + largoDe(o)) / factorDe(o);
// ¿a va entero por delante de b (más cerca de Homer) en el metro r? Cada uno ocupa de z - largo - 0.8 a z + 0.8
const delante = (a, b, r) => (r - a.d) * factorDe(a) - largoDe(a) - (r - b.d) * factorDe(b) - 1.6 >= HOLGURA;

// ¿se atraviesan mientras se ven? Solo pasa si van a distinto ritmo por un mismo carril. La distancia entre los
// dos cambia en línea recta con el recorrido: basta mirar al principio y al final del rato en que se ven los dos
export function choque(a, b) {
  if (factorDe(a) === factorDe(b) || !carriles(a).some(c => carriles(b).includes(c)) || !cuenta(a, b) || !cuenta(b, a)) return false;
  return atraviesa(a, b, Math.max(desde(a), desde(b)), Math.min(hasta(a), hasta(b)));
}
// lo mismo entre los metros r0 y r1 de la carrera, sin mirar carriles ni ritmos (cortes.js: desde que avisa)
export function atraviesa(a, b, r0, r1) {
  return r0 < r1 && !(delante(a, b, r0) && delante(a, b, r1)) && !(delante(b, a, r0) && delante(b, a, r1));
}
// ¿algo nuevo (con `nace`: el recorrido de ahora) quedaría atravesado por un vehículo en marcha?
export const estorba = (objetos, nuevo) => objetos.some(o => !o.fuera && choque(o, nuevo));

// Pone en marcha vehículos sueltos y carros del tramo `t` (d locales). c.marcha es un crédito que se arrastra de
// tramo en tramo: así sale la proporción pedida aunque algunos no puedan moverse. El que atravesaría algo de su
// tramo se queda quieto; lo de los tramos siguientes lo separa tramos.js. proporcion: solo las pruebas la cambian
const candidato = o => o.clase === 'obstaculo' && o.desde === undefined && o.f === undefined && (o.tipo === 'bloque' || o.tipo === 'carro');
export function ponerEnMarcha(t, c, azar, proporcion = MARCHA) {
  // de atrás hacia adelante: así uno en marcha puede llevar detrás a otro que va a su mismo ritmo
  for (const o of t.objetos.filter(candidato).sort((a, b) => b.d - a.d)) {
    const tipo = o.tipo === 'carro' ? 'carro' : SUELTOS[conModelo(o, REPARTO[Math.floor(azar() * REPARTO.length)]).modelo];
    c.marcha = Math.min(2, (c.marcha ?? 0) + proporcion);
    if (!tipo || azar() >= c.marcha) continue;
    o.f = ACERCA[tipo];
    if (t.objetos.some(x => x !== o && choque(o, x))) { delete o.f; continue; }
    c.marcha--;
  }
}

// cuántos vehículos hay y cuántos van en marcha
export function censo(objetos) {
  const n = { vehiculos: 0, enMarcha: 0, conTecho: 0, cambian: 0, sinTecho: 0, sinTechoEnMarcha: 0 };
  for (const o of objetos) {
    if (o.clase !== 'obstaculo' || !['bloque', 'carro', 'largo', 'movil'].includes(o.tipo)) continue;
    const marcha = factorDe(o) !== 1;
    n.vehiculos++;
    n.enMarcha += marcha;
    if (o.desde !== undefined) n.cambian++;
    else if (o.tipo === 'largo') n.conTecho++;
    else if (o.tipo !== 'movil') { n.sinTecho++; n.sinTechoEnMarcha += marcha; }
  }
  return n;
}
