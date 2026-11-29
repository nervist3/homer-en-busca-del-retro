// El recorrido: tramos pensados (vehículos largos, rampas, techos, chapas que guían). Sin gráficos.
import { fila } from './logica.js';

export const TECHO = 2.2;   // alto de los vehículos largos
export const RAMPA = 6;     // largo de una rampa
export const FACTOR_MOVIL = 1.5; // los que vienen en contra se acercan más rápido

// Contacto con una rampa o un vehículo largo. `frente` es cuánto ha pasado su parte delantera
// por donde está Homer (negativo: aún no llega). Devuelve null, { apoyo } , 'frente' o 'lado'.
export function contacto(o, frente, frenteAntes, y) {
  // la rampa cuenta también en el paso en que se deja, para entregar a Homer al techo
  const cola = o.tipo === 'rampa' ? frenteAntes : frente;
  if (frente < -0.5 || cola - o.largo > 0.5) return null;
  if (o.tipo === 'rampa') {
    // se compara con la altura de un instante antes: así aguanta aunque se avance rápido
    const altura = f => TECHO * Math.min(1, Math.max(0, f / o.largo));
    if (y >= altura(frenteAntes) - 0.6) return { apoyo: altura(frente) };
  } else if (y >= TECHO - 0.4) return { apoyo: TECHO };
  return frenteAntes < -0.5 ? 'frente' : 'lado';
}

const obstaculo = (tipo, carril, d, largo = 0) => ({ clase: 'obstaculo', tipo, carril, d, largo });
const chapa = (carril, d, y = 0.8) => ({ clase: 'chapa', carril, d, y });
const linea = (carril, d, n, y) => Array.from({ length: n }, (_, i) => chapa(carril, d + i * 1.8, y));
// arco de chapas que dibuja el salto sobre algo bajo
const arco = (carril, d) => [-2, -1, 0, 1, 2].map(i => chapa(carril, d + i * 1.5, 0.8 + 1.7 * (1 - (i / 2.4) ** 2)));
// con los súper zapatos: arco alto que dibuja un salto entero de `largo` metros
export const arcoZapatos = (carril, d, largo, altura) =>
  Array.from({ length: 9 }, (_, i) => chapa(carril, d + largo * i / 8, 0.8 + altura * (1 - (i / 4 - 1) ** 2)));
// rampa + vehículo largo, con chapas subiendo y por el techo
const subida = (carril, d, largo) => [
  obstaculo('rampa', carril, d, RAMPA), obstaculo('largo', carril, d + RAMPA, largo),
  ...[1.5, 3.5, 5.5].map(x => chapa(carril, d + x, 0.8 + TECHO * x / RAMPA)),
  ...linea(carril, d + RAMPA + 1.5, Math.floor((largo - 2) / 1.8), TECHO + 0.8),
];

export const CALMA = 100; // metros sin obstáculos al empezar: unos 7 s
// hileras de chapas que pasean por los carriles, con un respiro para cambiarse
export const calentamiento = () => [0, -1, 0, 1, 0].flatMap((carril, i) => linea(carril, 10 + i * 18, 7));

// Cada tramo deja el carril `c` (o uno con rampa) siempre transitable.
// una fila igual en los tres carriles: todo se salta o todo se pasa deslizando
const barrera = (tipo, d) => [-1, 0, 1].map(carril => obstaculo(tipo, carril, d));

