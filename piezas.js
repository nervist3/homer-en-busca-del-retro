// Modelos low poly hechos con código. Cada pieza se funde en una sola malla (rápido en celular).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { modelo } from './modelos3d.js';
import { ejesDe } from './ruedas.js';
import { TRAZOS } from './letras.js';
import { TECHO_CAVA, CARRO, RAMPA } from './tramos.js';
import { LARGO_SUELTO, FRENTE_SUELTO, ALTO_SUELTO, ALTO_CARRO, MOTO } from './marcha.js';

const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });

export function pintar(g, color, x, y, z, [rx, ry, rz] = [0, 0, 0]) {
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
// el canto dorado brilla por sí mismo, de día y de noche; las caras negras casi no suman nada
materialChapa.onBeforeCompile = s => {
  const marca = '#include <emissivemap_fragment>';
  s.fragmentShader = s.fragmentShader.replace(marca, `${marca}
totalEmissiveRadiance += vColor.rgb * 0.45;`);
};
let materialFaro, oscuridad = 0;
const geometriaFaros = {};
function faros(z, xs = [-0.56, 0.56]) { // la moto lleva uno solo
  if (!materialFaro) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const d = c.getContext('2d'), g = d.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, '#fff'); g.addColorStop(0.22, '#fff2b8'); g.addColorStop(0.45, '#ffd96655'); g.addColorStop(1, '#ffd96600');
    d.fillStyle = g; d.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    materialFaro = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    anochecer(oscuridad);
  }
  const g = geometriaFaros[xs.length] ??= mergeGeometries(xs.map(x => new THREE.PlaneGeometry(0.8, 0.8).translate(x, 0.65, 0)));
  return en(new THREE.Mesh(g, materialFaro), 0, 0, z);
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
// cama elástica
export const trampolin = () => modelo('trampolin');

// valla: se pasa deslizando (el travesaño de abajo queda por encima de quien va agachado)
export const valla = () => modelo('valla', { ancho: 1.95, alto: 3.4, largo: 0.5 });

// vehículo suelto: se esquiva cambiando de carril. El frente mira a Homer y queda en z = 0.8 (ahí van los faros)
// [modelo, ancho, alto, giro]; el largo sale de marcha.js (el choque usa el mismo). El carrito de perros calientes
// muestra su costado (con la rueda) y no lleva faros; los puestos tampoco. La moto, uno
const SUELTOS = [['camioneta_azul', 1.8], ['camioneta_verde', 1.8], ['bus_claro', 1.8],
  ['porpuesto', 1.8], ['carrito', 1.5, 0], ['moto', 0.94, 0], ['cepillados', 1.8, 0], ['empanadas', 1.86, 0]]; // el alto, en marcha.js
export const BUSETAS = SUELTOS.length;
const medidasSuelto = i => ({ ancho: SUELTOS[i][1], alto: ALTO_SUELTO[i], largo: LARGO_SUELTO[i], giro: [0, SUELTOS[i][2] ?? PI / 2, 0] });
const centroSuelto = i => FRENTE_SUELTO - LARGO_SUELTO[i] / 2;
export const buseta = i => {
  const g = grupo(en(modelo(SUELTOS[i][0], medidasSuelto(i)), 0, 0, centroSuelto(i)));
  if (SUELTOS[i][2] === undefined) g.add(faros(0.83));
  if (i === MOTO) g.add(en(faros(0, [0]), 0, 0.27, 0.5)); // a la altura de su farol, delante del piloto
  return g;
};
// carro particular bajo (se salta): va de z = 0 a z = -CARRO, con los faros más abajo
export const carro = () => {
  const luces = faros(0.03);
  luces.position.y = -0.22;
  luces.scale.set(0.9, 1, 1);
  return grupo(en(modelo('carro', { ancho: 1.7, alto: ALTO_CARRO, largo: CARRO, giro: [0, PI / 2, 0] }), 0, 0, -CARRO / 2), luces);
};

