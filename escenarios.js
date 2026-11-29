// Los tres escenarios, basados en las fotos de la carpeta referencias (versión low poly).
import * as THREE from 'three';
import { B, C, E, pieza } from './piezas.js';
import { cielo } from './graficos.js';
import { modelo } from './modelos3d.js';
import { poblar, crearTunel } from './vida.js';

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
    rect(c, '#2d7f8c', 0, 0, 256, 256);
    c.lineWidth = 9; c.lineCap = 'round';
    ['#3c9a8e', '#276f82', '#4fae85'].forEach((color, k) => {
      c.strokeStyle = color; c.beginPath();
      for (let y = 0; y <= 256; y += 8) c.lineTo(50 + k * 75 + Math.sin(y / 256 * PI * 2 + k * 2) * 22, y);
      c.stroke();
    });
    motas(c, ['#7cc6cc', '#1f6575'], 160, 4);
  },
  estrellas: c => { // piso del Paseo
    rect(c, '#8f8a84', 0, 0, 256, 256);
    for (const [x, y] of [[128, 128], [0, 0], [256, 0], [0, 256], [256, 256]]) for (const k of reparto(8)) {
      const a = k * PI / 4, largo = k % 2 ? 70 : 118;
      poligono(c, k % 2 ? '#a9a39b' : '#6f6a68', [[x, y], [x + Math.cos(a - 0.25) * 34, y + Math.sin(a - 0.25) * 34], [x + Math.cos(a) * largo, y + Math.sin(a) * largo], [x + Math.cos(a + 0.25) * 34, y + Math.sin(a + 0.25) * 34]]);
    }
  },
  grama: c => { rect(c, '#4c9a3f', 0, 0, 256, 256); motas(c, ['#458c39', '#57a848', '#3f8234'], 600, 5); },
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
const arbolito = () => modelo('arbol', { alto: 3.1 });
// poste de luz con el brazo hacia la pista
const farol = (lado, alto) => modelo('farol', { alto, giro: [0, -lado * PI / 2, 0] });
const asta = () => pieza('asta', () => [C(0xc62f2a, 0.05, 0.06, 5.4, 0, 2.7, 0, 6), E(0xe8c34a, 0.1, 0, 5.45)]);
const farolNegro = () => modelo('farolillo', { alto: 3.7 });

