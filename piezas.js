// Modelos low poly hechos con código. Cada pieza se funde en una sola malla (rápido en celular).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { modelo } from './modelos3d.js';

const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });

function pintar(g, color, x, y, z, [rx, ry, rz] = [0, 0, 0]) {
  const geo = g.index ? g.toNonIndexed() : g;
  geo.deleteAttribute('uv');
  geo.rotateZ(rz).rotateX(rx).rotateY(ry).translate(x, y, z);
  const c = new THREE.Color(color).offsetHSL(0, 0.07, 0.015);
  const n = geo.attributes.position.count;
  geo.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
  return geo;
}
// B: caja · C: cilindro o cono · E: bola
// lo largo se parte en trozos para que pueda seguir la curva del mundo
export const B = (color, w, h, d, x = 0, y = 0, z = 0, giro) => pintar(new THREE.BoxGeometry(w, h, d, 1, 1, Math.max(1, Math.ceil(d / 3))), color, x, y, z, giro);
export const C = (color, rArriba, rAbajo, h, x = 0, y = 0, z = 0, lados = 8, giro, arco = Math.PI * 2) =>
  pintar(new THREE.CylinderGeometry(rArriba, rAbajo, h, lados, 1, false, -arco / 2, arco), color, x, y, z, giro);
export const E = (color, r, x = 0, y = 0, z = 0) => pintar(new THREE.IcosahedronGeometry(r, 0), color, x, y, z);

const geometrias = {};
export function pieza(clave, partes, con = material) {
  return new THREE.Mesh(geometrias[clave] ??= mergeGeometries(partes()), con);
}

// ---------- lo que brilla de noche (sin luces: material propio y halos pintados) ----------
const materialChapa = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x6f86a8, emissiveIntensity: 0 });
let materialFaro, geometriaFaros, oscuridad = 0;
function faros(z) {
  if (!materialFaro) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const d = c.getContext('2d'), g = d.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, '#fff'); g.addColorStop(0.22, '#fff2b8'); g.addColorStop(0.45, '#ffd96655'); g.addColorStop(1, '#ffd96600');
    d.fillStyle = g; d.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    materialFaro = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    geometriaFaros = mergeGeometries([-0.56, 0.56].map(x => new THREE.PlaneGeometry(0.8, 0.8).translate(x, 0.65, 0)));
    anochecer(oscuridad);
  }
  return en(new THREE.Mesh(geometriaFaros, materialFaro), 0, 0, z);
}
// noche: de 0 a 1
export function anochecer(noche) {
  oscuridad = noche;
  materialChapa.emissiveIntensity = noche;
  if (!materialFaro) return;
  materialFaro.opacity = noche;
  materialFaro.visible = noche > 0.02; // de día ni se dibujan
}

const PI = Math.PI;
const DE_FRENTE = [PI / 2, 0, 0]; // acuesta un cilindro para que su tapa mire a la cámara

// ---------- lo que tira Bana (se salta: menos de 0.8 de alto) ----------
const grupo = (...hijos) => { const g = new THREE.Group(); g.add(...hijos); return g; };
const en = (m, x, y = 0, z = 0) => { m.position.set(x, y, z); return m; };
const pala = () => en(modelo('pala', { ancho: 1.7, alto: 0.55, largo: 0.35, giro: [0, 0, PI / 2] }), 0, 0.08);
const ladrillo = () => grupo(...[[-0.43, 0], [0.43, 0], [0, 0.31]].map(([x, y]) => en(modelo('ladrillo', { ancho: 0.82, alto: 0.31, largo: 0.5 }), x, y)));
const cafetera = () => modelo('cafetera', { alto: 0.78 });
export const TIRADOS = [pala, ladrillo, cafetera];
// cama elástica: aro rojo, lona oscura con una flecha y cuatro patas
export const trampolin = () => pieza('trampolin', () => [
  C(0xe0392f, 0.95, 0.95, 0.16, 0, 0.36, 0, 12), C(0x1d2430, 0.75, 0.75, 0.06, 0, 0.45, 0, 12),
  C(0xffd21e, 0.4, 0.4, 0.03, 0, 0.49, 0, 3, [0, Math.PI, 0]),
  ...[-0.55, 0.55].flatMap(x => [-0.55, 0.55].map(z => B(0x8d96a5, 0.12, 0.32, 0.12, x, 0.16, z))),
]);

// valla: se pasa deslizando (el travesaño de abajo queda por encima de quien va agachado)
export const valla = () => modelo('valla', { ancho: 1.95, alto: 3.4, largo: 0.5 });

// vehículo suelto: se esquiva cambiando de carril. El frente mira a Homer
const SUELTOS = ['camioneta_azul', 'camioneta_verde', 'bus_claro'];
export const buseta = i => grupo(en(modelo(SUELTOS[i], { ancho: 1.8, alto: i === 2 ? 2.4 : 2.1, largo: 2.2, giro: [0, PI / 2, 0] }), 0, 0, -0.3), faros(0.83));

