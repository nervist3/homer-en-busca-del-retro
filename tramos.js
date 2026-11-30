// El recorrido: tramos pensados (vehículos largos, rampas, techos, chapas que guían). Sin gráficos.
import { fila, METROS_POR_NIVEL, NIVELES, ALTURA_SALTO } from './logica.js';
import { COMBINADOS, combinadosDe, ALTO_TOKEN } from './infinito.js';
import { FACTOR_MOVIL, factorDe, ponerEnMarcha, choque, hasta } from './marcha.js';
export { FACTOR_MOVIL }; // los que vienen en contra se acercan más rápido (marcha.js)

export const TECHO = 2.2;   // alto de los vehículos largos
export const TECHO_CAVA = 3.0; // el camión cava, más alto: se sube por una rampa más empinada o brincando desde un techo
export const techoDe = o => o.alto ?? TECHO; // rampas y vehículos largos sin `alto` son de TECHO
export const CARRO = 2.8;   // largo del carro bajo, que se salta (logica.js: ALTO_CARRO)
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

export const CALMA = 100; // metros sin obstáculos al empezar: unos 7 s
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
export const FILAS_OLEADA = [3, 3, 3, 3];
export const SEPARA_FILAS = [36, 42, 48, 52]; // metros entre filas: a 36 m/s son 0,9 s como poco
export const DOBLE = [0.5, 0.7, 0.85, 0.95];  // probabilidad de que la fila deje un solo carril
const COLA_OLEADA = 22; // metros tras la última fila, para que lo quieto que sigue no quede atravesado
const MODELOS_EN_MARCHA = 4; // índices de SUELTOS (piezas.js) que andan: todos menos el carrito
const oleada = (nivel, azar, [a]) => {
  const i = Math.min(FILAS_OLEADA.length, nivel) - 1, vehiculos = [], chapas = [];
  const enMarcha = (carril, d) => ({ ...obstaculo('bloque', carril, d), f: FACTOR_MOVIL, modelo: Math.floor(azar() * MODELOS_EN_MARCHA) });
  let libre = a;
  for (let k = 0; k < FILAS_OLEADA[i]; k++) {
    const d = 8 + k * SEPARA_FILAS[i], tapado = libre;
    libre = tapado ? 0 : azar() < 0.5 ? -1 : 1; // siempre el vecino
    vehiculos.push(enMarcha(tapado, d));
    if (azar() < DOBLE[i]) vehiculos.push(enMarcha(-tapado - libre, d));
    chapas.push(...linea(libre, d - 6, 4));
  }
  return { largo: 8 + (FILAS_OLEADA[i] - 1) * SEPARA_FILAS[i] + COLA_OLEADA,
    objetos: [...vehiculos, ...chapas.filter(x => !vehiculos.some(v => choque(v, x)))] };
};