// ---------- URBE ----------
const BLANCO = 0xe4ebe8, LADRILLO = 0xb25a33, CLARO = 0xd9a56a;
// celosía: cuadro terracota con rejilla clara, sobre la cara que mira a la pista (x) o a la cámara (z)
const celosia = (x, y, ancho, alto, s) => [
  B(LADRILLO, 0.06, alto, ancho, x, y),
  ...reparto(3).map(i => B(CLARO, 0.08, alto, 0.05, x - s * 0.01, y, (i - 1) * ancho / 3.4)),
  ...reparto(3).map(i => B(CLARO, 0.08, 0.05, ancho, x - s * 0.01, y + (i - 1) * alto / 3.4)),
];
const aula = (lado, conBalcon) => pieza(`aula${lado}${conBalcon}`, () => {
  const cara = -lado * 1.52;
  return [
    B(BLANCO, 3, 6.4, 6, 0, 3.2), B(0x8fb9a4, 3.1, 0.18, 6.1, 0, 6.45),
    // costado
    ...(conBalcon
      ? [1.3, 3.2, 5.1].flatMap(y => [B(0x6e7a55, 0.08, 0.8, 5.2, cara, y - 0.25), B(0x2c3a44, 0.06, 0.55, 5, cara, y + 0.5), B(BLANCO, 0.14, 0.14, 5.5, cara, y + 0.9)])
      : [-2, 0, 2].flatMap(z => [
        ...[celosia(cara, 1.3, 1, 1.3, lado), celosia(cara, 3.1, 1, 1.3, lado), celosia(cara, 4.75, 1.1, 0.9, lado), celosia(cara, 5.4, 0.55, 0.45, lado)]
          .flat().map(g => g.translate(0, 0, z)),
      ])),
    // frente: los paños naranjas
    ...[1.15, 3.05, 4.95].flatMap(y => [
      B(LADRILLO, 1.85, 1.45, 0.06, lado * 0.4, y, 3.02), B(LADRILLO, 0.5, 1.45, 0.06, -lado * 1.05, y, 3.02),
      B(0x9a4a29, 1.7, 0.05, 0.07, lado * 0.4, y + 0.3, 3.03), B(0xc9713f, 1.5, 0.05, 0.07, lado * 0.35, y - 0.35, 3.03),
    ]),
  ];
});
const letras = {};
function edificioUrbe(lado, i) {
  const letra = 'ABCEG'[(i + (lado > 0 ? 2 : 0)) % 5];
  const base = letras[letra] ??= letrero(letra, 0.7, 0.7, { color: '#0d5c8c', tam: 0.95 });
  const l = base.clone();
  l.position.set(-lado * 0.78, 2.1, 3.07);
  return grupo(aula(lado, i % 3 === 2), l);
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
  const arco = pieza('entradaUrbe', () => [
    ...LADOS.flatMap(s => [
      B(BLANCO, 1.7, 8.2, 1.2, s * 5.3, 4.1), B(LADRILLO, 1.1, 2.2, 0.08, s * 5.3, 2, 0.62), B(LADRILLO, 1.1, 2.2, 0.08, s * 5.3, 5.2, 0.62),
      B(0xb04c36, 0.22, 8.2, 0.3, s * 4.4, 4.1, 0.55),
    ]),
    B(BLANCO, 12.3, 3, 1.2, 0, 9.7), B(0xb04c36, 12.5, 0.22, 1.3, 0, 8.2),
    B(0xb04c36, 12.5, 0.2, 1.3, 0, 11.25), B(BLANCO, 5, 0.6, 1.2, 0, 11.6), B(0xb04c36, 5.2, 0.18, 1.3, 0, 11.95),
    B(BLANCO, 2, 0.5, 1.2, 0, 12.25), B(0xb04c36, 2.2, 0.18, 1.3, 0, 12.55), E(0xd8a84e, 0.3, 0, 12.9),
    ...[-3.6, 0, 3.6].flatMap(x => [
      B(0xb04c36, 1.9, 1.5, 0.08, x, 9.15, 0.62), C(0xb04c36, 0.95, 0.95, 0.08, x, 9.9, 0.62, 10, [PI / 2, 0, 0]),
      B(0x31475e, 1.1, 1.2, 0.1, x, 9.1, 0.66), C(0x31475e, 0.55, 0.55, 0.1, x, 9.7, 0.66, 10, [PI / 2, 0, 0]),
    ]),
  ]);
  const nombre = letrero('URBE', 4.2, 1, { fondo: '#e4ebe8', color: '#111' });
  nombre.position.set(0, 11.1, 0.72);
  return grupo(arco, nombre);
}

