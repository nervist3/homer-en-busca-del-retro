// El recorrido: tramos pensados (vehículos largos, rampas, techos, chapas que guían). Sin gráficos.
import { fila, METROS_POR_NIVEL, NIVELES, ALTURA_SALTO } from './logica.js';
import { COMBINADOS, combinadosDe, ALTO_TOKEN } from './infinito.js';
import { FACTOR_MOVIL, EN_MARCHA, REPARTO, conModelo, factorDe, ponerEnMarcha, choque, hasta } from './marcha.js';
export { FACTOR_MOVIL }; // los que vienen en contra se acercan más rápido (marcha.js)

export const TECHO = 2.2;   // alto de los vehículos largos
export const TECHO_CAVA = 3.0; // el camión cava, más alto: se sube por una rampa más empinada o brincando desde un techo
export const techoDe = o => o.alto ?? TECHO; // rampas y vehículos largos sin `alto` son de TECHO
export const CARRO = 3.9;   // largo del carro bajo, que se salta (logica.js: ALTO_CARRO)
export const RAMPA = 6;     // largo de una rampa

// Contacto con una rampa o un vehículo largo. `frente` es cuánto ha pasado su parte delantera
// por donde está Homer (negativo: aún no llega). Devuelve null, { apoyo } , 'frente' o 'lado'.
export function contacto(o, frente, frenteAntes, y) {
  // la rampa cuenta también en el paso en que se deja, para entregar a Homer al techo
  const cola = o.tipo === 'rampa' ? frenteAntes : frente;
  if (frente < -0.5 || cola - o.largo > 0.5) return null;
  if (o.tipo === 'rampa') {
    // se compara con la altura de un instante antes: así aguanta aunque se avance rápido
    const altura = f => techoDe(o) * Math.min(1, Math.max(0, f / o.largo));
    if (y >= altura(frenteAntes) - 0.6) return { apoyo: altura(frente) };
    // por encima de lo que da un salto desde el piso: sin rampa no se sube a ningún techo
  } else if (y >= Math.max(techoDe(o) - 0.4, ALTURA_SALTO + 0.05)) return { apoyo: techoDe(o) };
  return frenteAntes < -0.5 ? 'frente' : 'lado';
}

const obstaculo = (tipo, carril, d, largo = 0, alto = TECHO) => conAlto({ clase: 'obstaculo', tipo, carril, d, largo }, alto);
const chapa = (carril, d, y = 0.8) => ({ clase: 'chapa', carril, d, y });
const linea = (carril, d, n, y) => Array.from({ length: n }, (_, i) => chapa(carril, d + i * 1.8, y));
// arco de chapas que dibuja el salto sobre algo bajo
const arco = (carril, d) => [-2, -1, 0, 1, 2].map(i => chapa(carril, d + i * 1.5, 0.8 + 1.7 * (1 - (i / 2.4) ** 2)));
// con los súper zapatos: arco alto que dibuja un salto entero de `largo` metros
export const arcoZapatos = (carril, d, largo, altura) =>
  Array.from({ length: 9 }, (_, i) => chapa(carril, d + largo * i / 8, 0.8 + altura * (1 - (i / 4 - 1) ** 2)));
// `alto` solo cuando no es TECHO (así lo de siempre queda igual)
const conAlto = (o, alto) => (alto === TECHO ? o : { ...o, alto });
// chapas sobre un techo: `piso` dice dónde cae su sombra
const sobreTecho = (carril, d, n, alto) => linea(carril, d, n, alto + 0.8).map(o => ({ ...o, piso: alto }));
// rampa + vehículo largo, con chapas subiendo (sin sombra) y por el techo
const subida = (carril, d, largo, alto = TECHO) => [
  conAlto(obstaculo('rampa', carril, d, RAMPA), alto), conAlto(obstaculo('largo', carril, d + RAMPA, largo), alto),
  ...[1.5, 3.5, 5.5].map(x => ({ ...chapa(carril, d + x, 0.8 + alto * x / RAMPA), rampa: true })),
  ...sobreTecho(carril, d + RAMPA + 1.5, Math.floor((largo - 2) / 1.8), alto),
];
const carro = (carril, d) => obstaculo('carro', carril, d, CARRO);