// ruedas de código encima de las del modelo (que van pegadas): una sola malla por eje, que gira.
// El rin lleva una barra y una marca para que el giro se note sin parecer que va al revés
function ejes(nombre, medidas, z) {
  return ejesDe(nombre, medidas).map(e => {
    const x = e.x.toFixed(3), eje = pieza(`eje${x}`, () => [-1, 1].flatMap(s => {
      const disco = (color, r, grosor, afuera) => C(color, r, r, grosor, s * (+x + afuera), 0, 0, 14, [0, 0, PI / 2]);
      return [disco(0x17171a, 1, 0.09, -0.015), disco(0xb9c0c9, 0.6, 0.02, 0.032),
        B(0x2a2d33, 0.012, 1.05, 0.22, s * (+x + 0.046)), B(0x2a2d33, 0.012, 0.22, 0.22, s * (+x + 0.046), 0, 0.38)];
    }));
    eje.userData.radio = e;
    const soporte = en(grupo(eje), 0, e.y, z + e.z);
    soporte.scale.set(1, e.ry, e.rz);
    return soporte;
  });
}
const conEjes = (g, soportes) => { g.add(...soportes); g.userData.ejes = soportes.map(s => s.children[0]); return g; };

// luz de cruce: un halo naranja que no depende de la luz del escenario
let materialCruce, geometriaCruce;
export function luzCruce() {
  if (!materialCruce) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const d = c.getContext('2d'), g = d.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, '#fff0c0'); g.addColorStop(0.2, '#ffa200'); g.addColorStop(0.45, '#ff7a00dd'); g.addColorStop(1, '#ff6a0000');
    d.fillStyle = g; d.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    materialCruce = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
    geometriaCruce = new THREE.PlaneGeometry(0.9, 0.9);
  }
  return new THREE.Mesh(geometriaCruce, materialCruce);
}
// bus suelto que cambia de carril hacia `sentido` (-1 o 1): la carrocería se inclina y las ruedas no
export function busCruza(sentido) {
  const luz = en(luzCruce(), sentido * 0.72, 1, 0.9), cuerpo = grupo(...buseta(2).children, luz);
  luz.visible = false;
  const g = conEjes(grupo(cuerpo), ejes(SUELTOS[2][0], medidasSuelto(2), centroSuelto(2)));
  Object.assign(g.userData, { cuerpo, luz });
  return g;
}