// el edificio de la entrada, a un lado: fachada blanca con tres vanos hondos y ventanas en punta
function fachadaUrbe() {
  const BORDE = 0xa8492f, VIDRIO = 0x31475e;
  // cuadro terracota con rejilla clara, mirando al frente
  const rejilla = (x, y, z) => [
    B(LADRILLO, 0.62, 0.95, 0.06, x, y, z),
    ...[-0.18, 0, 0.18].map(d => B(CLARO, 0.045, 0.95, 0.04, x + d, y, z + 0.03)),
    ...[-0.3, -0.1, 0.1, 0.3].map(d => B(CLARO, 0.62, 0.045, 0.04, x, y + d, z + 0.03)),
  ];
  // paño de ladrillo con marco blanco y sus hiladas
  const pano = (x, y, alto) => [
    B(LADRILLO, 1.3, alto, 0.06, x, y, 0.13),
    ...reparto(Math.floor(alto / 0.24)).map(i => B(0x9a4a29, 1.3, 0.03, 0.02, x, y - alto / 2 + 0.2 + i * 0.24, 0.17)),
  ];
  const punta = (color, r, x, y, z) => C(color, r, r, 0.05, x, y, z, 3, [-PI / 2, 0, 0]);
  const edificio = pieza('fachadaUrbe', () => [
    B(0xb04c36, 10.4, 0.2, 3.6, -0.6, 0.1, -0.5),
    // cuerpos laterales y fondo de los vanos
    ...LADOS.flatMap(s => [B(BLANCO, 1.7, 5.8, 1.9, s * 2.75, 3.1, -0.85), ...pano(s * 2.75, 4.35, 2.2), ...pano(s * 2.75, 1.45, 2.2)]),
    B(BLANCO, 3.8, 5.8, 0.2, 0, 3.1, -1.7),
    B(BLANCO, 3.8, 0.9, 1.9, 0, 5.55, -0.85), B(BLANCO, 3.8, 0.18, 1.5, 0, 2.7, -0.95),
    // columnas finas con filo terracota
    ...[-1.9, -0.64, 0.64, 1.9].flatMap(x => [B(BLANCO, 0.2, 4.9, 0.24, x, 2.65, 0.02), ...LADOS.map(s => B(BORDE, 0.06, 4.9, 0.28, x + s * 0.13, 2.65, 0.02))]),
    B(BORDE, 3.8, 0.1, 0.28, 0, 5.1, 0.02),
    ...[-1.27, 0, 1.27].flatMap(x => [
      // ventana en punta arriba
      B(LADRILLO, 1, 2.1, 0.05, x, 3.85, -1.57),
      B(BLANCO, 0.62, 1.2, 0.05, x, 3.6, -1.53), punta(BLANCO, 0.36, x, 4.38, -1.53),
      B(VIDRIO, 0.46, 1.1, 0.05, x, 3.6, -1.49), punta(VIDRIO, 0.27, x, 4.28, -1.49),
      B(BLANCO, 0.04, 1.35, 0.03, x, 3.75, -1.45),
      // puertas de vidrio abajo
      B(VIDRIO, 0.9, 1.9, 0.05, x, 1.15, -1.56), B(BLANCO, 0.05, 1.9, 0.03, x, 1.15, -1.52), B(BLANCO, 0.9, 0.06, 0.03, x, 1.65, -1.52),
    ]),
    // remate escalonado
    B(BORDE, 7.3, 0.14, 2, 0, 6.05, -0.85),
    ...[-1.9, 0, 1.9].flatMap(x => {
      const y = x ? 6.1 : 6.35;
      return [
        B(BLANCO, 1.5, 0.55, 0.3, x, y + 0.2, 0), B(BORDE, 1.62, 0.1, 0.36, x, y + 0.5, 0),
        B(BLANCO, 0.8, 0.35, 0.3, x, y + 0.65, 0), B(BORDE, 0.92, 0.1, 0.36, x, y + 0.85, 0),
        C(0x8d9aa6, 0.17, 0.17, 0.05, x, y + 0.3, 0.17, 10, [PI / 2, 0, 0]),
      ];
    }),
    C(BORDE, 0.28, 0.28, 0.2, 0, 7.5, 0, 10, [PI / 2, 0, 0]),
    // ala izquierda con celosías
    B(BLANCO, 1.8, 4.3, 1.4, -4.5, 2.35, -1.1), B(BORDE, 1.9, 0.1, 1.5, -4.5, 4.55, -1.1),
    ...[-4.88, -4.12].flatMap(x => [1, 2.25, 3.5].flatMap(y => rejilla(x, y, -0.37))),
    // celosías del costado que mira a la pista
    ...[-1.35, -0.45].flatMap(z => [1.4, 3.1, 4.8].flatMap(y => celosia(3.61, y, 0.65, 1.2, -1).map(g => g.translate(0, 0, z)))),
  ]);
  const nombre = letrero('URBE', 2.6, 0.7, { color: '#111', tam: 0.9 });
  nombre.position.set(0, 5.55, 0.12);
  return grupo(edificio, nombre);
}