export const CALMA = 100; // metros sin obstáculos al empezar: unos 6 s
// hileras de chapas que pasean por los carriles, con un respiro para cambiarse
export const calentamiento = () => [0, -1, 0, 1, 0].flatMap((carril, i) => linea(carril, 10 + i * 18, 7));

// Cada tramo deja el carril `c` (o uno con rampa) siempre transitable.
// una fila igual en los tres carriles: todo se salta o todo se pasa deslizando
const barrera = (tipo, d) => [-1, 0, 1].map(carril => obstaculo(tipo, carril, d));

// La Malta nunca va en el piso normal: un tramo solo señala su sitio y siguienteTramo decide si sale
const enTecho = (carril, d, alto = TECHO) => ({ carril, d, y: alto + 1.1, piso: alto });
// zona de lanzamientos de la persecución final: dos filas de cafeteras y la Malta en medio
const cafeteras = (azar) => ({
  nombre: 'cafeteras', largo: 32, malta: { carril: Math.floor(azar() * 3) - 1, d: 16, y: 1.1 },
  objetos: [4, 28].flatMap(d => barrera('bajo', d).map(o => ({ ...o, cafetera: true }))),
});

// Oleada: filas de vehículos altos en marcha. Cada fila tapa el carril que dejaba libre la anterior (hay que
// cambiarse) y a veces también el tercero. Los valores van por escenario
export const FILAS_OLEADA = [4, 4, 5, 5];
export const SEPARA_FILAS = [28, 33, 39, 41]; // metros entre filas: 1,25 s o más sin Monster y nunca menos de 0,7 s con ella
export const SALIDA_SUAVE = [3, 36, 0.5];     // [filas, metros, DOBLE] en los primeros tramos del Puente (dificultad 0)
export const DOBLE = [0.75, 0.75, 0.85, 0.95];  // probabilidad de que la fila deje un solo carril
const COLA_OLEADA = 22; // metros tras la última fila, para que lo quieto que sigue no quede atravesado
const oleada = (nivel, azar, [a], dificultad) => {
  const i = Math.min(FILAS_OLEADA.length, nivel) - 1, vehiculos = [], chapas = [];
  const [filas, separa, doble] = dificultad ? [FILAS_OLEADA[i], SEPARA_FILAS[i], DOBLE[i]] : SALIDA_SUAVE;
  const enMarcha = (carril, d) => conModelo({ ...obstaculo('bloque', carril, d), f: FACTOR_MOVIL }, EN_MARCHA[Math.floor(azar() * EN_MARCHA.length)]);
  let libre = a;
  for (let k = 0; k < filas; k++) {
    const d = 8 + k * separa, tapado = libre;
    libre = tapado ? 0 : azar() < 0.5 ? -1 : 1; // siempre el vecino
    vehiculos.push(enMarcha(tapado, d));
    if (azar() < doble) vehiculos.push(enMarcha(-tapado - libre, d));
    chapas.push(...linea(libre, d - 6, 4));
  }
  return { largo: 8 + (filas - 1) * separa + COLA_OLEADA,
    objetos: [...vehiculos, ...chapas.filter(x => !vehiculos.some(v => choque(v, x)))] };
};