const TRAMOS = {
  filas(nivel, azar) {
    const objetos = [];
    for (const d of [0, 16]) for (const { carril, tipo } of fila(nivel, azar)) {
      objetos.push(obstaculo(tipo, carril, d));
      if (tipo === 'bajo' && azar() < 0.6) objetos.push(...arco(carril, d));
    }
    const libre = [-1, 0, 1].find(c => !objetos.some(o => o.carril === c));
    if (libre !== undefined) objetos.push(...linea(libre, 2, 6));
    return { largo: 17, objetos };
  },
  convoy(nivel, azar, [a, b, c]) {
    return { largo: 26, objetos: [
      obstaculo('largo', a, 2, 18),
      obstaculo(azar() < 0.5 ? 'bajo' : 'alto', b, 8), ...(nivel > 1 ? [obstaculo('bloque', b, 22)] : []),
      ...linea(c, 2, 10),
    ] };
  },
  rampa(nivel, azar, [a, b, c]) {
    return { largo: 30, objetos: [
      ...subida(a, 2, 20),
      obstaculo('bloque', b, 12), obstaculo(azar() < 0.5 ? 'bajo' : 'alto', c, 18),
    ] };
  },
  techos(nivel, azar, [a, b, c]) { // dos vehículos vecinos: se salta de un techo al otro
    const vecino = Math.abs(a - b) === 1 ? b : c, otro = vecino === b ? c : b;
    return { largo: 42, objetos: [
      ...subida(a, 2, 24),
      obstaculo('largo', vecino, 20, 18), ...linea(vecino, 22, 8, TECHO + 0.8),
      obstaculo('bajo', otro, 14), ...arco(otro, 14),
    ] };
  },
  contravia(nivel, azar, [a, b, c]) {
    return { largo: 34, reservado: a, objetos: [
      { ...obstaculo('movil', a, 6, 10) },
      obstaculo(azar() < 0.5 ? 'bajo' : 'alto', b, 12),
      ...linea(c, 4, 8),
    ] };
  },
  paseo(nivel, azar, [a, b, c]) { // respiro: solo chapas
    return { largo: 28, objetos: [...linea(a, 0, 5), ...linea(b, 10, 5), ...linea(c, 20, 5)] };
  },
  saltos(nivel, azar, [a]) {
    return { largo: 20, objetos: [...barrera('bajo', 3), ...arco(a, 3), ...linea(a, 9, 5)] };
  },
  agachate(nivel, azar, [a]) {
    return { largo: 20, objetos: [...linea(a, 0, 4, 0.5), ...barrera('alto', 9), ...linea(a, 12, 4, 0.5)] };
  },
  saltaYagacha(nivel, azar) {
    const [primero, segundo] = azar() < 0.5 ? ['bajo', 'alto'] : ['alto', 'bajo'];
    return { largo: 24, objetos: [...barrera(primero, 3), ...barrera(segundo, 21)] };
  },
  serpiente(nivel, azar, [a, b, c]) { // esquivar a un lado y a otro
    return { largo: 46, objetos: [
      obstaculo('bloque', a, 2), obstaculo('bloque', b, 17), obstaculo('bloque', c, 32), obstaculo('bloque', a, 44),
      ...linea(b, 0, 4), ...linea(c, 17, 4), ...linea(a, 30, 4),
    ] };
  },
  embudo(nivel, azar, [a, b, c]) { // queda un solo carril libre
    return { largo: 24, objetos: [obstaculo('bloque', a, 10), obstaculo('bloque', b, 10), ...linea(c, 3, 9), obstaculo('bajo', a, 22), obstaculo('alto', b, 22)] };
  },
  surtido(nivel, azar, [a, b, c]) {
    return { largo: 16, objetos: [obstaculo('bloque', a, 6), obstaculo('alto', b, 6), obstaculo('bajo', c, 6), ...arco(c, 6)] };
  },
  pasillo(nivel, azar, [a, b, c]) { // entre dos filas de busetas
    return { largo: 34, objetos: [
      obstaculo('largo', a, 2, 22), obstaculo('largo', b, 6, 22), obstaculo(azar() < 0.5 ? 'bajo' : 'alto', c, 17),
      ...linea(c, 2, 6), ...linea(c, 21, 5),
    ] };
  },
  escalera(nivel, azar, [a, b, c]) { // vehículos escalonados con rampa en el primero
    return { largo: 48, objetos: [...subida(a, 2, 14), obstaculo('largo', b, 24, 10), obstaculo('largo', a, 40, 8), ...linea(c, 18, 14)] };
  },
  dosRampas(nivel, azar, [a, b, c]) {
    return { largo: 34, objetos: [...subida(a, 2, 22), ...subida(b, 8, 20), obstaculo('bloque', c, 16), ...linea(c, 0, 6)] };
  },
  brincoDeTecho(nivel, azar, [a, , c]) { // hueco entre dos techos: se salta
    return { largo: 44, objetos: [...subida(a, 2, 16), obstaculo('largo', a, 28, 14), ...arco(a, 26).map(o => ({ ...o, y: o.y + TECHO })), ...linea(c, 6, 16)] };
  },
  dobleContravia(nivel, azar, [a, b, c]) {
    return { largo: 50, reservado: b, objetos: [obstaculo('movil', a, 4, 8), obstaculo('movil', b, 26, 8), ...linea(c, 2, 18)] };
  },
  avalancha(nivel, azar, [a, b, c]) { // vallas y busetas alternadas
    return { largo: 40, objetos: [
      obstaculo('bloque', a, 4), obstaculo('bajo', b, 4), obstaculo('alto', b, 20), obstaculo('bloque', c, 20),
      obstaculo('bajo', a, 36), obstaculo('bloque', b, 36), ...linea(c, 28, 4),
    ] };
  },
  huecos(nivel, azar, [a, b, c]) { // se saltan
    return { largo: 30, objetos: [obstaculo('hueco', a, 5), ...arco(a, 5), obstaculo('hueco', b, 15), obstaculo('hueco', c, 15), obstaculo('hueco', a, 26), obstaculo('hueco', b, 26)] };
  },
  callejero(nivel, azar, [a, b, c]) { // un perro cruza de carril antes de llegar
    const desde = Math.abs(a - b) === 1 ? b : 0;
    return { largo: 28, objetos: [{ ...obstaculo('perro', a, 12), desde: desde === a ? c : desde }, obstaculo('alto', b, 26), ...linea(c, 2, 12)] };
  },
  intruso(nivel, azar, [a, b, c]) { // una camioneta se mete en otro carril; c queda libre
    return { largo: 36, objetos: [{ ...obstaculo('bloque', a, 16), desde: b }, obstaculo('bajo', b, 34), ...linea(c, 6, 14)] };
  },
  trampolin(nivel, azar, [a, b, c]) { // rebota y pasa volando sobre la buseta
    const vuelo = [3, 5, 7, 9, 11, 13, 15, 17].map(x => { const t = x / 17; return chapa(a, 2 + x, 0.8 + 15.8 * t - 13.5 * t * t); });
    return { largo: 34, objetos: [
      { clase: 'trampolin', tipo: 'trampolin', carril: a, d: 2, largo: 0, y: 0 },
      obstaculo('bloque', a, 11), obstaculo(azar() < 0.5 ? 'bajo' : 'alto', b, 14), ...vuelo, ...linea(c, 4, 10),
    ] };
  },
  zigzag(nivel, azar, [a, b]) {
    return { largo: 30, objetos: [
      ...linea(a, 0, 5), obstaculo('alto', a, 13),
      ...linea(b, 11, 5), obstaculo('bajo', b, 25), ...arco(b, 25),
    ] };
  },
};
export const NOMBRES_TRAMOS = Object.keys(TRAMOS);
// dificultad a partir de la cual aparece cada tramo (los que no figuran salen desde el principio)
const DESDE = { callejero: 1, intruso: 1, surtido: 1, trampolin: 1, pasillo: 1, serpiente: 1, saltaYagacha: 1, techos: 1, contravia: 1, escalera: 1, embudo: 2, brincoDeTecho: 2, dobleContravia: 2, avalancha: 2 };
export const disponibles = dificultad => NOMBRES_TRAMOS.filter(n => (DESDE[n] ?? 0) <= dificultad);