// ---------- Puente sobre el Lago ----------
const CONCRETO = 0xd3bf9c, SOMBRA = 0xa8957a;
const barrera = () => pieza('barrera', () => LADOS.flatMap(s => [
  B(CONCRETO, 0.4, 0.5, 5.9, s * 4.1, 0.25), B(0x7f8790, 0.1, 0.1, 6, s * 4.1, 0.95),
  ...[-2, 0, 2].map(z => B(0x7f8790, 0.08, 0.5, 0.08, s * 4.1, 0.7, z)),
  B(SOMBRA, 0.9, 0.9, 6, s * 4.1, -0.55),
]));
// torre: dos patas inclinadas, vigas arriba y tirantes hacia la pista
const torre = () => pieza('torre', () => [
  ...LADOS.flatMap(s => [
    B(CONCRETO, 0.8, 18.2, 1, s * 5.5, 4.4, 0, [0, 0, s * 0.09]),
    B(CONCRETO, 0.5, 12, 0.6, s * 6.6, 1.2, 0, [0, 0, s * 0.25]),
    B(SOMBRA, 3.2, 0.9, 3.4, s * 6.6, -4),
    ...[7, 11, 15].flatMap(l => LADOS.map(t => B(0x6d737b, 0.09, 0.09, Math.hypot(l, 12.4), s * 4.55, 6.5, t * l / 2, [t * Math.atan2(12.4, l), 0, 0]))),
  ]),
  B(CONCRETO, 10.6, 0.8, 0.9, 0, 13.1), B(CONCRETO, 11.2, 0.5, 0.6, 0, 9.4),
]);
function peaje() {
  const portico = pieza('peaje', () => [
    B(0xecebe4, 11.6, 1.7, 1.4, 0, 9.3), B(0x2f9d62, 11.8, 0.18, 1.5, 0, 8.4),
    ...LADOS.flatMap(s => [
      B(0xecebe4, 0.6, 8.6, 0.6, s * 5.4, 4.3), B(0x2f9d62, 1.1, 1.8, 1.8, s * 5.1, 0.9), B(0x31475e, 0.08, 0.6, 1.2, s * 4.54, 1.35), B(0xf4c430, 1.2, 0.2, 1.9, s * 5.1, 1.9),
    ]),
  ]);
  const nombre = letrero('PUENTE GRAL. EN JEFE RAFAEL URDANETA', 11, 1.1, { color: '#14202e', tam: 0.55 });
  nombre.position.set(0, 9.3, 0.74);
  return grupo(portico, nombre);
}
const ola = () => pieza('ola', () => [B(0x6fc3cc, 2.2, 0.05, 0.25, 0, 0), B(0x6fc3cc, 1.2, 0.05, 0.2, 0.9, 0, 1.2)]);
const lancha = () => modelo('bote', { largo: 4, giro: [0, PI / 2, 0] });
// la orilla de Maracaibo a lo lejos
const orilla = i => pieza(`orilla${i}`, () => [
  B(0x3f7f45, 9, 0.8, 12, 0, 0.2), E(0x356f3c, 1.4, -2, 1, 3), E(0x3f8344, 1.2, 2.5, 0.9, -2),
  B([0xe9e2d4, 0xd8b48a, 0xc8d6de][i], 2, 2 + i * 1.4, 2, 1, 1.5 + i * 0.7, 1), B(0xe9e2d4, 1.6, 1.6, 2.4, -2, 1.2, -3),
]);

