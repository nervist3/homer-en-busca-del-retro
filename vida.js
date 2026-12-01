// Lo que se mueve en los escenarios: aves, banderas, carros, lanchas, vallas con memes y el túnel
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { B, pieza, pintar } from './piezas.js';
import { modelo } from './modelos3d.js';

// altura del agua del lago: casi bajo el puente, para que se vea por encima de la baranda en un celular vertical
export const AGUA = -1.15;

const reparto = n => Array.from({ length: n }, (_, i) => i);
const quietud = matchMedia('(prefers-reduced-motion: reduce)');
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
  const valla = ([texto, fondo, color], lado, sube) => {
    const cartel = letrero(texto, 3.4, texto.length < 4 ? 2.2 : 1.1, { fondo, color, tam: texto.length < 4 ? 0.85 : 0.5 });
    cartel.position.y = 4.4 + sube;
    const g = grupo(cartel, pieza(`patasValla${sube}`, () => [
      B(0xf4f4f0, 3.6, 0.12, 0.1, 0, 3.75 + sube, -0.06), ...LADOS.map(s => B(0x4a505a, 0.14, 3.8 + sube, 0.14, s * 1.4, 1.9 + sube / 2, -0.08)),
    ]));
    g.rotation.y = -lado * 0.32; // un poco girada hacia quien corre
    return g;
  };
  grupos.forEach((g, i) => {
    const sube = g === paseo || g === casco ? 2.1 : 0; // en la calle de casas, por encima de los techos
    poner(g, valla(VALLAS[i * 2], -1, sube), -6.4, -18);
    poner(g, valla(VALLAS[i * 2 + 1], 1, sube), 6.4, -76);
  });

  // pelícanos sobre el lago: baten las alas desde el hombro con punta retrasada, alternan planeo y siguen una ruta curva inclinándose al girar
  const pelicanoAlas = (raiz, uniforme) => {
    raiz.traverse(malla => {
      if (!malla.isMesh) return;
      malla.material = malla.material.clone();
      malla.material.onBeforeCompile = s => {
        s.uniforms.uPelicano = uniforme;
        s.vertexShader = `uniform vec3 uPelicano;\n${s.vertexShader}`
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            float ax = abs(transformed.x);
            if (ax > 0.16) {
              float s = sign(transformed.x);
              float tramo = clamp((ax - 0.16) / 0.84, 0.0, 1.0);
              float ang = sin(uPelicano.x - tramo * 1.45) * 0.48 * uPelicano.y + 0.08 * (1.0 - uPelicano.y);
              float dx = ax - 0.16, dy = transformed.y - 0.04;
              float c = cos(ang), sn = sin(ang);
              transformed.x = s * (0.16 + dx * c - dy * sn);
              transformed.y = 0.04 + dx * sn + dy * c;
            }`);
      };
      malla.material.customProgramCacheKey = () => 'pelicanoAleteoV1';
    });
  };
  const pelicanos = new THREE.Group();
  [
    { ox: 0, oy: 0, oz: 0, ritmo: 5.8, fase: 0.2, extra: false },
    { ox: -3.2, oy: -0.7, oz: -2.2, ritmo: 6.4, fase: 2.1, extra: false },
    { ox: 3.4, oy: 0.5, oz: -3.5, ritmo: 5.3, fase: 4.0, extra: true },
  ].forEach(({ ox, oy, oz, ritmo, fase, extra }, i) => {
    const ave = modelo('pelicano', { ancho: 2, centrado: true });
    const u = { value: new THREE.Vector3(0, 1, 0) };
    pelicanoAlas(ave, u);
    if (extra) ave.userData.enAhorro = false; // en modo ahorro vuelan 2 pelícanos
    ave.position.set(ox, oy, oz);
    pelicanos.add(ave);
    animados.push(t => {
      if (quietud.matches) { u.value.set(fase, 0, 0); return; }
      const ciclo = Math.sin(t * 0.55 + fase);
      const bate = THREE.MathUtils.smoothstep(ciclo, -0.35, 0.35);
      u.value.set(t * ritmo + fase, bate, 0);
      ave.position.y = oy + Math.sin(t * 1.5 + i * 1.9) * 0.32;
      ave.rotation.z = Math.sin(t * 1.1 + i * 2.3) * 0.12;
    });
  });
  puente.add(pelicanos);
  animados.push(t => {
    pelicanos.visible = !quietud.matches;
    if (quietud.matches) return;
    const a = (t * 0.14) % (Math.PI * 2);
    const x = Math.cos(a) * 24, z = -36 + Math.sin(a * 2) * 10, y = 8.8 + Math.sin(a * 3) * 0.7;
    const dx = -Math.sin(a) * 24 * 0.14, dz = Math.cos(a * 2) * 20 * 0.14;
    pelicanos.position.set(x, y, z);
    pelicanos.rotation.set(0, Math.atan2(dx, dz), -Math.cos(a * 2) * 0.16, 'YXZ');
  });

  // espuma suave en el agua alrededor de las lanchas (a ras de agua; en Ahorro se oculta)
  const aroEspuma = () => {
    const m = pieza('aroEspuma', () => [
      B(0xd8f8fc, 2.0, 0.03, 0.16, 0, 0.025, 1.35), B(0xd8f8fc, 2.0, 0.03, 0.16, 0, 0.025, -1.35),
      B(0x9be8f0, 0.16, 0.03, 2.8, 1.05, 0.025, 0), B(0x9be8f0, 0.16, 0.03, 2.8, -1.05, 0.025, 0),
    ]);
    m.userData.enAhorro = false;
    return m;
  };
  // dos lanchas de pescar fondeadas en el lago, hundidas hasta su línea de flotación (con «reducir movimiento», quietas)
  [[-8, -30, 0.5], [9.5, -85, -0.35]].forEach(([x, z, giro], i) => {
    const lancha = modelo('lancha');
    lancha.rotation.y = giro;
    lancha.position.y = -0.28; // casco bajo la superficie
    const espuma = aroEspuma();
    espuma.rotation.y = giro;
    poner(puente, grupo(lancha, espuma), x, z, AGUA);
    animados.push(t => {
      const k = quietud.matches ? 0 : 1;
      lancha.position.y = -0.28 + k * Math.sin(t * 1.4 + i * 2) * 0.045;
      lancha.rotation.x = k * Math.sin(t * 0.9 + i) * 0.02;
      lancha.rotation.z = k * Math.sin(t * 1.1 + i * 3) * 0.045; // balanceo suave sin que asome el fondo
      const s = 1 + k * Math.sin(t * 1.6 + i * 2) * 0.05;
      espuma.scale.set(s, 1, s);
    });
  });

  // gente que mira pasar la carrera y brinca (en huecos libres, sin montarse en árboles, faroles, puestos ni jardineras)
  const genteZ = { 0: [-19, -31, -55, -67, -91, -103], 1: [-19, -31, -47, -67, -83, -109] };
  [paseo, casco].forEach((g, idx) => {
    const x = idx === 0 ? 4.65 : 4.95;
    for (const i of reparto(6)) { // de noche el campus está vacío
      const lado = i % 2 ? 1 : -1;
      const quien = modelo(i % 3 ? 'persona' : 'velo', { alto: 1.75 });
      quien.rotation.y = -lado * 0.8;
      quien.userData.enAhorro = false; // 2.500 a 4.000 triángulos cada uno: en Ahorro no salen
      const base = grupo(quien);
      poner(g, base, lado * x, genteZ[idx][i]);
      animados.push(t => { quien.position.y = Math.max(0, Math.sin(t * 6 + i * 2)) * 0.22; });
    }
  });

  // bandadas 3D que cruzan el cielo en Paseo y Casco: cuerpo, cabeza, pico, cola y alas articuladas (1 llamada de dibujo por bandada)
  const trozoAve = (w, h, d, color, x = 0, y = 0, z = 0, segX = 1, giro) =>
    pintar(new THREE.BoxGeometry(w, h, d, segX, 1, 1), color, x, y, z, giro);
  const aveBandadaGeo = mergeGeometries([
    trozoAve(0.11, 0.1, 0.42, 0x263242, 0, 0, 0),
    trozoAve(0.08, 0.08, 0.15, 0x314054, 0, 0.03, 0.24),
    trozoAve(0.045, 0.035, 0.11, 0xe8b84b, 0, 0.02, 0.35),
    trozoAve(0.16, 0.022, 0.18, 0x1c2532, 0, 0.01, -0.26, 1, [0.1, 0, 0]),
    ...[-1, 1].flatMap(s => [
      trozoAve(0.32, 0.022, 0.18, 0x324256, s * 0.21, 0.02, 0.02, 3),
      trozoAve(0.34, 0.018, 0.12, 0x222c3a, s * 0.52, 0.02, -0.02, 3),
    ]),
  ]);
  const bandadaTiempo = { value: 0 };
  const matBandada = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  matBandada.onBeforeCompile = s => {
    s.uniforms.uAveTiempo = bandadaTiempo;
    s.vertexShader = `uniform float uAveTiempo;\nattribute vec3 aAve;\n${s.vertexShader}`
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float ax = abs(transformed.x);
        if (ax > 0.06) {
          float s = sign(transformed.x);
          float tramo = clamp((ax - 0.06) / 0.63, 0.0, 1.0);
          float bate = smoothstep(-0.35, 0.25, sin(uAveTiempo * 0.45 + aAve.x * 1.7));
          float ang = sin(uAveTiempo * aAve.y + aAve.x - tramo * 1.5) * 0.56 * bate + 0.11 * (1.0 - bate);
          float dx = ax - 0.06, dy = transformed.y - 0.02;
          float c = cos(ang), sn = sin(ang);
          transformed.x = s * (0.06 + dx * c - dy * sn);
          transformed.y = 0.02 + dx * sn + dy * c;
        }`);
  };
  matBandada.customProgramCacheKey = () => 'bandadaVueloV1';
  const mAve = new THREE.Matrix4(), qAve = new THREE.Quaternion(), pAve = new THREE.Vector3(), eAve = new THREE.Vector3(), euAve = new THREE.Euler(0, 0, 0, 'YXZ');
  grupos.forEach((g, k) => {
    if (g === puente || g === urbe) return; // en el lago van los pelícanos; de noche no hay bandadas
    const armarMalla = (n, enAhorro, offset) => {
      const geo = aveBandadaGeo.clone();
      const attr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        attr[i * 3] = (i + offset) * 1.7 + k * 2.3;
        attr[i * 3 + 1] = 8.2 + ((i + offset) % 3) * 1.6;
        attr[i * 3 + 2] = 0.9 + ((i + offset) % 3) * 0.1;
      }
      geo.setAttribute('aAve', new THREE.InstancedBufferAttribute(attr, 3));
      const m = new THREE.InstancedMesh(geo, matBandada, n);
      m.frustumCulled = false;
      if (!enAhorro) m.userData.enAhorro = false;
      return m;
    };
    const base = armarMalla(3, true, 0), extra = armarMalla(3, false, 3);
    const bandada = grupo(base, extra);
    g.add(bandada);
    animados.push(t => {
      bandada.visible = !quietud.matches;
      if (quietud.matches) return;
      bandadaTiempo.value = t;
      const a = (t * 0.16 + k * 2.1) % (Math.PI * 2);
      const bx = Math.sin(a) * 24, bz = -42 + Math.sin(a * 2) * 12, by = 10.6 + Math.cos(a * 2) * 0.7;
      const vx = Math.cos(a) * 24 * 0.16, vz = Math.cos(a * 2) * 24 * 0.16;
      const rumbo = Math.atan2(vx, vz), ladeo = -Math.cos(a * 2) * 0.2;
      const actualizar = (malla, offset) => {
        if (!malla.visible) return;
        for (let i = 0; i < malla.count; i++) {
          const idx = i + offset, lado = idx % 2 ? 1 : -1, fila = Math.floor(idx / 2);
          const lx = lado * (1.2 + fila * 1.35) + Math.sin(t * 1.3 + idx) * 0.35;
          const ly = fila * 0.45 + Math.sin(t * 2.1 + idx * 1.4) * 0.25;
          const lz = -fila * 1.5 - (idx % 2) * 0.5;
          euAve.set(Math.cos(t * 2.1 + idx * 1.4) * 0.08, rumbo, ladeo + Math.sin(t * 1.5 + idx) * 0.07);
          qAve.setFromEuler(euAve);
          pAve.set(bx + lx, by + ly, bz + lz);
          eAve.setScalar(0.9 + (idx % 3) * 0.12);
          malla.setMatrixAt(i, mAve.compose(pAve, qAve, eAve));
        }
        malla.instanceMatrix.needsUpdate = true;
      };
      actualizar(base, 0);
      actualizar(extra, 3);
    });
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
  [paseo, casco].forEach((g, idx) => {
    const zs = idx === 0 ? [-7, -49, -85] : [-6, -46, -86];
    for (const i of reparto(3)) poner(g, bandera(), (i % 2 ? 1 : -1) * 4.7, zs[i]);
  });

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
  for (const z of [-4, -28, -56, -80]) poner(paseo, guirnalda(), 0, z); // sin tapar el arco de -102 ni el monumento de -42

  // carros por la avenida del Paseo y lanchas en el lago, con marcha propia
  ['camioneta_azul', 'bus_claro', 'camioneta_verde'].forEach((nombre, i) => {
    const carro = modelo(nombre, { ancho: 1.8, alto: 1.9, largo: nombre === 'bus_claro' ? 4.5 : 3.4, giro: [0, Math.PI / 2, 0] });
    poner(paseo, carro, -12.4, -15 - i * 38, 0, 120, i === 1 ? 5 : 9);
  });
  // estela en V detrás de cada bote en marcha, a la altura del agua (en Ahorro se oculta)
  const estelaBote = () => {
    const m = pieza('estelaBote', () => [
      B(0xdcf8fc, 0.18, 0.03, 3.4, -0.85, 0.03, -3.2, [0, -0.24, 0]),
      B(0xdcf8fc, 0.18, 0.03, 3.4, 0.85, 0.03, -3.2, [0, 0.24, 0]),
      B(0x9be8f0, 0.16, 0.03, 2.0, 0, 0.025, -2.5),
    ]);
    m.userData.enAhorro = false;
    return m;
  };
  [[-9.5, -62, -6], [11, -40, 4], [-13, -100, 3]].forEach(([x, z, marcha], i) => {
    const bote = modelo('bote', { largo: 4, giro: [0, Math.PI / 2, 0] });
    bote.position.y = -0.42; // hundido hasta su línea de flotación
    const estela = estelaBote();
    if (marcha < 0) estela.scale.z = -1; // la estela queda atrás según el sentido de marcha
    poner(puente, grupo(bote, estela), x, z, AGUA, 120, marcha);
    animados.push(t => {
      const k = quietud.matches ? 0 : 1;
      bote.position.y = -0.42 + k * Math.sin(t * 2.1 + i * 1.7) * 0.035;
      bote.rotation.z = k * Math.sin(t * 1.5 + i) * 0.03;
      estela.scale.x = 1 + k * Math.sin(t * 3 + i) * 0.07;
    });
  });

  return t => { for (const f of animados) f(t); };
}

// túnel que tapa el cambio de un escenario a otro
export function crearTunel() {
  const LARGO = 56;
  const tunel = pieza('tunel', () => [
    ...LADOS.flatMap(s => reparto(14).flatMap(i => [
      B(i % 2 ? 0x3d4250 : 0x474d5c, 0.6, 7.8, 4, s * 5, 3.9, -2 - i * 4),
      B(0x2b2f3a, 0.12, 0.7, 4, s * 4.68, 0.35, -2 - i * 4),
    ])),
    ...reparto(14).map(i => B(i % 2 ? 0x333845 : 0x3b414f, 10.6, 0.5, 4, 0, 8, -2 - i * 4)),
  ]);
  // lo que alumbra va aparte, con su color entero: lámparas del techo, la franja amarilla y una celeste abajo
  const luces = pieza('luces del tunel', () => reparto(14).flatMap(i => [
    B(0xfff6cf, 2.6, 0.08, 0.7, 0, 7.68, -2 - i * 4),
    ...LADOS.flatMap(s => [B(0xffd21e, 0.08, 0.18, 2.6, s * 4.66, 4.6, -2 - i * 4), B(0x3fe0ff, 0.06, 0.1, 3.2, s * 4.6, 0.8, -2 - i * 4)]),
  ]), new THREE.MeshBasicMaterial({ vertexColors: true }));
  luces.frustumCulled = false;
  tunel.add(luces);
  const boca = modelo('boca_tunel'); // la portada de piedra con sus flechas (el interior es el de arriba)
  boca.position.z = -boca.geometry.boundingBox.max.z + 0.55;
  tunel.add(boca);
  tunel.frustumCulled = false;
  tunel.visible = false;
  return { malla: tunel, largo: LARGO };
}
