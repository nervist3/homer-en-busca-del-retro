// Lo que se mueve en los escenarios: aves, banderas, carros, lanchas, vallas con memes y el túnel
import * as THREE from 'three';
import { B, pieza } from './piezas.js';
import { modelo } from './modelos3d.js';

const reparto = n => Array.from({ length: n }, (_, i) => i);
const LADOS = [-1, 1];
const grupo = (...hijos) => { const g = new THREE.Group(); g.add(...hijos); return g; };

const VALLAS = [
  ['HOMER, ¿ESE PELO ES RETRO?', '#e0392f', '#fff'], ['67', '#0b6b3a', '#fff'], ['SÉ EL MAYOR RETROLAZO', '#1d4ed8', '#ffd21e'],
  ['EMPANADAS DE CARAOTA', '#ffb703', '#3a1d00'], ['NO DISPAREN, SOY ESTÚPIDO', '#6d28d9', '#fff'], ['SE BUSCAN: PIKS Y GANDA', '#f4efe2', '#b11'],
  ['BANA, SUELTA A GANDA', '#111', '#ffd21e'], ['URBE: CLASES NOCTURNAS', '#0b1a4a', '#3dfcff'],
];

export function poblar(grupos, poner, letrero) {
  const animados = []; // funciones (segundos transcurridos)
  const [puente, paseo, casco, urbe] = grupos; // urbe: la de noche

  // vallas publicitarias a los lados, dos por lugar
  const valla = ([texto, fondo, color], lado) => {
    const cartel = letrero(texto, 3.4, texto.length < 4 ? 2.2 : 1.1, { fondo, color, tam: texto.length < 4 ? 0.85 : 0.5 });
    cartel.position.y = 4.4;
    const g = grupo(cartel, pieza('patasValla', () => [
      B(0xf4f4f0, 3.6, 0.12, 0.1, 0, 3.75, -0.06), ...LADOS.map(s => B(0x4a505a, 0.14, 3.8, 0.14, s * 1.4, 1.9, -0.08)),
    ]));
    g.rotation.y = -lado * 0.32; // un poco girada hacia quien corre
    return g;
  };
  grupos.forEach((g, i) => {
    poner(g, valla(VALLAS[i * 2], -1), -6.4, -18);
    poner(g, valla(VALLAS[i * 2 + 1], 1), 6.4, -76);
  });

  // bandadas que cruzan el cielo aleteando
  const ala = new THREE.PlaneGeometry(0.75, 0.2).rotateX(-Math.PI / 2).translate(0.37, 0, 0);
  const plumas = new THREE.MeshBasicMaterial({ color: 0x26303d, side: THREE.DoubleSide });
  // pelícanos sobre el lago
  const pelicanos = grupo(...[[0, 0, 0], [-3.2, -0.8, -2], [3.4, 0.5, -3.5]].map(([x, y, z]) => {
    const ave = modelo('pelicano', { ancho: 2, centrado: true });
    ave.position.set(x, y, z);
    animados.push(t => { ave.position.y = y + Math.sin(t * 2.2 + x) * 0.35; ave.rotation.z = Math.sin(t * 3 + z) * 0.16; });
    return ave;
  }));
  puente.add(pelicanos);
  animados.push(t => pelicanos.position.set(28 - ((t * 2.6) % 56), 8.6, -34));

  // gente que mira pasar la carrera y brinca
  for (const [g, x] of [[paseo, 4.65], [casco, 4.95]]) for (const i of reparto(6)) { // de noche el campus está vacío
    const lado = i % 2 ? 1 : -1;
    const quien = modelo(i % 3 ? 'persona' : 'velo', { alto: 1.75 });
    quien.rotation.y = -lado * 0.8;
    const base = grupo(quien);
    poner(g, base, lado * x, -14 - i * 20);
    animados.push(t => { quien.position.y = Math.max(0, Math.sin(t * 6 + i * 2)) * 0.22; });
  }

  grupos.forEach((g, k) => {
    if (g === puente || g === urbe) return; // en el lago van los pelícanos; de noche no hay bandadas
    const bandada = new THREE.Group();
    for (const i of reparto(6)) {
      const izquierda = new THREE.Mesh(ala, plumas), derecha = new THREE.Mesh(ala, plumas);
      izquierda.scale.x = -1;
      const ave = grupo(izquierda, derecha);
      ave.position.set(Math.abs(i - 2.5) * 1.5, (i % 3) * 0.55, (i - 2.5) * 1.4);
      bandada.add(ave);
      animados.push(t => { const a = Math.sin(t * 9 + i * 1.7) * 0.6; derecha.rotation.z = a; izquierda.rotation.z = -a; });
    }
    g.add(bandada);
    animados.push(t => bandada.position.set(((t * 2.2 + k * 17) % 70) - 35, 10.5 + Math.sin(t * 0.8) * 0.6, -42));
  });

  // banderas de Venezuela que ondean, en el Paseo y el Casco (de noche no se verían)
  const bandera = () => {
    const g = new THREE.Group();
    g.add(pieza('asta2', () => [B(0xd9dde3, 0.1, 5.6, 0.1, 0, 2.8)]));
    const franjas = reparto(5).map(i => {
      const tira = pieza('tiraBandera', () => [B(0xffcc00, 0.32, 0.33, 0.04, 0, 0.33), B(0x00247d, 0.32, 0.33, 0.04, 0, 0), B(0xcf142b, 0.32, 0.33, 0.04, 0, -0.33)]);
      tira.position.set(0.2 + i * 0.32, 5.05, 0);
      g.add(tira);
      return tira;
    });
    animados.push(t => franjas.forEach((f, i) => { f.position.z = Math.sin(t * 6 - i * 0.9) * 0.05 * (i + 1); f.position.y = 5.05 + Math.sin(t * 5 - i) * 0.02 * i; }));
    return g;
  };
  for (const g of [paseo, casco]) for (const i of reparto(3)) poner(g, bandera(), (i % 2 ? 1 : -1) * 4.7, -8 - i * 40);

  // URBE: pérgolas que cruzan la caminería
  const pergola = () => pieza('pergola', () => [
    ...LADOS.map(s => B(0x7d8570, 0.3, 7.8, 0.3, s * 4.75, 3.9)),
    ...reparto(5).map(k => B(0x9aa38c, 10, 0.22, 0.28, 0, 7.8, -k * 1.3)),
    ...LADOS.map(s => B(0x7d8570, 0.25, 0.3, 5.6, s * 4.75, 7.65, -2.6)),
  ]);
  for (const i of reparto(2)) poner(urbe, pergola(), 0, -76 - i * 14);

  // Paseo: guirnaldas de feria sobre la pista
  const colores = [0xffd21e, 0xe0392f, 0x2f9d62, 0x1fa7e0];
  const guirnalda = () => pieza('guirnalda', () => reparto(17).flatMap(i => {
    const x = -4.8 + i * 0.6, y = 7.6 - Math.sin(i / 16 * Math.PI) * 0.6;
    return [B(0x33363d, 0.62, 0.03, 0.03, x, y + 0.14), B(colores[i % 4], 0.28, 0.34, 0.04, x, y - 0.07, 0, [0, 0, 0.78])];
  }));
  for (const i of reparto(5)) poner(paseo, guirnalda(), 0, -4 - i * 24);

  // carros por la avenida del Paseo y lanchas en el lago, con marcha propia
  ['camioneta_azul', 'bus_claro', 'camioneta_verde'].forEach((nombre, i) => {
    const carro = modelo(nombre, { ancho: 1.8, alto: 1.9, largo: nombre === 'bus_claro' ? 4.5 : 3.4, giro: [0, Math.PI / 2, 0] });
    poner(paseo, carro, -12.4, -15 - i * 38, 0, 120, i === 1 ? 5 : 9);
  });
  const lancha = () => modelo('bote', { largo: 4, giro: [0, Math.PI / 2, 0] });
  poner(puente, lancha(), -12, -50, -4.6, 120, -6);
  poner(puente, lancha(), 16, -20, -4.6, 120, 4);
  poner(puente, lancha(), -19, -95, -4.6, 120, 3);

  return t => { for (const f of animados) f(t); };
}