// ---------- Paseo de La Chinita ----------
const AMARILLO = 0xeec04f, CREMA = 0xf7f0dc;
const jardin = () => pieza('jardin', () => [
  B(0x2f6f2c, 0.5, 0.45, 5.6, 0, 0.22), B(0xc4332f, 0.7, 0.25, 2.2, -0.6, 0.12, 1.2), B(0xd9534a, 0.4, 0.18, 1.4, -0.6, 0.2, -1.6),
]);
const baranda = () => pieza('barandaPaseo', () => LADOS.flatMap(s => [
  B(CREMA, 0.3, 0.14, 6, s * 4.1, 0.75), B(AMARILLO, 0.36, 0.2, 6, s * 4.1, 0.1),
  ...reparto(8).map(i => B(CREMA, 0.16, 0.55, 0.2, s * 4.1, 0.45, -2.6 + i * 0.74)),
  B(AMARILLO, 0.42, 0.95, 0.42, s * 4.1, 0.5, 3),
]));
const fuente = () => modelo('fuente', { ancho: 3.4 });
const estatua = (x, y, esc) => [
  C(0xf6f4ee, 0.22 * esc, 0.75 * esc, 2.2 * esc, x, y + 1.1 * esc, 0, 8),
  C(0xf6f4ee, 0.3 * esc, 0.42 * esc, 0.8 * esc, x, y + 2.3 * esc, 0, 8), E(0xf6f4ee, 0.3 * esc, x, y + 2.95 * esc),
  C(0xf2c230, 0.3 * esc, 0.2 * esc, 0.26 * esc, x, y + 3.3 * esc, 0, 8), E(0xf6f4ee, 0.2 * esc, x + 0.38 * esc, y + 2.4 * esc, 0.25 * esc),
];
// el monumento: columnata amarilla y blanca con la Chiquinquirá en lo alto, cruzando la pista
const monumento = () => pieza('monumento', () => [
  ...LADOS.flatMap(s => [
    B(AMARILLO, 2, 8.4, 1.6, s * 5.6, 4.2), B(CREMA, 2.3, 0.35, 1.9, s * 5.6, 8.5), B(CREMA, 2.3, 0.35, 1.9, s * 5.6, 0.5),
    C(CREMA, 0.55, 0.55, 0.1, s * 5.6, 6.6, 0.84, 14, [PI / 2, 0, 0]), C(AMARILLO, 0.35, 0.35, 0.12, s * 5.6, 6.6, 0.85, 14, [PI / 2, 0, 0]),
    ...[-0.8, 0.8].map(dx => C(CREMA, 0.16, 0.16, 5.2, s * 5.6 + dx, 3.2, 0.86, 8)),
    C(AMARILLO, 0.7, 1.1, 0.8, s * 5.6, 9.05, 0, 8), ...estatua(s * 5.6, 9.4, 0.5),
  ]),
  B(CREMA, 9.4, 0.45, 1.3, 0, 9.45), B(CREMA, 9.4, 0.18, 1.1, 0, 10.15),
  ...reparto(15).map(i => B(CREMA, 0.16, 0.45, 0.16, -4.3 + i * 0.614, 9.88)),
  ...[-3.5, -1.75, 0, 1.75, 3.5].flatMap(x => [
    C(AMARILLO, 0.78, 0.78, 0.5, x, 9.15, 0, 12, [PI / 2, 0, 0], PI), C(CREMA, 0.14, 0.14, 0.9, x - 0.87, 8.75, 0, 8),
  ]),
  C(CREMA, 0.14, 0.14, 0.9, 4.37, 8.75, 0, 8),
  B(CREMA, 1.5, 0.5, 1.2, 0, 10.4), ...estatua(0, 10.6, 0.85),
]);
// monumentos modelados desde las fotos: a un lado de la pista, mirando hacia quien corre
function hito(nombre, medidas, x, giro) {
  const m = modelo(nombre, medidas);
  m.rotation.y = giro;
  m.position.x = x;
  return m;
}
const basilica = () => hito('basilica', { alto: 11 }, 0, -0.55);
const COLORES_CASA = [0xf26b5b, 0x2bb3a3, 0xffc53d, 0x5b8def, 0xe86ea4, 0x8fcf4f];
const casa = i => pieza(`casa${i}`, () => {
  const alto = 2.6 + (i % 3) * 0.8;
  return [
    B(COLORES_CASA[i], 3, alto, 4.4, 0, alto / 2), B(CREMA, 3.15, 0.22, 4.55, 0, alto), B(0xb5533c, 2.8, 0.5, 4.2, 0, alto + 0.35),
    ...[-0.8, 0.8].flatMap(x => [B(CREMA, 0.9, 1.3, 0.06, x, 1.35, 2.22), B(0x31475e, 0.7, 1.1, 0.08, x, 1.35, 2.23)]),
  ];
});