// fila de busetas pegadas: se corre por encima de sus techos (2.2). La primera empieza en z = 0
const BUSES = ['bus_verde', 'bus_rojo', 'bus_claro'];
export const larga = (i, largo, rodante = false) => {
  const n = Math.max(2, Math.round(largo / 6)), tramo = largo / n; // cada bus, de 5 a 7 m
  const medidas = { ancho: 1.82, alto: 2.28, largo: tramo - 0.08, giro: [0, PI / 2, 0] };
  const centros = Array.from({ length: n }, (_, k) => -tramo * (k + 0.5));
  const g = grupo(faros(0.02), ...centros.map(z => en(modelo(BUSES[i], medidas), 0, 0, z)));
  return rodante ? conEjes(g, centros.flatMap(z => ejes(BUSES[i], medidas, z))) : g;
};
// fila de camiones cava (techo a TECHO_CAVA): la puerta de atrás mira a Homer, así la rampa llega a la caja
export const cava = largo => {
  const n = Math.max(1, Math.round(largo / 7)), tramo = largo / n;
  const medidas = { ancho: 1.9, alto: TECHO_CAVA, largo: tramo - 0.1, giro: [0, -PI / 2, 0] };
  return grupo(...Array.from({ length: n }, (_, k) => en(modelo('cava', medidas), 0, 0, -tramo * (k + 0.5))));
};
// charco en el asfalto (solo adorno): oscuro, brillante, con reflejo del cielo/ciudad y ondas cuando llueve
const estadoCharco = { value: new THREE.Vector4(0, 0, 0, 0) }; // x=tiempo, y=lluvia, z=noche, w=rayo
const materialCharco = new THREE.MeshPhongMaterial({ color: 0x2f3c4c, specular: 0xcfe2ff, shininess: 140, transparent: true, opacity: 0.78,
  depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
materialCharco.onBeforeCompile = s => {
  s.uniforms.charcoEstado = estadoCharco;
  s.vertexShader = `varying vec2 vCharcoPos;\n${s.vertexShader}`
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCharcoPos = position.xz;');
  s.fragmentShader = `uniform vec4 charcoEstado;\nvarying vec2 vCharcoPos;\n${s.fragmentShader}`
    .replace('#include <opaque_fragment>', `
      float ondas = 0.0;
      if (charcoEstado.y > 0.01) {
        vec2 p1 = vCharcoPos - vec2(0.05, 0.12);
        vec2 p2 = vCharcoPos - vec2(0.48, -0.32);
        vec2 p3 = vCharcoPos - vec2(-0.34, 0.25);
        float t1 = fract(charcoEstado.x * 0.85);
        float t2 = fract(charcoEstado.x * 0.85 + 0.37);
        float t3 = fract(charcoEstado.x * 0.85 + 0.71);
        float r1 = length(p1) - t1 * 0.68;
        float r2 = length(p2) - t2 * 0.56;
        float r3 = length(p3) - t3 * 0.62;
        ondas += exp(-r1 * r1 * 180.0) * (1.0 - t1) * sin(r1 * 28.0);
        ondas += exp(-r2 * r2 * 210.0) * (1.0 - t2) * sin(r2 * 30.0);
        ondas += exp(-r3 * r3 * 195.0) * (1.0 - t3) * sin(r3 * 26.0);
        ondas *= charcoEstado.y;
      }
      vec3 dirVista = normalize(vViewPosition);
      float fresnelCharco = pow(1.0 - saturate(dot(normal, dirVista)), 2.4);
      vec3 reflDia = mix(vec3(0.45, 0.68, 0.88), vec3(0.84, 0.93, 1.0), fresnelCharco);
      vec3 reflNoche = mix(vec3(0.18, 0.22, 0.48), vec3(0.75, 0.38, 0.82), 0.5 + 0.5 * sin(vCharcoPos.x * 3.2 + vCharcoPos.y * 2.1));
      vec3 refl = mix(reflDia, reflNoche, charcoEstado.z);
      refl = mix(refl, vec3(0.9, 0.96, 1.0), charcoEstado.w * 0.85);
      outgoingLight = mix(outgoingLight, refl, 0.28 + fresnelCharco * 0.52);
      outgoingLight += vec3(0.82, 0.92, 1.0) * max(0.0, ondas) * 0.28;
      #include <opaque_fragment>`);
};
materialCharco.customProgramCacheKey = () => 'charcoReflejoV1';
let geometriaCharco;
export function charco() {
  geometriaCharco ??= mergeGeometries([new THREE.CircleGeometry(0.7, 12), new THREE.CircleGeometry(0.45, 10).translate(0.55, 0.35, 0)])
    .rotateX(-PI / 2).scale(1, 1, 1.5);
  return new THREE.Mesh(geometriaCharco, materialCharco);
}
charco.estado = estadoCharco.value;
// rampa amarilla: sube de 0 a TECHO en RAMPA metros hacia el fondo (modelos/v2/preparar_v60.py la deja a ras del choque)
export const rampa = () => grupo(en(modelo('rampa'), 0, 0, -RAMPA / 2));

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
  const g = pintar(new THREE.ExtrudeGeometry(forma, { depth: 0.04, bevelThickness: 0.025, bevelSize: 0.045, bevelSegments: 1, curveSegments: 8 }), 0x141418, 0, 0, -0.02);
  // las caras van negras y los cantos dorados, para que se vea de lejos sobre el asfalto
  const normal = g.attributes.normal, color = g.attributes.color, canto = new THREE.Color(0xffd000);
  for (let i = 0; i < normal.count; i++) if (Math.abs(normal.getZ(i)) < 0.95) color.setXYZ(i, canto.r, canto.g, canto.b);
  return g.scale(1.15, 1.15, 1);
}
export const chapa = () => pieza('chapa', () => [anilla()], materialChapa);

// la Malta: la botella 3D con el nombre sobre su etiqueta y un halo. Lo pintado se arma una sola vez
let malteria;
function prepararMalta() {
  const lienzo = (w, h, dibujar) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    dibujar(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const etiqueta = lienzo(256, 64, d => {
    d.fillStyle = '#b3201a'; d.font = '900 30px system-ui, sans-serif'; d.textAlign = 'center'; d.textBaseline = 'middle';
    for (const x of [64, 192]) d.fillText('MALTA', x, 34, 112); // dos veces: se lee por cualquier lado
  });
  const halo = lienzo(64, 64, d => {
    const g = d.createRadialGradient(32, 32, 4, 32, 32, 32);
    g.addColorStop(0, '#ffe9a0cc'); g.addColorStop(0.5, '#ffb30066'); g.addColorStop(1, '#ff990000');
    d.fillStyle = g; d.fillRect(0, 0, 64, 64);
  });
  return {
    banda: new THREE.CylinderGeometry(0.281, 0.281, 0.2, 16, 1, true),
    papel: new THREE.MeshBasicMaterial({ map: etiqueta, transparent: true }),
    plano: new THREE.PlaneGeometry(1.8, 1.8),
    luz: new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  };
}
export function malta() {
  malteria ??= prepararMalta();
  const botella = modelo('malta', { alto: 1.15, centrado: true });
  const gira = grupo(botella, en(new THREE.Mesh(malteria.banda, malteria.papel), 0, -0.23));
  const halo = en(new THREE.Mesh(malteria.plano, malteria.luz), 0, 0, -0.3); // detrás y quieto: no gira
  const g = grupo(gira, halo);
  Object.assign(g.userData, { gira, halo });
  return g;
}
// ---------- las cajas de la carrera (dibujos de Nervis): cajón azul con botellas y cofre con chapa ----------
const TAPA = [PI / 2, 0, 0];
const sello = (z, y, oro, brillo) => [C(oro, 0.2, 0.2, 0.07, 0, y, z, 12, TAPA), C(brillo, 0.13, 0.13, 0.09, 0, y, z, 8, TAPA)];
const cajon = () => {
  const azul = 0x2f52c4, claro = 0x4a70de;
  return [
    B(azul, 1.1, 0.1, 0.86, 0, -0.38, 0),
    ...[-0.4, 0.4].map(z => B(azul, 1.1, 0.5, 0.07, 0, -0.1, z)),
    ...[-0.52, 0.52].map(x => B(azul, 0.07, 0.5, 0.86, x, -0.1, 0)),
    ...[-0.43, 0.43].map(z => B(claro, 1.18, 0.09, 0.09, 0, 0.17, z)),
    ...[-0.55, 0.55].map(x => B(claro, 0.09, 0.09, 0.95, x, 0.17, 0)),
    ...[-0.45, 0.45].map(z => B(0x14246b, 0.5, 0.12, 0.02, 0, 0.02, z)),
    ...sello(0.46, -0.2, 0xd9a520, 0xf2c744),
  ];
};
// en el cajón, lo que sale volando al abrirlo son las botellas
const botellas = () => [-0.24, 0.24].flatMap(x => [
  C(0x4a1d12, 0.17, 0.17, 0.56, x, 0.08, 0), C(0x4a1d12, 0.075, 0.17, 0.16, x, 0.44, 0),
  C(0x4a1d12, 0.07, 0.075, 0.2, x, 0.61, 0), C(0xf5cf25, 0.082, 0.082, 0.12, x, 0.57, 0), C(0xd9a520, 0.095, 0.095, 0.07, x, 0.73, 0),
]);
const cofreDe = ([cuerpo, tapa, esquina, cinta, oro, brillo, luz]) => () => [
  B(cuerpo, 0.98, 0.56, 0.86, 0, -0.16, 0),
  ...[-0.48, 0.48].flatMap(x => [-0.42, 0.42].map(z => B(esquina, 0.15, 0.62, 0.15, x, -0.16, z))),
  B(cinta, 1.02, 0.13, 0.9, 0, -0.14, 0), B(cinta, 0.16, 0.57, 0.04, 0, -0.16, 0.44),
  B(luz, 0.86, 0.12, 0.74, 0, 0.15, 0), // lo que brilla dentro
  ...sello(0.49, -0.14, oro, brillo),
];
const tapaDe = ([, tapa, esquina]) => () => [
  B(tapa, 1.02, 0.24, 0.9, 0, 0.4, 0),
  ...[-0.49, 0.49].flatMap(x => [-0.43, 0.43].map(z => B(esquina, 0.17, 0.27, 0.17, x, 0.4, z))),
];
const DORADO = [0xf2b60f, 0xffcf2e, 0x7a2f12, 0x3b74c9, 0xe0a81c, 0xf7d054, 0xfff2b0];
const HIELO = [0x8fe8ff, 0xc4f6ff, 0x2447c8, 0xf4fdff, 0xbfefff, 0xffffff, 0xe6fdff];
// ---------- las letras del reto, con volumen: trazos dorados con borde rojo (letras.js) ----------
const barra = (color, a, b, ancho, fondo) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], largo = Math.hypot(dx, dy);
  return [B(color, largo + ancho, ancho, fondo, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, [0, 0, Math.atan2(dy, dx)]), E(color, ancho * 0.62, a[0], a[1], 0), E(color, ancho * 0.62, b[0], b[1], 0)];
};
export function letraModelo(ch) {
  const trazos = TRAZOS[ch];
  const puntos = ([x, y]) => [(x - 0.5) * 0.56, (y - 0.5) * 0.9];
  const partes = (color, ancho, fondo) => trazos.flatMap(t => t.slice(1).flatMap((p, i) => barra(color, puntos(t[i]), puntos(p), ancho, fondo)));
  return pieza(`letra ${ch}`, () => [...partes(0x8f1d14, 0.25, 0.2), ...partes(0xffcf2e, 0.14, 0.3)], materialChapa);
}