const TRAMOS = {
  oleada,
  filas(nivel, azar) {
    const objetos = [], [primera, segunda] = [fila(nivel, azar), fila(nivel, azar)];
    // a más de 28 m/s no da tiempo de cruzar dos carriles entre las dos filas: si la primera solo deja pasar por un lado y la
    // segunda por el otro, la buseta del medio de la segunda pasa a ser algo que se salta
    const pasan = f => [-1, 0, 1].filter(c => !f.some(o => o.carril === c && o.tipo === 'bloque'));
    if (!pasan(segunda).some(c => pasan(primera).some(a => Math.abs(a - c) <= 1))) segunda.find(o => o.carril === 0).tipo = 'bajo';
    // 19 m entre filas y 3 de entrada: con las busetas más largas y a 38 m/s sigue dando tiempo de cambiarse y deslizarse
    for (const [d, f] of [[3, primera], [22, segunda]]) for (const { carril, tipo } of f) {
      objetos.push(obstaculo(tipo, carril, d));
      if (tipo === 'bajo' && azar() < 0.6) objetos.push(...arco(carril, d));
    }
    const libre = [-1, 0, 1].find(c => !objetos.some(o => o.carril === c));
    if (libre !== undefined) objetos.push(...linea(libre, 5, 6));
    return { largo: 23, objetos };
  },
  convoy(nivel, azar, [a, b, c]) {
    return { largo: 32, objetos: [
      obstaculo('largo', a, 2, 24),
      obstaculo(azar() < 0.5 ? 'bajo' : 'alto', b, 8), ...(nivel > 1 ? [obstaculo('bloque', b, 26)] : []),
      ...linea(c, 2, 14),
    ] };
  },
  rampa(nivel, azar, [a, b, c]) {
    return { largo: 37, objetos: [
      ...subida(a, 2, 27),
      obstaculo('bloque', b, 12), obstaculo(azar() < 0.5 ? 'bajo' : 'alto', c, 18),
    ] };
  },
  techos(nivel, azar, [a, b, c]) { // dos vehículos vecinos: se salta de un techo al otro
    const vecino = Math.abs(a - b) === 1 ? b : c, otro = vecino === b ? c : b;
    return { largo: 52, malta: enTecho(vecino, 44), objetos: [
      ...subida(a, 2, 32),
      obstaculo('largo', vecino, 24, 24), ...linea(vecino, 26, 11, TECHO + 0.8),
      obstaculo('bajo', otro, 14), ...arco(otro, 14),
    ] };
  },
  contravia(nivel, azar, [a, b, c]) {
    return { largo: 37, reservado: a, objetos: [
      { ...obstaculo('movil', a, 6, 13) },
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
  // la valla viene justo detrás de lo que se salta: o se rueda en cuanto se pasa (bajada rápida) o se
  // salta tarde para caer ya agachándose
  saltaYrueda(nivel, azar, [a]) {
    return { largo: 12, objetos: [...barrera('bajo', 3), ...barrera('alto', 9), ...arco(a, 3), ...linea(a, 9, 2, 0.5)] };
  },
  // y otra vez a saltar: sin cancelar el salto con la bajada rápida no se llega al piso a tiempo
  saltaRuedaSalta(nivel, azar, [a]) {
    // 24 de largo: tras el último salto queda aire para bajar de golpe antes del tramo siguiente, aun a 38 m/s
    return { largo: 24, objetos: [...barrera('bajo', 3), ...barrera('alto', 10), ...barrera('bajo', 17.5), ...linea(a, 10, 2, 0.5), ...arco(a, 17.5)] };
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
  pasillo(nivel, azar) { // efecto túnel entre dos filas de gandolas a los lados
    const lado = azar() < 0.5 ? -1 : 1;
    return { largo: 42, objetos: [
      obstaculo('largo', lado, 2, 30), obstaculo('largo', -lado, 6, 30), obstaculo(azar() < 0.5 ? 'bajo' : 'alto', 0, 20),
      ...linea(0, 2, 7), ...linea(0, 25, 7),
    ] };
  },
  tunel(nivel, azar) { // efecto túnel con rampa a un lado y gandola al otro (siempre hay dos salidas)
    const lado = azar() < 0.5 ? -1 : 1;
    return { largo: 40, objetos: [
      ...subida(lado, 2, 28),
      obstaculo('largo', -lado, 6, 30),
      obstaculo(azar() < 0.5 ? 'bajo' : 'alto', 0, 20), ...linea(0, 2, 7), ...linea(0, 25, 6),
    ] };
  },
  tunelDoble(nivel, azar) { // túnel de dos gandolas con rampa a ambos lados: se elige techo o centro
    return { largo: 38, objetos: [
      ...subida(-1, 2, 26), ...subida(1, 2, 26),
      obstaculo(azar() < 0.5 ? 'bajo' : 'alto', 0, 18), ...linea(0, 2, 6), ...linea(0, 22, 6),
    ] };
  },
  tunelCava(nivel, azar) { // túnel alto: camión cava con rampa a un lado, gandola al otro y carro saltable en medio
    const lado = azar() < 0.5 ? -1 : 1;
    return { largo: 38, malta: enTecho(lado, 28, TECHO_CAVA), objetos: [
      ...subida(lado, 2, 26, TECHO_CAVA),
      obstaculo('largo', -lado, 6, 28),
      carro(0, 16), ...arco(0, 16 + CARRO / 2), ...linea(0, 3, 5),
    ] };
  },
  gandolaRampa(nivel, azar, [a, b, c]) { // gandola larga con rampa y tráfico al lado
    return { largo: 39, objetos: [
      ...subida(a, 2, 28),
      obstaculo('bloque', b, 14), ...linea(c, 4, 15),
    ] };
  },
  escalera(nivel, azar, [a, b, c]) { // vehículos escalonados con rampa en el primero
    return { largo: 66, objetos: [...subida(a, 2, 19), obstaculo('largo', b, 31, 14), obstaculo('largo', a, 52, 11), ...linea(c, 22, 18)] };
  },
  dosRampas(nivel, azar, [a, b, c]) {
    return { largo: 43, objetos: [...subida(a, 2, 30), ...subida(b, 8, 27), obstaculo('bloque', c, 18), ...linea(c, 0, 7)] };
  },
  brincoDeTecho(nivel, azar, [a, , c]) { // hueco entre dos techos: se salta (en el infinito, ahí flota el Token Pirata)
    return { largo: 56, malta: enTecho(a, 47), token: { carril: a, d: 32, y: TECHO + ALTO_TOKEN }, objetos: [...subida(a, 2, 22), obstaculo('largo', a, 34, 19), ...arco(a, 32).map(o => ({ ...o, y: o.y + TECHO })), ...linea(c, 6, 21)] };
  },
  dobleContravia(nivel, azar, [a, b, c]) {
    return { largo: 56, reservado: b, objetos: [obstaculo('movil', a, 4, 11), obstaculo('movil', b, 30, 11), ...linea(c, 2, 20)] };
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
  intruso(nivel, azar) { // un bus avisa y se pasa al carril vecino; el tercero queda libre
    const lado = azar() < 0.5 ? -1 : 1, [desde, carril] = azar() < 0.5 ? [0, lado] : [lado, 0];
    return { largo: 36, objetos: [{ ...obstaculo('bloque', carril, 16), desde }, obstaculo('bajo', desde, 34), ...linea(-lado, 6, 14)] };
  },
  trampolin(nivel, azar, [a, b, c]) { // rebota y pasa volando sobre la buseta
    const vuelo = [3, 5, 7, 9, 11, 13, 15, 17].map(x => { const t = x / 17; return chapa(a, 2 + x, 0.8 + 15.8 * t - 13.5 * t * t); });
    return { largo: 34, objetos: [
      { clase: 'trampolin', tipo: 'trampolin', carril: a, d: 2, largo: 0, y: 0 },
      obstaculo('bloque', a, 11), obstaculo(azar() < 0.5 ? 'bajo' : 'alto', b, 14), ...vuelo, ...linea(c, 4, 10),
    ] };
  },
  // Fase 11: el camión cava (techo más alto), el carro bajo que se salta y la buseta / carrito como bloques
  cava(nivel, azar, [a, b, c]) { // rampa empinada al techo del cava; al lado, un carro que se salta
    return { largo: 39, malta: enTecho(a, 34, TECHO_CAVA), objetos: [
      ...subida(a, 2, 28, TECHO_CAVA),
      carro(b, 14), ...arco(b, 14 + CARRO / 2), ...linea(c, 4, 15),
    ] };
  },
  escalon(nivel, azar, [a, b, c]) { // del techo de un bus se brinca al del cava, que está más alto
    return { largo: 50, malta: enTecho(a, 43, TECHO_CAVA), objetos: [
      ...subida(a, 2, 20), obstaculo('largo', a, 28, 19, TECHO_CAVA),
      ...arco(a, 27).slice(0, 4).map(o => ({ ...o, y: o.y + TECHO })), ...sobreTecho(a, 32.5, 7, TECHO_CAVA),
      obstaculo('bloque', b, 24), ...linea(c, 6, 18),
    ] };
  },
  carros(nivel, azar, [a, b, c]) { // carros estacionados: se saltan (o se busca el hueco)
    return { largo: 24, objetos: [
      carro(a, 3), carro(b, 3), obstaculo('bloque', c, 3), ...arco(a, 3 + CARRO / 2),
      carro(c, 19), carro(b, 19), ...linea(a, 12, 5),
    ] };
  },
  combo(nivel, azar, [a, b, c]) { // cambiarse y saltar; enseguida, cambiarse al vecino y deslizarse
    const sigue = c === 0 ? (azar() < 0.5 ? -1 : 1) : 0, otro = -c - sigue; // los tres carriles suman 0
    // la primera fila va a 10 m de la entrada: da tiempo de cruzar dos carriles viniendo de cualquier tramo
    return { largo: 38, objetos: [
      obstaculo('bloque', a, 10), obstaculo('bloque', b, 10), obstaculo('bajo', c, 10), ...arco(c, 10),
      obstaculo('bloque', c, 34), obstaculo('alto', sigue, 34), obstaculo('bloque', otro, 34),
    ] };
  },
  zigzag(nivel, azar, [a, b]) {
    return { largo: 30, objetos: [
      ...linea(a, 0, 5), obstaculo('alto', a, 13),
      ...linea(b, 11, 5), obstaculo('bajo', b, 25), ...arco(b, 25),
    ] };
  },
};
// Eventos (versión 78): ratos cortos que rompen la monotonía. Solo salen cuando toca (siguienteTramo)
Object.assign(TRAMOS, {
  // lluvia de chapas: sin obstáculos; un camino de chapas que cambia de carril y gotas sueltas en los otros
  lluvia: (_, azar, [a]) => {
    const b = a === 0 ? (azar() < 0.5 ? -1 : 1) : 0;
    return { largo: 50, objetos: [a, b, a].flatMap((carril, i) => [...linea(carril, i * 16, 7),
      ...[-1, 0, 1].filter(c => c !== carril).map((c, k) => chapa(c, i * 16 + 4 + k * 5))]).map(o => ({ ...o, cae: true })) };
  },
  // en los techos: dos vehículos largos llenos de chapas y el tercer carril libre
  lluviaTecho: (_, azar, [a, b]) => ({ largo: 42, objetos: [...subida(a, 0, 34), ...subida(b, 0, 34)]
    .map(o => (o.clase === 'chapa' && !o.rampa ? { ...o, cae: true } : o)) }),
  // ráfaga de Bana: filas de dos cafeteras; el carril sin nada va pasando al de al lado y sus chapas lo señalan
  rafaga: (_, azar) => {
    let libre = Math.floor(azar() * 3) - 1;
    const objetos = [];
    for (let i = 0; i < 4; i++) {
      const d = 22 + i * 26;
      objetos.push(...[-1, 0, 1].filter(c => c !== libre).map(c => ({ ...obstaculo('bajo', c, d), cafetera: true })), ...linea(libre, d - 5, 5));
      libre = libre === 0 ? (azar() < 0.5 ? -1 : 1) : 0;
    }
    return { largo: 108, objetos };
  },
});
// cuáles salen en cada escenario, por turnos; el primero pasado el primer minuto (PRIMER_EVENTO, en metros) y luego cada EVENTO_CADA o algo más
export const EVENTOS_CARRERA = { 1: ['lluvia'], 2: ['lluvia', 'rafaga'], 3: ['lluviaTecho', 'rafaga'], 4: ['rafaga', 'lluviaTecho', 'lluvia'] };
export const PRIMER_EVENTO = 1200, EVENTO_CADA = 700, EVENTO_VARIA = 300;
export const NOMBRES_TRAMOS = Object.keys(TRAMOS);
// dificultad a partir de la cual aparece cada tramo (los que no figuran salen desde el principio)
// (en el Puente la dificultad no pasa de 2: las combinaciones de bajada rápida no salen en el primer escenario)
const DESDE = { callejero: 1, intruso: 1, surtido: 1, trampolin: 1, pasillo: 1, tunelCava: 1, serpiente: 1, saltaYagacha: 1, techos: 1, contravia: 1, escalera: 1, embudo: 2, brincoDeTecho: 2, dobleContravia: 2, avalancha: 2,
  saltaYrueda: 3, saltaRuedaSalta: 4, carros: 1, escalon: 2, combo: 3,
  lluvia: 99, lluviaTecho: 99, rafaga: 99 }; // 99: nunca al azar
// tramos con gandolas con rampa o efecto túnel: salen con el doble de peso en el sorteo
export const GANDOLAS = new Set(['rampa', 'techos', 'escalera', 'dosRampas', 'brincoDeTecho', 'cava', 'escalon',
  'pasillo', 'tunel', 'tunelDoble', 'tunelCava', 'gandolaRampa']);
// cada [tipo, largo, alto] de vehículo largo que puede salir: se preparan al cargar para no crearlos a media carrera
export const claveVehiculo = o => `${o.tipo}${o.largo}${o.alto ?? ''}`;
export function vehiculos() {
  const vistos = new Map();
  for (const n of NOMBRES_TRAMOS) for (const o of tramo(3, Math.random, undefined, n).objetos)
    if (o.tipo === 'largo' || o.tipo === 'movil') vistos.set(claveVehiculo(o), [o.tipo, o.largo, o.alto]);
  return [...vistos.values()];
}
export const disponibles = dificultad => NOMBRES_TRAMOS.filter(n => (DESDE[n] ?? 0) <= dificultad);

const mezclar = (azar) => {
  const c = [-1, 0, 1];
  for (let i = 2; i > 0; i--) { const k = Math.floor(azar() * (i + 1)); [c[i], c[k]] = [c[k], c[i]]; }
  return c;
};
// Nada del tramo nuevo (que empieza en el metro `inicio`) puede quedar atravesado por lo que aún viene en marcha
// de los anteriores: se corre el tramo entero lo justo y se quitan las chapas que estorben
function separar(t, c) {
  const inicio = c.siguiente, antes = (c.moviles ?? []).filter(m => hasta(m) > inicio - 100);
  const pisa = (o, s) => antes.some(m => choque(m, { ...o, d: inicio + s + o.d }));
  let s = 0;
  while (t.objetos.some(o => o.clase !== 'chapa' && pisa(o, s))) s++;
  t.objetos = t.objetos.filter(o => o.clase !== 'chapa' || !pisa(o, s));
  for (const o of t.objetos) o.d += s;
  t.largo += s;
  c.moviles = [...antes, ...t.objetos.filter(o => factorDe(o) !== 1).map(o => ({ ...o, d: inicio + o.d }))];
}

// `reservado`: carril que debe quedar vacío porque por ahí aún viene un vehículo del tramo anterior
export function tramo(nivel, azar = Math.random, reservado, nombre, dificultad = nivel) {
  const opciones = disponibles(dificultad).filter(n => n !== 'paseo') // el respiro solo sale cuando toca
    .flatMap(n => (GANDOLAS.has(n) ? [n, n] : [n]));
  const elegido = nombre ?? opciones[Math.floor(azar() * opciones.length)];
  const t = TRAMOS[elegido](nivel, azar, mezclar(azar), dificultad);
  t.nombre = elegido;
  if (reservado !== undefined) t.objetos = t.objetos.filter(o => o.carril !== reservado && o.desde !== reservado);
  // sin su vehículo o sin la rampa (se acaban de quitar) no hay Malta
  if (t.malta && (t.malta.carril === reservado || !t.objetos.some(o => o.tipo === 'rampa'))) t.malta = undefined;
  if (t.reservado === reservado) t.reservado = undefined;
  // el modelo se elige aquí porque de él depende el largo del choque; el que cambia de carril es el bus claro
  for (const o of t.objetos) if (o.tipo === 'bloque' && o.modelo === undefined) conModelo(o, o.desde === undefined ? REPARTO[Math.floor(azar() * REPARTO.length)] : 2);
  return t;
}

// los que exigen reaccionar seguido; tras DUROS_SEGUIDOS de ellos sale un paseo de respiro
export const DIFICILES = new Set(['convoy', 'techos', 'contravia', 'saltaYagacha', 'serpiente', 'embudo', 'surtido', 'pasillo', 'tunel', 'tunelCava', 'brincoDeTecho', 'dobleContravia', 'avalancha', 'huecos', 'callejero', 'intruso',
  'saltaYrueda', 'saltaRuedaSalta', 'escalon', 'carros', 'combo', 'rafaga']);
export const DUROS_SEGUIDOS = 4;
// espacio entre tramos, en segundos de carrera según el escenario (nunca menos de 12 m)
export const HUECO = [0.7, 0.6, 0.52, 0.46];
export const huecoDe = (nivel, velocidad) => Math.max(12, velocidad * HUECO[Math.min(HUECO.length, nivel) - 1]);
// rareza de la Malta, en metros: la primera desde MALTA_DESDE, otra no antes de MALTA_CADA, y aun así
// solo con probabilidad MALTA_AZAR en cada sitio de riesgo
export const MALTA_DESDE = 1500, MALTA_CADA = 2000, MALTA_AZAR = 0.5;
const FINAL = NIVELES.length * METROS_POR_NIVEL;

// el tramo que toca en la carrera `c` ({ nivel, tramos, ultimo, reservado, duros, siguiente, malta });
// pone al día todo menos `tramos` y `siguiente`. En el Modo Infinito además { infinito: metro en que empezó,
// token: desde qué metro toca el Token Pirata }: dificultad del último escenario, más tramos combinados y el token
export function siguienteTramo(c, azar = Math.random) {
  const infinito = c.infinito !== undefined, nivel = infinito ? NIVELES.length : c.nivel;
  const lista = c.siguiente >= c.malta; // sin esos datos nunca sale Malta
  const zona = lista && c.siguiente >= FINAL && c.reservado === undefined && c.duros < DUROS_SEGUIDOS && azar() < MALTA_AZAR;
  // los tramos difíciles van saliendo según se avanza; se evita repetir el anterior
  const dificultad = nivel - 1 + Math.min(2, Math.floor(c.tramos / 7));
  const token = infinito && !zona && c.tramos > 0 && c.duros < DUROS_SEGUIDOS && c.reservado === undefined && c.siguiente >= c.token;
  const combinados = infinito && COMBINADOS.filter(n => n !== c.ultimo);
  // tramo por medio, una oleada de tráfico
  // con `c.evento` (metros desde los que toca), un evento; nunca en la persecución final ni pisando lo reservado
  const turno = EVENTOS_CARRERA[nivel];
  const evento = c.siguiente >= c.evento && !zona && !token && c.tramos > 0 && c.duros < DUROS_SEGUIDOS && c.reservado === undefined
    && (infinito || c.siguiente < FINAL - 200) ? turno[(c.eventos ?? 0) % turno.length] : undefined;
  const obligado = c.tramos === 0 ? 'filas' : c.duros >= DUROS_SEGUIDOS ? 'paseo' : token ? 'brincoDeTecho' : evento ? evento
    : !zona && c.ultimo !== 'oleada' ? 'oleada'
    : infinito && azar() < combinadosDe(c.siguiente - c.infinito) ? combinados[Math.floor(azar() * combinados.length)] : undefined;
  let t = zona ? cafeteras(azar) : undefined;
  for (let intento = 0; intento < 3 && (!t || (!zona && !obligado && t.nombre === c.ultimo)); intento++)
    t = tramo(nivel, azar, c.reservado, obligado, dificultad);
  if (lista && t.malta && (zona || azar() < MALTA_AZAR)) {
    t.objetos.push({ clase: 'malta', tipo: 'malta', ...t.malta });
    c.malta = c.siguiente + MALTA_CADA;
  }
  if (token) { // hasta que se resuelva (tocarlo, que huya o que quede atrás) no sale otro
    t.objetos.push({ clase: 'token', tipo: 'token', ...t.token });
    c.token = Infinity;
  }
  if (evento) {
    t.evento = evento;
    c.eventos = (c.eventos ?? 0) + 1;
    c.evento = c.siguiente + EVENTO_CADA + azar() * EVENTO_VARIA;
  }
  ponerEnMarcha(t, c, azar, c.proporcion); // c.proporcion: solo en las pruebas
  if (c.siguiente !== undefined) separar(t, c);
  c.ultimo = t.nombre;
  c.reservado = t.reservado;
  c.duros = t.nombre === 'paseo' ? 0 : c.duros + (zona || DIFICILES.has(t.nombre));
  return t;
}

export const RADIO_REVIVIR = 48, RADIO_TABLA = 30; // lo que limpian al revivir y al romperse la tabla 67
// lo que se lleva la espuma al revivir: todo obstáculo que toque el radio. Si cae una rampa, también su
// vehículo (sin ella el carril quedaría cerrado) y ninguna Malta se queda flotando sin techo
export function aLimpiar(objetos, recorrido, radio = RADIO_REVIVIR) {
  const cerca = o => {
    const falta = (o.d - recorrido) * factorDe(o);
    return falta <= radio && falta + (o.largo || 0) >= -radio;
  };
  const fuera = new Set(objetos.filter(o => (o.clase === 'obstaculo' || o.clase === 'malta') && cerca(o)));
  for (const r of [...fuera]) if (r.tipo === 'rampa')
    for (const o of objetos) if (o.tipo === 'largo' && o.carril === r.carril && Math.abs(o.d - r.d - r.largo) < 0.1) fuera.add(o);
  for (const m of objetos) if (m.clase === 'malta' && [...fuera].some(o => o.tipo === 'largo' && o.carril === m.carril && m.d >= o.d && m.d <= o.d + o.largo)) fuera.add(m);
  // ni chapas de rampa o de techo colgando de un vehículo que ya no está
  const bajo = c => [...fuera].some(o => (o.tipo === 'rampa' || o.tipo === 'largo') && o.carril === c.carril && c.d >= o.d && c.d <= o.d + o.largo);
  for (const c of objetos) if (c.clase === 'chapa' && (c.rampa || c.piso !== undefined) && bajo(c)) fuera.add(c);
  return [...fuera];
}