// túnel que tapa el cambio de un escenario a otro
export function crearTunel() {
  const LARGO = 56;
  const tunel = pieza('tunel', () => [
    ...LADOS.flatMap(s => reparto(14).flatMap(i => [
      B(i % 2 ? 0x3d4250 : 0x474d5c, 0.6, 7.8, 4, s * 5, 3.9, -2 - i * 4),
      B(0xffd21e, 0.08, 0.16, 2.2, s * 4.66, 4.6, -2 - i * 4), B(0x2b2f3a, 0.12, 0.7, 4, s * 4.68, 0.35, -2 - i * 4),
    ])),
    ...reparto(14).flatMap(i => [B(i % 2 ? 0x333845 : 0x3b414f, 10.6, 0.5, 4, 0, 8, -2 - i * 4), B(0xfff2bd, 2.2, 0.08, 0.5, 0, 7.68, -2 - i * 4)]),
    // la boca
    ...LADOS.map(s => B(0xffb703, 1, 8.6, 0.7, s * 5.2, 4.3, 0.2)), B(0xffb703, 11.4, 1.1, 0.7, 0, 8.4, 0.2),
    ...reparto(9).map(i => B(0x1b1b1b, 0.45, 1.1, 0.72, -4.8 + i * 1.2, 8.4, 0.2, [0, 0, 0.5])),
  ]);
  tunel.frustumCulled = false;
  tunel.visible = false;
  return { malla: tunel, largo: LARGO };
}