export function crearEscenarios(escena) {
  const moviles = []; // { m, largo, marcha }
  // marcha: velocidad propia además de la del recorrido
  const poner = (g, m, x, z, y = 0, largo = LARGO, marcha = 0) => { m.position.set(x, y, z); g.add(m); moviles.push({ m, largo, marcha }); };
  // piso que "corre": se desplaza el dibujo, no la malla
  const corren = [];
  function piso(g, nombre, ancho, largo, y, baldosa) {
    const mapa = lienzo(256, 256, PISOS[nombre]);
    mapa.wrapS = mapa.wrapT = THREE.RepeatWrapping;
    mapa.repeat.set(ancho / baldosa, largo / baldosa);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, largo, 6, Math.ceil(largo / 2)).rotateX(-PI / 2), new THREE.MeshLambertMaterial({ map: mapa }));
    m.position.set(0, y, -55);
    g.add(m);
    corren.push({ mapa, baldosa, ondea: nombre === 'lago' });
  }
  // bordes y rayas de carril, comunes
  escena.add(pieza('bordes', () => [-3.5, 3.5].map(x => B(0xf4c430, 0.12, 0.02, 140, x, 0.02, -55))));
  for (const i of reparto(28)) for (const x of [-1.1, 1.1]) poner(escena, pieza('raya', () => [B(0xf7f3e8, 0.12, 0.02, 1.6)]), x, 8 - i * 4, 0.03, 112);

  const temas = [
    { cielo: ['#1673d6', '#55adf2', '#bfe6fb'], nube: '#ffffffd9', armar(g) {
      piso(g, 'plazaUrbe', 120, 200, -0.06, 9);
      piso(g, 'baldosas', 7.4, 140, 0, 7.4);
      for (const i of reparto(12)) for (const s of LADOS) {
        const z = 6 - i * 10 - (s > 0 ? 4 : 0);
        if (s < 0 && (i === 9 || i === 10)) continue; // hueco despejado para la entrada
        poner(g, edificioUrbe(s, i), s * 9.4, z);
        poner(g, i % 2 ? pasillo() : muro(), s * (i % 2 ? 5.9 : 5.2), z - 5);
        poner(g, i % 2 ? palmera() : modelo('palmera1', { alto: 3.9 }), s * 5.4, z + 0.5);
        if (i % 4 === 1) poner(g, asta(), s * 4.5, z - 2);
        if (i % 4 === 3) poner(g, farol(s, 3.8), s * 4.5, z - 2);
      }
      poner(g, entradaUrbe(), 0, -42);
      const fachada = fachadaUrbe();
      fachada.rotation.y = 0.7;
      poner(g, fachada, -9.4, -92);
      poner(g, antena(), -13, -68);
    } },
    { cielo: ['#2b7fd0', '#7cc3ee', '#d6eef7'], nube: '#ffffffe6', armar(g) {
      piso(g, 'lago', 240, 200, -4.6, 30);
      piso(g, 'asfalto', 7.8, 140, 0, 7.8);
      for (const i of reparto(20)) poner(g, barrera(), 0, 8 - i * 6);
      for (const i of reparto(3)) poner(g, torre(), 0, -22 - i * 40);
      for (const i of reparto(10)) for (const s of LADOS) poner(g, farol(s, 4.8), s * 4.45, 2 - i * 12 - (s > 0 ? 6 : 0));
      for (const i of reparto(24)) poner(g, ola(), (i % 2 ? 1 : -1) * (9 + (i * 7) % 19), 8 - i * 5, -4.5);
      for (const i of reparto(6)) poner(g, orilla(i % 3), (i % 2 ? 1 : -1) * (30 + (i % 3) * 4), -i * 20, -4.6);
      poner(g, lancha(), -11, -30, -4.5); poner(g, lancha(), 14, -85, -4.5);
      poner(g, peaje(), 0, -44);
    } },
    { cielo: ['#4b4fa6', '#ee8a70', '#ffd59c'], nube: '#ffc1a8cc', armar(g) {
      piso(g, 'grama', 120, 200, -0.06, 14);
      piso(g, 'estrellas', 7.4, 140, 0, 7.4);
      for (const i of reparto(20)) {
        const z = 8 - i * 6;
        poner(g, baranda(), 0, z);
        for (const s of LADOS) {
          const despejado = s < 0 && z < -52 && z > -78; // hueco para el monumento
          if (i % 2 === 0) poner(g, jardin(), s * 5.4, z);
          if (i % 2 === 1) poner(g, i % 4 === 1 ? farolNegro() : arbolito(), s * 5, z);
          if (i % 3 === 0 && !despejado) poner(g, arbolito(), s * 10.5, z - 2);
          if (i % 2 === 0 && !despejado) poner(g, casa((i / 2 + (s > 0 ? 3 : 0)) % 6), s * 15, z - 1);
        }
      }
      for (const i of reparto(6)) poner(g, fuente(), (i % 2 ? 1 : -1) * 7.6, -6 - i * 20);
      poner(g, monumento(), 0, -42);
      poner(g, basilica(), 11, -86);
      poner(g, hito('monumento', { alto: 7 }, 0, 0.6), -9.5, -66);
      const nombre = letrero('PASEO DE LA CHINITA', 7.4, 1.2, { fondo: '#7a1f2b' });
      nombre.position.y = 9.4;
      poner(g, grupo(nombre, pieza('postesPaseo', () => LADOS.map(s => B(0x1c1e22, 0.18, 10, 0.18, s * 4.5, 5, -0.05)))), 0, -102);
    } },
  ];
  const grupos = temas.map(t => { const g = new THREE.Group(); t.armar(g); g.visible = false; escena.add(g); return g; });
  const aletear = poblar(grupos, poner, letrero);
  const cielos = temas.map(t => cielo(t.cielo, t.nube));
  for (const c of cielos) c.wrapS = THREE.RepeatWrapping; // para que las nubes puedan pasar
  const tunel = crearTunel();
  escena.add(tunel.malla);
  let actual = -1, pendiente = 0, reloj = 0;
  function mostrar(nivel) {
    pendiente = 0;
    if (nivel - 1 === actual) return;
    actual = nivel - 1;
    grupos.forEach((g, i) => { g.visible = i === actual; });
    escena.background = cielos[actual];
    escena.fog = new THREE.Fog(temas[actual].cielo[2], 48, 100);
  }
  return {
    // cambio inmediato, sin túnel (menú y comienzo de partida)
    mostrar(nivel) { tunel.malla.visible = false; mostrar(nivel); },
    // en plena carrera: aparece un túnel y el escenario cambia mientras se está dentro
    ir(nivel) {
      if (nivel - 1 === actual || pendiente) return;
      pendiente = nivel;
      tunel.malla.position.z = -75;
      tunel.malla.visible = true;
    },
    avanzar(d) {
      for (const { m, largo } of moviles) { m.position.z += d; if (m.position.z > 14) m.position.z -= largo; }
      for (const { mapa, baldosa } of corren) mapa.offset.y = (mapa.offset.y + d / baldosa) % 1;
      if (!tunel.malla.visible) return;
      tunel.malla.position.z += d;
      if (pendiente && tunel.malla.position.z > 12) mostrar(pendiente);
      if (tunel.malla.position.z - tunel.largo > 10) tunel.malla.visible = false;
    },
    // lo que se mueve aunque Homer esté quieto
    animar(dt) {
      reloj += dt;
      aletear(reloj);
      for (const { m, largo, marcha } of moviles) {
        if (!marcha) continue;
        m.position.z += marcha * dt;
        if (m.position.z > 14) m.position.z -= largo;
        else if (m.position.z < 14 - largo) m.position.z += largo;
      }
      if (escena.background?.offset) escena.background.offset.x = (reloj * 0.004) % 1;
      for (const { mapa, ondea } of corren) if (ondea) mapa.offset.x = Math.sin(reloj * 0.5) * 0.06;
    },
  };
}