const ROSA = [0xff4fa3, 0xff8ccb, 0x5a1f7a, 0xfff0f8, 0xffd6ec, 0xffffff, 0xffe3f3];
const COFRES = {
  palabra: [cofreDe(ROSA), tapaDe(ROSA), 0xff3fb4],
  malta: [cajon, botellas, 0x6f9bff],
  dorada: [cofreDe(DORADO), tapaDe(DORADO), 0xffc21e],
  diamante: [cofreDe(HIELO), tapaDe(HIELO), 0x5ff2ff],
};
const brillos = {};
export function cofre(tipo) {
  malteria ??= prepararMalta();
  const [partes, deArriba, color] = COFRES[tipo.replace(/\d+$/, '')];
  const tapa = pieza(`tapa ${tipo.replace(/\d+$/, '')}`, deArriba), gira = grupo(pieza(`cofre ${tipo.replace(/\d+$/, '')}`, partes), tapa);
  const halo = en(new THREE.Mesh(malteria.plano, brillos[tipo.replace(/\d+$/, '')] ??= Object.assign(malteria.luz.clone(), { color: new THREE.Color(color) })), 0, 0, -0.6);
  const g = grupo(gira, halo);
  Object.assign(g.userData, { gira, halo, tapa });
  return g;
}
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

// ---------- tablas con modelo propio (Meshy, modelos/v2/tablas): todas menos la clásica del 67 ----------
export const TABLAS_NUEVAS = ['candela', 'selva', 'atardecer', 'neon', 'oro', 'lago', 'feria', 'neonUrbe', 'pirata', 'empanadaTurbo', 'patacon'];
export function tablaDiseno(id) {
  const m = modelo(`tabla_${id}`, { centrado: true });
  m.geometry.computeBoundingBox();
  m.position.y = 0.07 - m.geometry.boundingBox.max.y; // la cubierta, a la altura de los pies
  return m;
}