// fila de busetas pegadas: se corre por encima de sus techos (2.2). La primera empieza en z = 0
const BUSES = ['bus_verde', 'bus_rojo', 'bus_claro'];
export const larga = (i, largo) => {
  const n = Math.max(2, Math.round(largo / 5)), tramo = largo / n;
  return grupo(faros(0.02), ...Array.from({ length: n }, (_, k) =>
    en(modelo(BUSES[i], { ancho: 1.82, alto: 2.28, largo: tramo - 0.08, giro: [0, PI / 2, 0] }), 0, 0, -tramo * (k + 0.5))));
};
// rampa: sube de 0 a 2.2 en 6 unidades hacia el fondo (amarilla para que se lea a la primera)
export const rampa = () => pieza('rampa', () => {
  const largo = Math.hypot(6, 2.2), angulo = Math.atan2(2.2, 6);
  return [
    B(0xf4b400, 1.8, 0.14, largo, 0, 1.03, -3, [angulo, 0, 0]),
    ...[-0.86, 0.86].map(x => B(0x22252b, 0.14, 0.18, largo, x, 1.11, -3, [angulo, 0, 0])),
    ...[1, 2, 3, 4, 5].flatMap(k => [-1, 1].map(s => B(0x22252b, 0.62, 0.06, 0.18, s * 0.26, 2.2 * k / 6 + 0.04, -k, [angulo, s * 0.55, 0]))),
    ...[-0.75, 0.75].flatMap(x => [3, 5.8].map(z => B(0x565c66, 0.16, 2.2 * z / 6, 0.16, x, 1.1 * z / 6 - 0.05, -z))),
  ];
});

// hueco en la pista, con conos al borde
export const hueco = () => grupo(
  pieza('hoyo', () => [C(0x7a6a55, 1, 1.05, 0.04, 0, 0.025, 0, 9), C(0x0b0907, 0.82, 0.82, 0.05, 0, 0.03, 0, 9)]),
  ...[-0.95, 0.95].map(x => en(modelo('cono', { alto: 0.62 }), x, 0, 0.45)),
);
// perro callejero (mira hacia +z)
export const callejero = () => modelo('perro', { alto: 1 });

// aviso en el piso donde va a caer algo
export const marca = () => pieza('marca', () => [C(0xff3b30, 0.75, 0.75, 0.03, 0, 0.02, 0, 12), C(0x555a63, 0.5, 0.5, 0.04, 0, 0.025, 0, 12)]);

// ---------- recogibles ----------
// la anilla de la lata: contorno alargado, hueco redondo arriba y hueco ancho abajo
function anilla() {
  const forma = new THREE.Shape();
  forma.absarc(0, 0.17, 0.23, 0, PI);
  forma.absarc(0, -0.18, 0.2, PI, PI * 2);
  forma.closePath();
  const arriba = new THREE.Path().absellipse(0, 0.17, 0.12, 0.13, 0, PI * 2, true);
  const abajo = new THREE.Path();
  abajo.moveTo(-0.11, -0.1);
  abajo.quadraticCurveTo(0, -0.02, 0.11, -0.1);
  abajo.quadraticCurveTo(0.13, -0.28, 0, -0.28);
  abajo.quadraticCurveTo(-0.13, -0.28, -0.11, -0.1);
  forma.holes.push(arriba, abajo);
  const g = pintar(new THREE.ExtrudeGeometry(forma, { depth: 0.04, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 1, curveSegments: 8 }), 0x141418, 0, 0, -0.02);
  // las caras van negras y los cantos plateados, para que brille al girar
  const normal = g.attributes.normal, color = g.attributes.color, canto = new THREE.Color(0xd7dde6);
  for (let i = 0; i < normal.count; i++) if (Math.abs(normal.getZ(i)) < 0.95) color.setXYZ(i, canto.r, canto.g, canto.b);
  return g;
}
export const chapa = () => pieza('chapa', () => [anilla()], materialChapa);
export const PODERES = {
  monster: () => modelo('lata', { alto: 1.05, centrado: true }),
  empanada: () => modelo('empanada', { ancho: 1.15, centrado: true }),
  iman: () => modelo('desodorante', { alto: 1.15, centrado: true }),
  verity: () => modelo('verity', { alto: 1.1, centrado: true }),
  zapatos: () => grupo(...[-0.27, 0.27].map((x, i) => en(modelo('zapato', { largo: 0.95, giro: [0, Math.PI / 2, 0], centrado: true }), x, i * 0.2 - 0.1))),
  caja: () => modelo('caja', { alto: 0.85, centrado: true }),
  doble: () => pieza('doble', () => [
    C(0xffffff, 0.56, 0.56, 0.08, 0, 0, 0, 10, DE_FRENTE), C(0x8d3fd1, 0.5, 0.5, 0.12, 0, 0, 0, 10, DE_FRENTE),
    ...[0.075, -0.075].flatMap(z => {
      const s = Math.sign(z);
      return [
        B(0xffffff, 0.08, 0.34, 0.01, -s * 0.2, 0, z, [0, 0, 0.7]), B(0xffffff, 0.08, 0.34, 0.01, -s * 0.2, 0, z, [0, 0, -0.7]),
        B(0xffffff, 0.24, 0.07, 0.01, s * 0.17, 0.17, z), B(0xffffff, 0.24, 0.07, 0.01, s * 0.17, 0, z), B(0xffffff, 0.24, 0.07, 0.01, s * 0.17, -0.17, z),
        B(0xffffff, 0.07, 0.17, 0.01, s * 0.255, 0.085, z), B(0xffffff, 0.07, 0.17, 0.01, s * 0.085, -0.085, z),
      ];
    }),
  ]),
};
