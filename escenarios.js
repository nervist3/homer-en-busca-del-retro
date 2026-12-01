// Los cuatro escenarios, basados en las fotos de la carpeta referencias (versión low poly).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { B, C, E, pieza } from './piezas.js';
import { cielo } from './graficos.js';
import { modelo } from './modelos3d.js';
import { poblar, crearTunel, AGUA } from './vida.js';
import { calleDe } from './logica.js';

const PI = Math.PI;
const LARGO = 120; // las piezas se reciclan cada 120 unidades
const reparto = n => Array.from({ length: n }, (_, i) => i);
const LADOS = [-1, 1];

// ---------- dibujos para pisos y letreros ----------
function lienzo(w, h, dibujar) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  dibujar(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const rect = (c, color, x, y, w, h) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
const circulo = (c, color, x, y, r) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fill(); };
const poligono = (c, color, puntos) => { c.fillStyle = color; c.beginPath(); puntos.forEach(([x, y]) => c.lineTo(x, y)); c.fill(); };
// manchitas repetibles (siempre las mismas)
const motas = (c, colores, n, tam) => { for (let i = 0; i < n; i++) rect(c, colores[i % colores.length], (i * 97) % 251, (i * 57 + (i * i) % 31) % 253, tam, tam); };

const PISOS = {
  baldosas: c => { // caminería de URBE
    rect(c, '#c9a98c', 0, 0, 256, 256);
    const tonos = ['#a4503a', '#b25c40', '#974532', '#ab5539'];
    for (const i of reparto(8)) for (const k of reparto(8)) rect(c, tonos[(i * 3 + k * 5 + (i * k) % 3) % 4], i * 32 + 1, k * 32 + 1, 30, 30);
  },
  plazaUrbe: c => {
    rect(c, '#dcae7e', 0, 0, 256, 256);
    circulo(c, '#ecd2aa', 64, 64, 52); circulo(c, '#ecd2aa', 192, 192, 52);
    for (const [x, y] of [[192, 64], [64, 192]]) {
      rect(c, '#a4503a', x - 40, y - 40, 80, 80);
      for (const k of reparto(6)) { rect(c, '#dcae7e', x - 40, y - 40 + k * 16, 80, 2); rect(c, '#dcae7e', x - 40 + k * 16, y - 40, 2, 80); }
    }
  },
  asfalto: c => { rect(c, '#555a61', 0, 0, 256, 256); motas(c, ['#4c5057', '#60656c', '#585d64'], 700, 3); },
  lago: c => {
    // base lisa en modo ahorro: sin rayas repetidas
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#166f86');
    g.addColorStop(1, '#1d8196');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  },
  estrellas: c => { // piso del Paseo
    rect(c, '#8f8a84', 0, 0, 256, 256);
    for (const [x, y] of [[128, 128], [0, 0], [256, 0], [0, 256], [256, 256]]) for (const k of reparto(8)) {
      const a = k * PI / 4, largo = k % 2 ? 70 : 118;
      poligono(c, k % 2 ? '#a9a39b' : '#6f6a68', [[x, y], [x + Math.cos(a - 0.25) * 34, y + Math.sin(a - 0.25) * 34], [x + Math.cos(a) * largo, y + Math.sin(a) * largo], [x + Math.cos(a + 0.25) * 34, y + Math.sin(a + 0.25) * 34]]);
    }
  },
  grama: c => { rect(c, '#4c9a3f', 0, 0, 256, 256); motas(c, ['#458c39', '#57a848', '#3f8234'], 600, 5); },
  adoquin: c => { // calles del Casco Central: adoquines trabados
    rect(c, '#7d6f5f', 0, 0, 256, 256);
    const tonos = ['#a8977f', '#9b8a73', '#b3a28a', '#94846e'];
    for (const i of reparto(16)) for (const k of reparto(9)) rect(c, tonos[(i * 7 + k * 3) % 4], k * 32 - (i % 2) * 16 + 1, i * 16 + 1, 30, 14);
  },
};