const mezclar = (azar) => {
  const c = [-1, 0, 1];
  for (let i = 2; i > 0; i--) { const k = Math.floor(azar() * (i + 1)); [c[i], c[k]] = [c[k], c[i]]; }
  return c;
};
// `reservado`: carril que debe quedar vacío porque por ahí aún viene un vehículo del tramo anterior
export function tramo(nivel, azar = Math.random, reservado, nombre, dificultad = nivel) {
  const opciones = disponibles(dificultad);
  const elegido = nombre ?? opciones[Math.floor(azar() * opciones.length)];
  const t = TRAMOS[elegido](nivel, azar, mezclar(azar));
  t.nombre = elegido;
  if (reservado !== undefined) t.objetos = t.objetos.filter(o => o.carril !== reservado);
  if (t.reservado === reservado) t.reservado = undefined;
  return t;
}

// los que exigen reaccionar seguido; tras DUROS_SEGUIDOS de ellos sale un paseo de respiro
export const DIFICILES = new Set(['convoy', 'techos', 'contravia', 'saltaYagacha', 'serpiente', 'embudo', 'surtido', 'pasillo', 'brincoDeTecho', 'dobleContravia', 'avalancha', 'huecos', 'callejero', 'intruso']);
export const DUROS_SEGUIDOS = 3;
// el tramo que toca en la carrera `c` ({ nivel, tramos, ultimo, reservado, duros }); pone al día todo menos `tramos`
export function siguienteTramo(c, azar = Math.random) {
  // los tramos difíciles van saliendo según se avanza; se evita repetir el anterior
  const dificultad = c.nivel - 1 + Math.min(2, Math.floor(c.tramos / 7));
  const obligado = c.tramos === 0 ? 'filas' : c.duros >= DUROS_SEGUIDOS ? 'paseo' : undefined;
  let t;
  for (let intento = 0; intento < 3 && (!t || t.nombre === c.ultimo); intento++)
    t = tramo(c.nivel, azar, c.reservado, obligado, dificultad);
  c.ultimo = t.nombre;
  c.reservado = t.reservado;
  c.duros = t.nombre === 'paseo' ? 0 : c.duros + DIFICILES.has(t.nombre);
  return t;
}