const TRAMOS = {
  oleada,
  filas(nivel, azar) {
    const objetos = [], [primera, segunda] = [fila(nivel, azar), fila(nivel, azar)];
    // a más de 28 m/s no da tiempo de cruzar dos carriles en 16 m: si la primera solo deja pasar por un lado y la
    // segunda por el otro, la buseta del medio de la segunda pasa a ser algo que se salta
    const pasan = f => [-1, 0, 1].filter(c => !f.some(o => o.carril === c && o.tipo === 'bloque'));
    if (!pasan(segunda).some(c => pasan(primera).some(a => Math.abs(a - c) <= 1))) segunda.find(o => o.carril === 0).tipo = 'bajo';
    for (const [d, f] of [[0, primera], [16, segunda]]) for (const { carril, tipo } of f) {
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
    return { largo: 42, malta: enTecho(vecino, 36), objetos: [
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
  // la valla viene justo detrás de lo que se salta: o se rueda en cuanto se pasa (bajada rápida) o se
  // salta tarde para caer ya agachándose
  saltaYrueda(nivel, azar, [a]) {
    return { largo: 12, objetos: [...barrera('bajo', 3), ...barrera('alto', 9), ...arco(a, 3), ...linea(a, 9, 2, 0.5)] };
  },
  // y otra vez a saltar: sin cancelar el salto con la bajada rápida no se llega al piso a tiempo
  saltaRuedaSalta(nivel, azar, [a]) {
    return { largo: 20, objetos: [...barrera('bajo', 3), ...barrera('alto', 10), ...barrera('bajo', 18), ...linea(a, 10, 2, 0.5), ...arco(a, 18)] };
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
  brincoDeTecho(nivel, azar, [a, , c]) { // hueco entre dos techos: se salta (en el infinito, ahí flota el Token Pirata)
    return { largo: 44, malta: enTecho(a, 39), token: { carril: a, d: 26, y: TECHO + ALTO_TOKEN }, objetos: [...subida(a, 2, 16), obstaculo('largo', a, 28, 14), ...arco(a, 26).map(o => ({ ...o, y: o.y + TECHO })), ...linea(c, 6, 16)] };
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
    return { largo: 32, malta: enTecho(a, 27.6, TECHO_CAVA), objetos: [
      ...subida(a, 2, 21, TECHO_CAVA),
      carro(b, 12), ...arco(b, 12 + CARRO / 2), ...linea(c, 4, 12),
    ] };
  },
  escalon(nivel, azar, [a, b, c]) { // del techo de un bus se brinca al del cava, que está más alto
    return { largo: 40, malta: enTecho(a, 36, TECHO_CAVA), objetos: [
      ...subida(a, 2, 15), obstaculo('largo', a, 23, 14, TECHO_CAVA),
      ...arco(a, 22).slice(0, 4).map(o => ({ ...o, y: o.y + TECHO })), ...sobreTecho(a, 27.5, 5, TECHO_CAVA),
      obstaculo('bloque', b, 20), ...linea(c, 6, 14),
    ] };
  },
  carros(nivel, azar, [a, b, c]) { // carros estacionados: se saltan (o se busca el hueco)
    return { largo: 24, objetos: [
      carro(a, 3), carro(b, 3), obstaculo('bloque', c, 3), ...arco(a, 3 + CARRO / 2),
      carro(c, 19), carro(b, 19), ...linea(a, 12, 5),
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
// (en el Puente la dificultad no pasa de 2: las combinaciones de bajada rápida no salen en el primer escenario)
const DESDE = { callejero: 1, intruso: 1, surtido: 1, trampolin: 1, pasillo: 1, serpiente: 1, saltaYagacha: 1, techos: 1, contravia: 1, escalera: 1, embudo: 2, brincoDeTecho: 2, dobleContravia: 2, avalancha: 2,
  saltaYrueda: 3, saltaRuedaSalta: 4, carros: 1, escalon: 2 };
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
  const opciones = disponibles(dificultad);
  const elegido = nombre ?? opciones[Math.floor(azar() * opciones.length)];
  const t = TRAMOS[elegido](nivel, azar, mezclar(azar));
  t.nombre = elegido;
  if (reservado !== undefined) t.objetos = t.objetos.filter(o => o.carril !== reservado && o.desde !== reservado);
  // sin su vehículo o sin la rampa (se acaban de quitar) no hay Malta
  if (t.malta && (t.malta.carril === reservado || !t.objetos.some(o => o.tipo === 'rampa'))) t.malta = undefined;
  if (t.reservado === reservado) t.reservado = undefined;
  return t;
}

// los que exigen reaccionar seguido; tras DUROS_SEGUIDOS de ellos sale un paseo de respiro
export const DIFICILES = new Set(['convoy', 'techos', 'contravia', 'saltaYagacha', 'serpiente', 'embudo', 'surtido', 'pasillo', 'brincoDeTecho', 'dobleContravia', 'avalancha', 'huecos', 'callejero', 'intruso',
  'saltaYrueda', 'saltaRuedaSalta', 'escalon', 'carros']);
export const DUROS_SEGUIDOS = 3;
// espacio entre tramos, en segundos de carrera según el escenario (nunca menos de 12 m). El Puente sigue como antes
export const HUECO = [0.75, 0.7, 0.62, 0.55];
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
  const obligado = c.tramos === 0 ? 'filas' : c.duros >= DUROS_SEGUIDOS ? 'paseo' : token ? 'brincoDeTecho'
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
  ponerEnMarcha(t, c, azar, c.proporcion); // c.proporcion: solo en las pruebas
  if (c.siguiente !== undefined) separar(t, c);
  c.ultimo = t.nombre;
  c.reservado = t.reservado;
  c.duros = t.nombre === 'paseo' ? 0 : c.duros + (zona || DIFICILES.has(t.nombre));
  return t;
}

export const RADIO_REVIVIR = 30;
// lo que se lleva la espuma al revivir: todo obstáculo que toque el radio. Si cae una rampa, también su
// vehículo (sin ella el carril quedaría cerrado) y ninguna Malta se queda flotando sin techo
export function aLimpiar(objetos, recorrido) {
  const cerca = o => {
    const falta = (o.d - recorrido) * factorDe(o);
    return falta <= RADIO_REVIVIR && falta + (o.largo || 0) >= -RADIO_REVIVIR;
  };
  const fuera = new Set(objetos.filter(o => (o.clase === 'obstaculo' || o.clase === 'malta') && cerca(o)));
  for (const r of [...fuera]) if (r.tipo === 'rampa')
    for (const o of objetos) if (o.tipo === 'largo' && o.carril === r.carril && Math.abs(o.d - r.d - r.largo) < 0.1) fuera.add(o);
  for (const m of objetos) if (m.clase === 'malta' && [...fuera].some(o => o.tipo === 'largo' && o.carril === m.carril && m.d >= o.d && m.d <= o.d + o.largo)) fuera.add(m);
  return [...fuera];
}