export function letrero(texto, w, h, { fondo, color = '#fff', tam = 0.62 } = {}) {
  const alto = Math.round(512 * h / w);
  const mapa = lienzo(512, alto, c => {
    if (fondo) rect(c, fondo, 0, 0, 512, alto);
    c.fillStyle = color; c.font = `900 ${Math.round(alto * tam)}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(texto, 256, alto * 0.54, 492);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: mapa, transparent: !fondo }));
}
const grupo = (...hijos) => { const g = new THREE.Group(); g.add(...hijos); return g; };

// ---------- vegetación y faroles ----------
const palmera = () => pieza('palmera', () => [
  C(0x8a6239, 0.12, 0.2, 3.4, 0, 1.7, 0, 6),
  ...reparto(7).flatMap(i => {
    const a = i * PI * 2 / 7;
    return [B(0x3f9e3a, 1.4, 0.07, 0.42, Math.cos(a) * 0.6, 3.42, -Math.sin(a) * 0.6, [0, a, 0.15]),
      B(0x55b248, 1, 0.07, 0.3, Math.cos(a) * 1.6, 3.2, -Math.sin(a) * 1.6, [0, a, -0.55])];
  }),
  C(0x6fae45, 0.16, 0.2, 0.5, 0, 3.3, 0, 6),
]);
const arbolito = () => modelo('arbol', { alto: 2.4 }); // bajo: no tapa las fachadas
// poste de luz con el brazo hacia la pista
// el modelo viene centrado contando el brazo, así que el poste queda corrido hacia fuera: aquí se lleva el pie al sitio
// (solo en el Puente: en URBE los halos de luz ya van medidos con el poste corrido)
const farol = (lado, alto, alPie = false) => {
  const m = modelo('farol', { alto, giro: [0, -lado * PI / 2, 0] });
  if (!alPie) return m;
  for (const p of m.isLOD ? m.levels.map(n => n.object) : [m]) {
    const v = p.geometry.attributes.position;
    let min = Infinity, max = -Infinity;
    for (let i = 0; i < v.count; i++) if (v.getY(i) < 0.15) { min = Math.min(min, v.getX(i)); max = Math.max(max, v.getX(i)); }
    p.position.x = -(min + max) / 2;
  }
  return new THREE.Group().add(m);
};
const farolNegro = () => modelo('farolillo', { alto: 3.7 });

// ---------- URBE ----------
const BLANCO = 0xe4ebe8, LADRILLO = 0xb25a33, CLARO = 0xd9a56a;
// celosía: cuadro terracota con rejilla clara, sobre la cara que mira a la pista (x) o a la cámara (z)
const celosia = (x, y, ancho, alto, s) => [
  B(LADRILLO, 0.06, alto, ancho, x, y),
  ...reparto(3).map(i => B(CLARO, 0.08, alto, 0.05, x - s * 0.01, y, (i - 1) * ancho / 3.4)),
  ...reparto(3).map(i => B(CLARO, 0.08, 0.05, ancho, x - s * 0.01, y + (i - 1) * alto / 3.4)),
];
// el bloque de aulas en 3D (modelos/v2/noche/preparar.py): las ventanas van en su cara -x, así que a la izquierda
// se gira media vuelta para que miren a la pista
function aula(lado) {
  const m = modelo('aula');
  if (lado < 0) m.rotation.y = PI;
  return m;
}
const letras = {};
function edificioUrbe(lado, i) {
  const letra = 'ABCEG'[(i + (lado > 0 ? 2 : 0)) % 5];
  const base = letras[letra] ??= letrero(letra, 0.7, 0.7, { fondo: '#e4ebe8', color: '#0d5c8c', tam: 0.95 });
  const l = base.clone();
  l.position.set(-lado * 0.78, 1.45, 3.07);
  return grupo(aula(lado), l);
}
const pasillo = () => pieza('pasillo', () => [
  B(0x8fc9a0, 1.7, 0.16, 5.6, 0, 2.55), B(0xf1ede0, 1.76, 0.12, 5.66, 0, 2.42),
  ...[-2.4, 2.4].flatMap(z => LADOS.map(s => B(0x6f7566, 0.14, 2.4, 0.14, s * 0.65, 1.2, z))),
]);
const muro = () => pieza('muro', () => [
  B(0xa84f36, 0.35, 0.35, 3.4, 0, 0.18), B(0xa84f36, 0.35, 0.22, 3.4, 0, 1.75),
  ...[-1.6, 0, 1.6].map(z => B(0xa84f36, 0.4, 1.7, 0.24, 0, 0.9, z)),
  ...reparto(11).map(i => B(CLARO, 0.12, 1.3, 0.07, 0, 1, -1.5 + i * 0.3)),
  ...reparto(4).map(i => B(CLARO, 0.12, 0.07, 3.2, 0, 0.55 + i * 0.3)),
]);
const antena = () => pieza('antena', () => reparto(9).flatMap(i => {
  const y = i * 2.4, ancho = 1.6 - i * 0.14, color = i % 2 ? 0xf1f1f1 : 0xc22f2f;
  return [
    ...LADOS.flatMap(s => [-1, 1].map(t => B(color, 0.14, 2.45, 0.14, s * (ancho - 0.07), y + 1.2, t * (ancho - 0.07)))),
    ...LADOS.map(t => B(color, ancho * 2, 0.1, 0.1, 0, y + 2.4, t * ancho)),
    ...LADOS.map(s => B(color, 0.09, Math.hypot(ancho * 2, 2.4), 0.09, 0, y + 1.2, ancho, [0, 0, s * Math.atan2(ancho * 2, 2.4)])),
  ];
}));
// la entrada con sus tres ventanas de arco, cruzando la pista
function entradaUrbe() {
  // el pórtico 3D (modelos/v2/urbe/preparar.py): paso de 9 de ancho y 8,2 de alto; el nombre lo pone el código
  const nombre = letrero('URBE', 4.2, 1, { fondo: '#e4ebe8', color: '#111' });
  nombre.position.set(0, 11.9, 0.98);
  return grupo(modelo('portico_urbe'), nombre);
}

// el edificio de la entrada, a un lado: pilares altos, ladrillo y escalinata
const fachadaUrbe = () => grupo(modelo('aula_urbe'));

// ---------- Puente sobre el Lago ----------
const CONCRETO = 0xd3bf9c, SOMBRA = 0xa8957a;
const barrera = () => pieza('barrera', () => LADOS.flatMap(s => [
  B(CONCRETO, 0.4, 0.3, 5.9, s * 4.1, 0.15), B(0x7f8790, 0.1, 0.08, 6, s * 4.1, 0.66),
  ...[-2, 0, 2].map(z => B(0x7f8790, 0.07, 0.36, 0.07, s * 4.1, 0.46, z)),
  B(SOMBRA, 0.9, 0.9, 6, s * 4.1, -0.55),
]));
// torre: dos patas inclinadas, vigas arriba y tirantes hacia la pista
// torres y peaje en 3D (modelos/v2/preparar_puente.py); los tirantes y las bases en el agua siguen siendo de código
const tirantes = () => pieza('torreTirantes', () => LADOS.flatMap(s => [
  B(SOMBRA, 3.2, 0.9, 3.4, s * 6.6, AGUA + 0.3),
  ...[7, 11, 15].flatMap(l => LADOS.map(t => B(0x6d737b, 0.09, 0.09, Math.hypot(l, 12.4), s * 4.15, 6.5, t * l / 2, [t * Math.atan2(12.4, l), 0, 0]))),
]));
const torre = () => {
  const pilones = modelo('torre_puente');
  pilones.position.y = -4.6; // los pilones nacen en el lago
  return grupo(pilones, tirantes());
};
function peaje() {
  const nombre = letrero('PUENTE GRAL. EN JEFE RAFAEL URDANETA', 10.4, 1.05, { color: '#14202e', tam: 0.55 });
  nombre.position.set(0, 9.4, 2.28);
  return grupo(modelo('peaje_puente'), nombre);
}
// islas del Lago de Maracaibo (modelos de Meshy sobre su banco de arena) con un aro suave de espuma
const ISLAS = ['isla_palafito', 'isla_faro', 'isla_casas'];
let matEspumaIsla;
const espumaIsla = () => {
  if (!matEspumaIsla) {
    const mapa = lienzo(128, 128, c => {
      const g = c.createRadialGradient(64, 64, 34, 64, 64, 62);
      g.addColorStop(0, 'rgba(215, 248, 255, 0)');
      g.addColorStop(0.32, 'rgba(225, 250, 255, 0.52)');
      g.addColorStop(0.62, 'rgba(175, 236, 248, 0.22)');
      g.addColorStop(1, 'rgba(160, 230, 245, 0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    });
    matEspumaIsla = new THREE.MeshBasicMaterial({ map: mapa, transparent: true, depthWrite: false });
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(13.2, 13.2).rotateX(-PI / 2), matEspumaIsla);
  m.position.y = 0.025;
  m.userData.enAhorro = false;
  return m;
};
const isla = i => {
  const m = modelo(ISLAS[i], { ancho: 11 });
  m.position.y = -0.45; // hundida hasta la orilla
  return grupo(espumaIsla(), m);
};
// islas y costa lejana en el horizonte (suaves para fundirse con la niebla; en Ahorro se ocultan)
const islaLejana = i => {
  const m = pieza(`islaLejana${i}`, () => [
    C(0x699d8b, 9.5 + i * 2, 11 + i * 2, 1.2, 0, 0.55, 0, 9),
    E(0x558a7b, 4.2 + i * 0.6, -2.5, 1.9, 1.5),
    E(0x639886, 3.4, 3.5, 1.6, -2),
    ...(i === 1 ? [B(0xcfdce0, 2.4, 4.5, 2.4, 0.5, 3, 0), B(0xdbe3e4, 2, 3.2, 2, -2.2, 2.3, -1.5)] : []),
  ]);
  m.userData.enAhorro = false;
  return grupo(m);
};

// ---------- Paseo de La Chinita ----------
const AMARILLO = 0xeec04f, CREMA = 0xf7f0dc;
const jardin = () => grupo(modelo('jardinera')); // seto con flores en su maceta
const baranda = () => pieza('barandaPaseo', () => LADOS.flatMap(s => [
  B(CREMA, 0.3, 0.14, 6, s * 4.1, 0.75), B(AMARILLO, 0.36, 0.2, 6, s * 4.1, 0.1),
  ...reparto(8).map(i => B(CREMA, 0.16, 0.55, 0.2, s * 4.1, 0.45, -2.6 + i * 0.74)),
  B(AMARILLO, 0.42, 0.95, 0.42, s * 4.1, 0.5, 3),
]));
const fuente = () => modelo('fuente', { ancho: 3.4 });
// el monumento: el arco amarillo con la Chiquinquirá en lo alto, cruzando la pista (modelos/v2/preparar_ciudad.py)
const monumento = () => grupo(modelo('arco'));
// monumentos modelados desde las fotos: a un lado de la pista, mirando hacia quien corre
function hito(nombre, medidas, x, giro) {
  const m = modelo(nombre, medidas);
  m.rotation.y = giro;
  m.position.x = x;
  return m;
}
// puestos de comida en la acera, de adorno (en Ahorro no salen): [hueco de la fila, lado, cuál]
function puesto(nombre, lado) {
  const m = modelo(nombre, { alto: 2, giro: [0, -lado * PI / 2, 0] });
  m.userData.enAhorro = false;
  return grupo(m);
}
const basilica = () => hito('basilica', { alto: 11 }, 0, -0.55);
// ---------- casas y árboles 3D de la calle ----------
// las ocho casas juntan sus texturas en una sola de 4x2: un material para todas, y cada trozo de calle (12 m, los
// dos lados) es una sola pieza. Un poco desaturadas para que chapas y obstáculos destaquen
const CASAS = ['paseo_coral', 'paseo_amarilla', 'paseo_celeste', 'paseo_verde', 'colonial_turquesa', 'colonial_rosada', 'colonial_verde', 'colonial_lila'].map(c => `casa_${c}`);
let materialCasas;
function atlasCasas() {
  const mapa = lienzo(2048, 1024, c => {
    CASAS.forEach((n, i) => c.drawImage(modelo(n).material.map.image, (i % 4) * 512, (i >> 2) * 512, 512, 512));
    c.globalCompositeOperation = 'saturation'; // gris al 18 %: quita ese tanto de saturación (Safari no tiene ctx.filter)
    rect(c, 'rgba(128,128,128,0.18)', 0, 0, 2048, 1024);
  });
  mapa.flipY = false; // las coordenadas de glTF empiezan arriba
  return new THREE.MeshLambertMaterial({ map: mapa, flatShading: true }); // vienen sin normales
}
// geometría de la casa i con la fachada (+Z del modelo) hacia la pista y el frente a «frente» metros del centro
function casa3D(i, lado, ancho, alto, frente) {
  const g = modelo(`${CASAS[i]}_lejos`, { largo: ancho, giro: [0, -lado * PI / 2, 0] }).geometry.clone().scale(1, alto, 1);
  const uv = g.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) + i % 4) / 4, (uv.getY(k) + (i >> 2)) / 2);
  g.computeBoundingBox();
  return g.translate(lado * (frente + g.boundingBox.max.x), 0, 0);
}
// casitas de bloque y zinc: [lado, hueco] en los que van en vez de la casa de la calle
const CASITAS = { casco: [[-1, 7], [1, 3], [1, 8]] };
const hayCasita = (sitio, lado, i) => !!CASITAS[sitio]?.some(([l, h]) => l === lado && h === i);
const casita = lado => modelo('casita', { largo: 5.4, giro: [0, -lado * PI / 2, 0] }); // la fachada, hacia la pista
// el trozo k de la calle: huecos 2k y 2k + 1. Un pelo más anchas que el hueco para que no queden rendijas
function manzana(sitio, k, frente) {
  materialCasas ??= atlasCasas();
  return pieza(`manzana${sitio}${k}`, () => LADOS.flatMap(lado => [0, 1].flatMap(n => {
    const hueco = hayCasita(sitio, lado, 2 * k + n) ? null : calleDe(sitio, lado)[2 * k + n];
    return (hueco?.casas ?? []).map((i, j, par) => casa3D(i, lado, 6.05 / par.length, hueco.alto, frente)
      .translate(0, 0, 3 - n * 6 + (par.length > 1 ? 1.5 - j * 3 : 0)));
  })), materialCasas);
}
// varios árboles [x, z, alto] en una sola pieza
const arboleda = (clave, arboles) => pieza(clave, () => arboles.map(([x, z, alto]) =>
  modelo('arbol_lejos', { alto }).geometry.clone().rotateY(x + z).translate(x, 0, z)), modelo('arbol_lejos').material);
// casas y árboles detrás (asoman sobre los techos; en Ahorro no salen)
function calle(g, poner, sitio, { frente, base, delante }) {
  for (const k of reparto(10)) {
    const z = 5 - k * 12;
    poner(g, manzana(sitio, k, frente), 0, z, base);
    const detras = [];
    for (const n of [0, 1]) for (const lado of LADOS) {
      const i = 2 * k + n, dz = 3 - n * 6, v = (i + (lado > 0)) % 3;
      if (delante) detras.push([lado * (15 + v * 0.8), dz - 1.5, 6.8 + v * 0.8]); // al fondo, también tras las plazas
      if (!calleDe(sitio, lado)[i]) continue; // en las plazas no: taparían los monumentos
      if (delante || i % 2 === 0) detras.push([lado * (10.4 + v * 0.4), dz, 5.8 + v * 0.7]);
      if (delante && v) detras.push([lado * (12.4 + v * 0.4), dz - 3, 6.2 + v * 0.6]);
    }
    if (!detras.length) continue;
    const fondo = grupo(arboleda(`detras${sitio}${k}`, detras)); // en un grupo: el túnel enciende lo de fuera
    fondo.children[0].userData.enAhorro = false;
    poner(g, fondo, 0, z, base);
  }
}

// ---------- Curva de Molina y Casco Central ----------
const REJA = 0x1c1e22;
// ancha: sigue por debajo de las casas para que apoyen en ella
const acera = () => pieza('acera', () => LADOS.flatMap(s => [B(0xc9c2b4, 6, 0.16, 6, s * 6.55, 0.08), B(0xe8e2d4, 0.18, 0.22, 6, s * 3.62, 0.11)]));
// cables de luz cruzando la calle entre dos postes, colgando un poco
const cables = () => pieza('cables', () => [
  ...LADOS.map(s => B(0x5b4a3a, 0.2, 7.6, 0.2, s * 5.4, 3.8)),
  ...[-0.25, 0.25].flatMap(z => reparto(4).map(k => B(REJA, 2.75, 0.04, 0.04, -4.05 + k * 2.7, 7.1 - [0.15, 0.45, 0.45, 0.15][k], z, [0, 0, [-0.11, -0.04, 0.04, 0.11][k]]))),
]);
// letrero verde de carretera sobre la pista
function portal(texto) {
  const base = pieza('portalVerde', () => [
    ...LADOS.map(s => B(0x8d96a5, 0.3, 7.6, 0.3, s * 5.2, 3.8)), B(0x8d96a5, 10.7, 0.25, 0.25, 0, 7.3, -0.15),
    B(0xf4f4f0, 7.8, 1.75, 0.1, 0, 6.35), B(0x0b6b3a, 7.6, 1.55, 0.12, 0, 6.35),
  ]);
  const nombre = letrero(texto, 7.3, 1.2, { color: '#fff', tam: 0.62 });
  nombre.position.set(0, 6.35, 0.08);
  return grupo(base, nombre);
}
// avisos de bodegas que sobresalen de la fachada, de cara a quien corre
const AVISOS = [['BODEGA', '#d8322a', '#fff'], ['PANADERÍA', '#ffd21e', '#3a1d00'], ['FARMACIA', '#1f8a4c', '#fff'],
  ['TEQUEÑOS', '#1d4ed8', '#ffd21e'], ['ABASTO', '#6d28d9', '#fff'], ['MERCADO', '#f2761f', '#fff']];
const avisos = [];
const aviso = i => (avisos[i] ??= letrero(AVISOS[i][0], 1.8, 0.5, { fondo: AVISOS[i][1], color: AVISOS[i][2], tam: 0.6 })).clone();
// el Teatro Baralt en 3D (modelos/v2/baralt/preparar.py): el arco con el nombre, que pone el código
function teatroBaralt() {
  const nombre = letrero('TEATRO BARALT', 4, 0.55, { color: '#7a5412', tam: 0.72 });
  nombre.position.set(0, 7.95, 2.88);
  return grupo(modelo('teatro_baralt'), nombre);
}

// ---------- URBE de noche: lo que brilla sin luces de verdad ----------
// ventanas encendidas y luces rojas de la antena: material que no se oscurece
const materialLuz = new THREE.MeshBasicMaterial({ vertexColors: true });
const ENCENDIDA = 0xffd27a, FRIA = 0xbfe4ff;
// cada edificio: los paños del frente (de cara a quien corre) y las celosías del costado, unas sí y otras no.
// Las medidas son las dibujadas en el modelo del aula
const ventanas = (lado, k) => pieza(`ventanas${lado}${k}`, () => {
  const cara = -lado * 1.52;
  return [
    ...[1.23, 3.14, 5.01].filter((_, f) => (f + k) % 3 !== 1).map(y => B(ENCENDIDA, 2.1, 1.25, 0.02, 0, y, 3.02)),
    // las anchas en punta (n impar) en frío una sí; a la izquierda el modelo va girado: sus ventanas, en espejo
    ...[-2.24, -0.97, 0.09, 1.15, 2.31].flatMap((z, n) => [1.19, 3.16, 5.12].filter((_, f) => (f + n + k) % 2 === 0)
      .map(y => B(n === 1 ? FRIA : ENCENDIDA, 0.01, n % 2 ? 1.1 : 0.75, n % 2 ? 0.6 : 0.32, cara, y, lado * z))),
  ];
}, materialLuz);
const lucesAntena = () => pieza('lucesAntena', () => [E(0xff2a2a, 0.3, 0, 21.9), ...LADOS.map(s => E(0xff2a2a, 0.2, s * 0.95, 12.2))], materialLuz);
// halo del farol y su charco de luz en el piso, sumados encima de lo que haya (una sola malla por farol)
let materialHalo;
const geometriasHalo = {};
function haloFarol(lado) {
  materialHalo ??= new THREE.MeshBasicMaterial({
    map: lienzo(64, 64, c => {
      const g = c.createRadialGradient(32, 32, 2, 32, 32, 32);
      g.addColorStop(0, '#fff3c4'); g.addColorStop(0.3, '#ffcf6a88'); g.addColorStop(1, '#ffb34700');
      c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    }),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  geometriasHalo[lado] ??= mergeGeometries([
    new THREE.PlaneGeometry(1.7, 1.7).translate(-lado * 0.65, 3.55, 0),
    new THREE.PlaneGeometry(4.2, 4.2).rotateX(-PI / 2).translate(-lado * 1.3, 0.04, 0),
  ]);
  return new THREE.Mesh(geometriasHalo[lado], materialHalo);
}
// cielo de noche con estrellas, luna y resplandor urbano en el horizonte (no se apaga con la noche: clima.js lo deja tal cual)
const cieloNoche = () => lienzo(256, 512, c => {
  const g = c.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#050818'); g.addColorStop(0.28, '#141c4a'); g.addColorStop(0.41, '#2d255e'); g.addColorStop(0.49, '#512d6d'); g.addColorStop(0.56, '#262c66'); g.addColorStop(1, '#262c66');
  c.fillStyle = g; c.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 70; i++) circulo(c, i % 5 ? '#c9d4ff' : '#fff', (i * 89) % 256, (i * 37 + (i * i) % 23) % 205, i % 7 ? 0.8 : 1.4);
  circulo(c, '#f4f1d8', 196, 72, 15); circulo(c, '#141c4a', 203, 68, 13);
});

// silueta baja de Maracaibo al fondo del Puente sobre el Lago (1 malla, se funde con la niebla)
function siluetaMaracaibo() {
  const mapa = lienzo(512, 128, c => {
    const niebla = c.createLinearGradient(0, 68, 0, 128);
    niebla.addColorStop(0, 'rgba(140, 182, 208, 0)');
    niebla.addColorStop(1, 'rgba(182, 218, 236, 0.72)');
    c.fillStyle = niebla; c.fillRect(0, 68, 512, 60);
    // perfiles de edificios bajos, torres y palmeras en la costa lejana
    for (let x = 0; x < 512; x += 9) {
      const h = 14 + ((x * 37) % 19) + (x % 63 === 0 ? 22 : x % 45 === 0 ? 14 : 0);
      const w = 7 + ((x * 13) % 7);
      const y = 122 - h;
      rect(c, x % 2 ? '#6e97b2' : '#7ba3bd', x, y, w, h);
      if (h > 28) rect(c, '#5f89a5', x + 1, y - 5, Math.max(3, w - 2), 6);
    }
    // palmeras bajas a lo largo de la orilla
    for (let x = 14; x < 500; x += 28) {
      const py = 104 + ((x * 11) % 8);
      rect(c, '#5b849e', x, py, 2, 18);
      circulo(c, '#5f89a4', x + 1, py, 5);
      circulo(c, '#6b94ae', x - 3, py + 2, 3.2);
      circulo(c, '#6b94ae', x + 5, py + 2, 3.2);
    }
    // velo suave abajo para fundir la base con el agua y la niebla
    const velo = c.createLinearGradient(0, 106, 0, 128);
    velo.addColorStop(0, 'rgba(196, 228, 244, 0)');
    velo.addColorStop(1, 'rgba(214, 238, 247, 0.85)');
    c.fillStyle = velo; c.fillRect(0, 106, 512, 22);
  });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 22),
    new THREE.MeshBasicMaterial({ map: mapa, transparent: true, depthWrite: false })
  );
  m.position.set(0, AGUA + 9.5, -88);
  return m;
}

// resplandor de ciudad en el horizonte de URBE de noche (1 malla, oculta en modo ahorro)
function resplandorUrbe() {
  const mapa = lienzo(256, 64, c => {
    const g = c.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, 'rgba(120, 60, 175, 0)');
    g.addColorStop(0.55, 'rgba(176, 78, 188, 0.28)');
    g.addColorStop(0.85, 'rgba(255, 132, 86, 0.45)');
    g.addColorStop(1, 'rgba(255, 168, 108, 0.12)');
    c.fillStyle = g; c.fillRect(0, 0, 256, 64);
    for (let x = 4; x < 252; x += 6) {
      const y = 48 + ((x * 19) % 10);
      circulo(c, x % 18 === 0 ? 'rgba(90, 230, 255, 0.55)' : 'rgba(255, 195, 120, 0.55)', x, y, 1.3);
    }
  });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 30),
    new THREE.MeshBasicMaterial({ map: mapa, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })
  );
  m.position.set(0, 7.5, -90);
  m.userData.enAhorro = false;
  return m;
}

// Mapa de normales para el agua del lago: si `USAR_NORMALES_ARCHIVO` está activo y existe
// `modelos/agua/normales.jpg`, lo carga; mientras tanto genera uno continuo sin rayas repetidas ni 404
const RUTA_NORMALES_AGUA = 'modelos/agua/normales.jpg';
const USAR_NORMALES_ARCHIVO = true;
function normalesAguaPrueba() {
  const N = 256, c = document.createElement('canvas');
  c.width = c.height = N;
  const ctx = c.getContext('2d'), img = ctx.createImageData(N, N), d = img.data;
  // ondas superpuestas con frecuencias periódicas en [0, 2*PI] para empalmar sin costuras
  const olas = [
    [2, 3, 0.45, 0.2], [-3, 2, 0.38, 1.4], [5, -4, 0.22, 2.7],
    [-4, -5, 0.18, 4.1], [7, 6, 0.11, 0.9], [-6, 8, 0.09, 3.3],
  ];
  for (let y = 0; y < N; y++) {
    const v = (y / N) * PI * 2;
    for (let x = 0; x < N; x++) {
      const u = (x / N) * PI * 2;
      let dx = 0, dy = 0;
      for (const [fx, fy, amp, fase] of olas) {
        const arg = fx * u + fy * v + fase, cos = Math.cos(arg);
        dx += fx * amp * cos;
        dy += fy * amp * cos;
      }
      const inv = 1 / Math.hypot(dx, dy, 5.2);
      const idx = (y * N + x) * 4;
      d[idx] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((5.2 * inv * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  return t;
}
function crearMaterialAgua(normales, tiempoUniform, avanceUniform) {
  const mat = new THREE.MeshPhongMaterial({
    color: 0x0b5870,
    specular: 0xd8ecff,
    shininess: 64,
    normalMap: normales,
    normalScale: new THREE.Vector2(0.34, 0.34),
  });
  mat.onBeforeCompile = s => {
    s.uniforms.aguaTiempo = tiempoUniform;
    s.uniforms.aguaAvance = avanceUniform;
    s.vertexShader = `varying vec2 vAguaMundo;\n${s.vertexShader}`
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAguaMundo = position.xz;');
    s.fragmentShader = `uniform float aguaTiempo;\nuniform float aguaAvance;\nvarying vec2 vAguaMundo;\n${s.fragmentShader}`
      .replace('#include <normal_fragment_maps>', `
        vec2 uvMundo = vNormalMapUv + vec2( 0.0, aguaAvance );
        vec2 uvAgua1 = uvMundo + aguaTiempo * vec2( 0.012, 0.018 );
        vec2 uvAgua2 = vec2( uvMundo.x * 0.80 - uvMundo.y * 0.26, uvMundo.x * 0.26 + uvMundo.y * 0.80 ) * 1.48 + aguaTiempo * vec2( -0.010, 0.014 );
        vec3 mapN1 = texture2D( normalMap, uvAgua1 ).xyz * 2.0 - 1.0;
        vec3 mapN2 = texture2D( normalMap, uvAgua2 ).xyz * 2.0 - 1.0;
        vec3 mapN = normalize( vec3( (mapN1.xy + mapN2.xy) * normalScale, 1.0 ) );
        normal = normalize( tbn * mapN );`)
      .replace('#include <opaque_fragment>', `
        float profundidad = smoothstep( 10.0, 56.0, abs( vAguaMundo.x ) );
        outgoingLight *= mix( vec3( 1.06, 1.12, 1.08 ), vec3( 0.62, 0.78, 0.90 ), profundidad );
        float fresnel = pow( 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ), 3.4 );
        #ifdef USE_FOG
          vec3 cieloReflejo = mix( fogColor, fogColor * 0.85 + vec3( 0.08, 0.14, 0.20 ), 0.35 );
        #else
          vec3 cieloReflejo = vec3( 0.56, 0.80, 0.92 );
        #endif
        outgoingLight = mix( outgoingLight, cieloReflejo, fresnel * 0.58 );
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'aguaLagoV3';
  return mat;
}

export function crearEscenarios(escena) {
  const quietud = matchMedia('(prefers-reduced-motion: reduce)');
  const moviles = []; // { m, largo, marcha, g }
  // marcha: velocidad propia además de la del recorrido
  const poner = (g, m, x, z, y = 0, largo = LARGO, marcha = 0) => { m.position.set(x, y, z); g.add(m); moviles.push({ m, largo, marcha, g }); };
  // piso que "corre": se desplaza el dibujo, no la malla. De fábrica cubre de z = FONDO a z = FRENTE
  const FRENTE = 15, FONDO = -125;
  const corren = [];
  const aguaTiempo = { value: 0 };
  const aguaAvance = { value: 0 };
  function lago(g, ancho, largo, y, baldosa) {
    const geo = new THREE.PlaneGeometry(ancho, largo, 6, Math.ceil(largo / 4)).rotateX(-PI / 2);
    const normales = normalesAguaPrueba();
    normales.repeat.set(ancho / baldosa, largo / baldosa);
    const matRica = crearMaterialAgua(normales, aguaTiempo, aguaAvance);
    // deja listo para usar `modelos/agua/normales.jpg` cuando se active la bandera
    if (USAR_NORMALES_ARCHIVO) new THREE.TextureLoader().load(RUTA_NORMALES_AGUA, tex => {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.colorSpace = THREE.NoColorSpace;
      tex.anisotropy = 4;
      tex.repeat.copy(normales.repeat);
      matRica.normalMap = tex;
      matRica.needsUpdate = true;
      normales.dispose();
    }, undefined, () => {});
    const rica = new THREE.Mesh(geo, matRica);
    rica.userData.enAhorro = false;
    const mapaSimple = lienzo(64, 64, PISOS.lago);
    mapaSimple.wrapS = mapaSimple.wrapT = THREE.RepeatWrapping;
    const simple = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: mapaSimple }));
    simple.userData.enAhorro = true;
    simple.visible = false;
    const m = grupo(rica, simple);
    m.position.set(0, y, -55);
    g.add(m);
    corren.push({ g, m, mapa: mapaSimple, avance: aguaAvance, baldosa, largo, corrido: 0, cerca: FRENTE, hondo: true });
  }
  function piso(g, nombre, ancho, largo, y, baldosa) {
    const mapa = lienzo(256, 256, PISOS[nombre]);
    mapa.wrapS = mapa.wrapT = THREE.RepeatWrapping;
    mapa.repeat.set(ancho / baldosa, largo / baldosa);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, largo, 6, Math.ceil(largo / 2)).rotateX(-PI / 2), new THREE.MeshLambertMaterial({ map: mapa }));
    m.position.set(0, y, -55);
    g.add(m);
    corren.push({ g, m, mapa, baldosa, largo, corrido: 0, cerca: FRENTE, hondo: y < -1 });
  }
  // deja el piso solo entre «lejos» y «cerca», sin que el dibujo cambie de sitio
  function recortar(p, lejos, cerca) {
    const largo = cerca - lejos;
    p.m.visible = largo > 0.5;
    if (!p.m.visible) return;
    p.cerca = cerca;
    p.m.scale.z = largo / p.largo;
    p.m.position.z = (lejos + cerca) / 2;
    p.mapa.repeat.y = largo / p.baldosa;
    p.mapa.offset.y = (p.corrido + (FRENTE - cerca) / p.baldosa) % 1;
  }
  // bordes y rayas de carril, comunes
  escena.add(pieza('bordes', () => [-3.5, 3.5].map(x => B(0xf4c430, 0.12, 0.02, 140, x, 0.02, -55))));
  for (const i of reparto(28)) for (const x of [-1.1, 1.1]) poner(escena, pieza('raya', () => [B(0xf7f3e8, 0.12, 0.02, 1.6)]), x, 8 - i * 4, 0.03, 112);

  // en el orden del recorrido: Puente, Paseo, Casco Central y URBE de noche
  const temas = [
    { cielo: ['#2b7fd0', '#7cc3ee', '#d6eef7'], nube: '#ffffffe6', armar(g) {
      lago(g, 240, 200, AGUA, 56);
      g.add(siluetaMaracaibo());
      piso(g, 'asfalto', 7.8, 140, 0, 7.8);
      for (const i of reparto(20)) poner(g, barrera(), 0, 8 - i * 6);
      for (const i of reparto(3)) poner(g, torre(), 0, -22 - i * 40);
      // los faroles, parados sobre el brocal: afuera del borde parecían flotar sobre el lago; se evitan torres y peaje
      const estorbaPuente = z => [-22, -62, -102].some(t => Math.abs(z - t) < 4) || Math.abs(z + 44) < 5;
      for (const i of reparto(10)) for (const s of LADOS) {
        const z = 2 - i * 12 - (s > 0 ? 6 : 0);
        if (estorbaPuente(z)) continue;
        const f = farol(s, 4.5, true);
        f.userData.enPista = true; // dentro del hueco del túnel: se oculta al pasar el túnel
        poner(g, f, s * 4.2, z, 0.3);
      }
      for (const i of reparto(6)) {
        const m = isla(i % 3);
        m.rotation.y = (i % 2 ? -1 : 1) * (PI / 4 + (i % 3 - 1) * 0.2); // la fachada, hacia el puente
        poner(g, m, (i % 2 ? 1 : -1) * (18.5 + (i % 3) * 2.8), -8 - i * 20, AGUA);
      }
      for (const i of reparto(4)) poner(g, islaLejana(i % 2), (i % 2 ? 1 : -1) * (38 + (i % 2) * 8), -18 - i * 30, AGUA);
      poner(g, peaje(), 0, -44);
    } },
    { cielo: ['#4b4fa6', '#ee8a70', '#ffd59c'], nube: '#ffc1a8cc', armar(g) {
      piso(g, 'grama', 120, 200, -0.06, 14);
      piso(g, 'estrellas', 7.4, 140, 0, 7.4);
      for (const i of reparto(20)) {
        const z = 8 - i * 6;
        poner(g, baranda(), 0, z);
        for (const s of LADOS) {
          const comida = i === 4 && s < 0 ? 'cepillados' : i === 14 && s > 0 ? 'empanadas' : null;
          if (i % 2 === 0 && (comida || (i !== 8 && i !== 18))) poner(g, comida ? puesto(comida, s) : jardin(), s * 4.95, z);
          if (i % 2 === 1) poner(g, i % 4 === 1 ? farolNegro() : arbolito(), s * 5, z);
        }
      }
      calle(g, poner, 'paseo', { frente: 5.7, base: -0.06, delante: true });
      for (const z of [-57, -75]) poner(g, fuente(), -7.6, z); // en la plaza del monumento
      poner(g, monumento(), 0, -42);
      poner(g, basilica(), 11, -86);
      poner(g, hito('monumento', { alto: 7 }, 0, 0.6), -9.5, -66);
      const nombre = letrero('PASEO DE LA CHINITA', 7.4, 1.2, { fondo: '#7a1f2b' });
      nombre.position.y = 9.4;
      poner(g, grupo(nombre, pieza('postesPaseo', () => LADOS.map(s => B(0x1c1e22, 0.18, 10, 0.18, s * 4.5, 5, -0.05)))), 0, -102);
    } },
    // la Curva de Molina y el Casco Central: calle de casas coloniales de colores, cables, bodegas y el Teatro Baralt
    { cielo: ['#2f7fd8', '#86c5ef', '#f6e3b4'], nube: '#ffffffe0', armar(g) {
      piso(g, 'adoquin', 120, 200, -0.06, 6);
      piso(g, 'asfalto', 7.8, 140, 0, 7.8);
      for (const i of reparto(20)) {
        const z = 8 - i * 6, plaza = z < -52 && z > -78; // a la izquierda, plaza frente al teatro
        poner(g, acera(), 0, z);
        if (i === 5) poner(g, puesto('empanadas', 1), 4.85, z, 0.16); // hueco libre sin cables ni casita
        if (i === 17) poner(g, puesto('cepillados', -1), -4.85, z, 0.16);
        if (i % 2 === 0 && i !== 8 && i !== 18) poner(g, aviso((i / 2) % AVISOS.length), (i % 4 || plaza ? 1 : -1) * 5.2, z - 1.5, 3.1);
        if (i % 3 === 1 && i !== 7 && i !== 19) for (const s of LADOS) if (!(plaza && s < 0)) poner(g, farolNegro(), s * 4.9, z);
      }
      calle(g, poner, 'casco', { frente: 5.55, base: 0.16, delante: false });
      for (const [s, i] of CASITAS.casco) poner(g, casita(s), s * 8.05, 8 - i * 6, 0.16); // 8,05: frente de la calle + medio fondo
      for (const i of reparto(5)) poner(g, cables(), 0, -10 - i * 24);
      const teatro = teatroBaralt();
      teatro.rotation.y = 0.78;
      poner(g, teatro, -11.4, -66);
      for (const z of [-56, -74]) poner(g, arbolito(), -6.4, z);
      poner(g, portal('CURVA DE MOLINA'), 0, -40);
      poner(g, portal('CASCO CENTRAL · CALLE CARABOBO'), 0, -100);
    } },
    // URBE de noche: el mismo campus con ventanas encendidas, faroles con halo, letreros de neón y cielo estrellado
    { cielo: ['#050818', '#141c4a', '#262c66'], noche: true, armar(g) {
      g.add(resplandorUrbe());
      piso(g, 'plazaUrbe', 120, 200, -0.06, 9);
      piso(g, 'baldosas', 7.4, 140, 0, 7.4);
      for (const i of reparto(12)) for (const s of LADOS) {
        const z = 6 - i * 10 - (s > 0 ? 4 : 0);
        if (s < 0 && (i === 9 || i === 10)) continue; // hueco despejado para la entrada
        poner(g, edificioUrbe(s, i), s * 9.4, z);
        poner(g, ventanas(s, i % 3), s * 9.4, z);
        if (i >= 7 && i <= 9) continue; // el patio de las pizarras: despejado para que se vean
        if (Math.abs(z - 5 + 42) > 3.5) poner(g, i % 2 ? pasillo() : muro(), s * (i % 2 ? 5.9 : 5.2), z - 5);
        if (Math.abs(z + 0.5 + 42) > 3.5) poner(g, palmera(), s * 5.4, z + 0.5); // de noche no se nota la del modelo, que pesa más
        if (i % 2 === 1) { poner(g, farol(s, 3.8), s * 4.5, z - 2); poner(g, haloFarol(s), s * 4.5, z - 2); }
      }
      poner(g, entradaUrbe(), 0, -42);
      poner(g, modelo('pergola'), 0, -76); // pérgola del campus sobre el camino
      // las pizarras del patio, a los dos lados antes y después de la pérgola: se pasa entre ellas, giradas hacia quien corre
      [[-1, -65], [1, -69], [-1, -83], [1, -87]].forEach(([s, z], i) => {
        const pizarra = modelo(`pizarra_${i}`);
        pizarra.rotation.y = -s * 0.95;
        poner(g, grupo(pizarra), s * 5.5, z);
      });
      const nombre = letrero('UNIVERSIDAD DR. RAFAEL BELLOSO CHACÍN', 10, 0.75, { fondo: '#0b0f2a', color: '#3dfcff', tam: 0.55 });
      poner(g, nombre, 0, -41.8, 13.7); // encima del arco de la entrada
      const fachada = fachadaUrbe();
      fachada.rotation.y = 0.7;
      poner(g, fachada, -9.4, -92);
      const neon = letrero('URBE', 2.6, 1.1, { fondo: '#0b0f2a', color: '#ff3fb4', tam: 0.85 });
      neon.position.y = 4.6;
      poner(g, grupo(neon, pieza('posteNeon', () => [B(0x1c1e22, 0.16, 4.1, 0.16, 0, 2.05)])), 6.6, -60);
      poner(g, antena(), -13, -68);
      poner(g, lucesAntena(), -13, -68);
    } },
  ];
  const grupos = temas.map(t => { const g = new THREE.Group(); t.armar(g); g.visible = false; escena.add(g); return g; });
  const aletear = poblar(grupos, poner, letrero);
  const cielos = temas.map(t => (t.noche ? cieloNoche() : cielo(t.cielo, t.nube)));
  for (const c of cielos) c.wrapS = THREE.RepeatWrapping; // para que las nubes puedan pasar
  // lo que no pasa ni es piso (las aves): crece o se encoge durante el cambio
  const fijos = grupos.map(g => g.children.filter(h => !moviles.some(o => o.m === h) && !corren.some(p => p.m === h)));
  const nieblas = temas.map(t => new THREE.Color(t.cielo[2]));
  // cielo de paso entre dos lugares: un lienzo donde el nuevo se va pintando encima del viejo
  const mezcla = lienzo(256, 512, () => {});
  mezcla.wrapS = THREE.RepeatWrapping;
  const brocha = mezcla.image.getContext('2d');
  const tunel = crearTunel();
  escena.add(tunel.malla);
  // actual: el lugar que queda atrás; destino: al que se está pasando (-1: ninguno)
  let actual = 0, destino = -1, pintado = -1, reloj = 0, girado = 0;
  const crecer = (i, k) => { for (const h of fijos[i]) { h.visible = k > 0.01; h.scale.setScalar(Math.max(0.01, k)); } };
  function mostrar(nivel) {
    destino = -1;
    actual = nivel - 1;
    // los escenarios escondidos tampoco recalculan sus posiciones cada cuadro
    grupos.forEach((g, i) => { g.visible = g.matrixWorldAutoUpdate = i === actual; crecer(i, 1); });
    for (const { m } of moviles) m.visible = true;
    for (const p of corren) recortar(p, FONDO, FRENTE);
    escena.background = cielos[actual];
    escena.userData.cieloDeNoche = temas[actual].noche ? 1 : 0; // clima.js no lo oscurece otra vez
    // la misma niebla con otro color: una niebla nueva obliga a revisar el sombreador de cada material
    escena.fog ??= new THREE.Fog(0, 48, 100);
    escena.fog.color.copy(nieblas[actual]);
    escena.fog.base = escena.fog.color.clone();
  }
  // corte: la mitad del túnel. Delante queda el lugar viejo y detrás aparece el nuevo
  function mezclar(corte) {
    const t = THREE.MathUtils.smoothstep(corte, -80, 20), paso = Math.round(t * 40) / 40;
    if (paso !== pintado) {
      pintado = paso;
      brocha.globalAlpha = 1;
      brocha.drawImage(cielos[actual].image, 0, 0);
      brocha.globalAlpha = paso;
      brocha.drawImage(cielos[destino].image, 0, 0);
      mezcla.needsUpdate = true;
    }
    escena.fog.base.lerpColors(nieblas[actual], nieblas[destino], t);
    escena.userData.cieloDeNoche = THREE.MathUtils.lerp(temas[actual].noche ? 1 : 0, temas[destino].noche ? 1 : 0, t);
    crecer(actual, 1 - t);
    crecer(destino, t);
    // los faroles del puente van dentro del ancho del túnel: se ocultan mientras el túnel pasa por encima
    const boca = tunel.malla.position.z, cola = boca - tunel.largo;
    for (const o of moviles) if (o.g === grupos[actual] && o.m.userData.enPista)
      o.m.visible = o.m.position.z >= boca || o.m.position.z <= cola;
    // los dos pisos se reparten el suelo; el lago va por debajo y no hace falta cortarlo
    for (const p of corren) {
      if (p.hondo) continue;
      if (p.g === grupos[actual]) recortar(p, Math.max(FONDO, corte), FRENTE);
      else if (p.g === grupos[destino]) recortar(p, FONDO, Math.min(FRENTE, corte));
    }
  }
  const centroTunel = () => tunel.malla.position.z - tunel.largo / 2;
  return {
    nivel: () => (destino >= 0 && centroTunel() > -30 ? destino : actual) + 1, // el que más se está viendo
    cambiando: () => destino >= 0,
    // cambio inmediato, sin túnel (menú y comienzo de partida)
    mostrar(nivel) { tunel.malla.visible = false; mostrar(nivel); },
    // en plena carrera: desde la niebla llega un túnel y el lugar cambia de lejos a cerca, sin saltos
    ir(nivel) {
      if (nivel - 1 === actual || destino >= 0) return;
      destino = nivel - 1;
      pintado = -1;
      tunel.malla.position.z = -110; // más allá de la niebla: no aparece a la vista
      tunel.malla.visible = true;
      const g = grupos[destino];
      g.visible = g.matrixWorldAutoUpdate = true;
      // lo del lugar nuevo está escondido hasta que cada cosa vuelva a nacer al fondo
      for (const o of moviles) if (o.g === g) o.m.visible = false;
      for (const p of corren) if (p.g === g) recortar(p, FONDO, FONDO);
      mezclar(centroTunel());
      escena.background = mezcla;
    },
    avanzar(d) {
      if (tunel.malla.visible) tunel.malla.position.z += d;
      const corte = centroTunel();
      for (const { m, largo, g } of moviles) {
        m.position.z += d;
        if (m.position.z <= 14) continue;
        m.position.z -= largo;
        // al volver a nacer al fondo: detrás del túnel ya es el lugar nuevo
        if (destino >= 0 && (g === grupos[actual] || g === grupos[destino])) m.visible = (g === grupos[destino]) === (m.position.z < corte);
      }
      for (const p of corren) {
        p.corrido = (p.corrido + d / p.baldosa) % 1;
        const off = (p.corrido + (FRENTE - p.cerca) / p.baldosa) % 1;
        if (p.avance) p.avance.value = off;
        p.mapa.offset.y = off;
      }
      if (destino >= 0) {
        if (corte > FRENTE + 5) mostrar(destino + 1); // todo lo viejo ya quedó detrás de la cámara
        else mezclar(corte);
      }
      if (tunel.malla.position.z - tunel.largo > 10) tunel.malla.visible = false;
    },
    // el cielo se corre con las curvas
    girar(d) { girado = (girado + d) % 1; },
    // lo que se mueve aunque Homer esté quieto
    animar(dt) {
      reloj += dt;
      aletear(reloj);
      for (const { m, largo, marcha } of moviles) {
        if (!marcha || destino >= 0) continue; // durante el cambio nadie se adelanta: cada cosa guarda su lado del túnel
        m.position.z += marcha * dt;
        if (m.position.z > 14) m.position.z -= largo;
        else if (m.position.z < 14 - largo) m.position.z += largo;
      }
      if (escena.background?.offset) escena.background.offset.x = (reloj * 0.004 + girado + 1) % 1;
      if (!quietud.matches) aguaTiempo.value += dt;
    },
  };
}
