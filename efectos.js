// Nubes y chispas, destellos de chapa, estallidos de poder, aura de Verity, estelas y líneas de viento
import * as THREE from 'three';
import { viento } from './logica.js';

// burbuja casi transparente de frente y encendida en los bordes (Fresnel).
// project_vertex lleva el parche de graficos.js: así se curva con el mundo
function burbuja(color) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { color: { value: new THREE.Color(color) } },
    vertexShader: /* glsl */`
varying vec3 vCara, vVista;
void main() {
  #include <begin_vertex>
  #include <project_vertex>
  vCara = normalMatrix * normal;
  vVista = -mvPosition.xyz;
}`,
    fragmentShader: /* glsl */`
uniform vec3 color;
varying vec3 vCara, vVista;
void main() {
  float borde = pow(1.0 - abs(dot(normalize(vCara), normalize(vVista))), 2.2);
  gl_FragColor = vec4(mix(color, vec3(1.0), borde * 0.35), 0.08 + 0.82 * borde);
  #include <colorspace_fragment>
}`,
  });
}

export function crearEfectos(escena) {
  const bola = new THREE.IcosahedronGeometry(1, 0);
  const particulas = Array.from({ length: 80 }, () => {
    const m = new THREE.Mesh(bola, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
    m.visible = false;
    escena.add(m);
    return { m, v: new THREE.Vector3(), vida: 0, total: 1, tam: 1, crece: 0 };
  });
  let turno = 0;
  function soltar(color, x, y, z, { n = 1, fuerza = 1, tam = 0.12, vida = 0.5, crece = 0, haciaAtras = 0, sube = 0 } = {}) {
    for (let i = 0; i < n; i++) {
      const p = particulas[turno = (turno + 1) % particulas.length];
      p.m.material.color.set(color);
      p.m.position.set(x, y, z);
      p.v.set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).multiplyScalar(fuerza * 3);
      p.v.z += haciaAtras;
      p.v.y += sube;
      Object.assign(p, { vida, total: vida, tam, crece });
      p.m.visible = true;
    }
  }

  // destello de cada chapa: reserva fija, porque se recogen muchas seguidas
  const punta = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 ? 0.24 : 1, a = i * Math.PI / 4;
    punta[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
  }
  const forma = new THREE.ShapeGeometry(punta);
  const estrellas = Array.from({ length: 6 }, () => {
    // sin prueba de profundidad: la chapa se recoge dentro del cuerpo de Homer y quedaría tapada
    const m = new THREE.Mesh(forma, new THREE.MeshBasicMaterial({ color: 0xfff27a, transparent: true, depthTest: false, depthWrite: false }));
    m.visible = false;
    m.renderOrder = 1;
    escena.add(m);
    return { m, vida: 0 };
  });
  const DURA_ESTRELLA = 0.22;
  let otra = 0;
  function estrella(x, y, z) {
    const e = estrellas[otra = (otra + 1) % estrellas.length];
    e.vida = DURA_ESTRELLA;
    e.m.position.set(x, y, z);
    e.m.rotation.z = Math.random() * Math.PI / 2;
    e.m.scale.setScalar(0.25);
    e.m.material.opacity = 0.9;
    e.m.visible = true;
  }

  const aura = new THREE.Mesh(new THREE.SphereGeometry(1.15, 24, 16), burbuja(0xffd500));
  aura.visible = false;
  escena.add(aura);

  // estallido al agarrar un poder: partículas en una sola pieza y un aro que se abre, centrados en Homer
  const PARTICULAS = 42, DURA_ESTALLIDO = 0.5, DURA_ONDA = 0.35;
  const sobreTodo = { transparent: true, depthTest: false, depthWrite: false };
  const chispas = new THREE.InstancedMesh(bola, new THREE.MeshBasicMaterial(sobreTodo), PARTICULAS);
  const saturados = [0x00eaff, 0xff1fd1, 0xfff200, 0xff7a00].map(c => new THREE.Color(c));
  for (let i = 0; i < PARTICULAS; i++) chispas.setColorAt(i, saturados[i % saturados.length]);
  const onda = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40), new THREE.MeshBasicMaterial({ ...sobreTodo, side: THREE.DoubleSide }));
  for (const m of [chispas, onda]) { m.visible = false; m.renderOrder = 2; m.frustumCulled = false; escena.add(m); }
  const rumbos = new Float32Array(PARTICULAS * 3);
  const pieza = new THREE.Matrix4();
  let edad = 0;
  function moverEstallido(homer) {
    const k = Math.min(1, edad / DURA_ESTALLIDO), lejos = 1 - (1 - k) ** 2, tam = 0.17 * (1 - k);
    for (let i = 0; i < chispas.count; i++) {
      pieza.makeScale(tam, tam, tam).setPosition(rumbos[i * 3] * lejos, rumbos[i * 3 + 1] * lejos, rumbos[i * 3 + 2] * lejos);
      chispas.setMatrixAt(i, pieza);
    }
    chispas.instanceMatrix.needsUpdate = true;
    const abre = Math.min(1, edad / DURA_ONDA);
    onda.scale.setScalar(0.4 + 3 * abre);
    onda.material.opacity = 0.9 * (1 - abre);
    chispas.position.set(homer.position.x, homer.position.y + 0.95, homer.position.z);
    onda.position.copy(chispas.position);
    chispas.visible = k < 1;
    onda.visible = abre < 1;
  }
  function estallido(homer, cuantas) {
    chispas.count = Math.min(PARTICULAS, cuantas);
    for (let i = 0; i < chispas.count; i++) {
      const a = (i + Math.random()) / chispas.count * Math.PI * 2, r = 1.3 + Math.random() * 1.7;
      rumbos[i * 3] = Math.cos(a) * r;
      rumbos[i * 3 + 1] = Math.sin(a) * r;
      rumbos[i * 3 + 2] = (Math.random() - 0.5) * 1.5;
    }
    edad = 0;
    moverEstallido(homer); // ya colocado: la micro pausa dibuja este cuadro
  }

  // líneas de viento por los costados, en una sola pieza
  const RAYAS = 18;
  const rayaLuz = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
  const lineas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.04, 0.04, 2.4), rayaLuz, RAYAS);
  const sitios = Array.from({ length: RAYAS }, (_, i) => new THREE.Vector3((i % 2 ? 1 : -1) * (3.1 + Math.random() * 2.2), 0.4 + Math.random() * 3.6, -Math.random() * 30));
  function moverLineas(avance) {
    for (let i = 0; i < RAYAS; i++) {
      const s = sitios[i];
      s.z += avance;
      if (s.z > 3) s.z -= 32;
      lineas.setMatrixAt(i, pieza.makeTranslation(s.x, s.y, s.z));
    }
    lineas.instanceMatrix.needsUpdate = true;
  }
  moverLineas(0);
  lineas.frustumCulled = false;
  lineas.visible = false;
  escena.add(lineas);

  // cintas que quedan detrás de Homer: una blanca de viento, o dos de colores con un poder
  const TRAMOS_ESTELA = 16;
  const pintura = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const cintas = [0, 1].map(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAMOS_ESTELA * 6), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TRAMOS_ESTELA * 8), 4));
    g.setIndex(Array.from({ length: TRAMOS_ESTELA - 1 }, (_, i) => [0, 1, 2, 1, 3, 2].map(k => i * 2 + k)).flat());
    const m = new THREE.Mesh(g, pintura);
    m.frustumCulled = false;
    m.visible = false;
    escena.add(m);
    // puntos fijos que se reciclan: nada nuevo en cada cuadro
    return { m, puntos: Array.from({ length: TRAMOS_ESTELA }, () => new THREE.Vector3()), n: 0 };
  });
  const punta0 = new THREE.Color(), punta1 = new THREE.Color(), tinta = new THREE.Color();
  const BLANCO = 0xffffff, CIAN = 0x22e6ff, MAGENTA = 0xff2bd6;
  // el color va en degradado de punta0 (junto a Homer) a punta1 (la cola)
  function trazar(c, x, y, avance, ancho, alfa) {
    for (const p of c.puntos) p.z += avance;
    c.puntos.unshift(c.puntos.pop().set(x, y, 0.15));
    c.n = Math.min(TRAMOS_ESTELA, c.n + 1);
    c.m.visible = c.n > 1;
    const pos = c.m.geometry.attributes.position, col = c.m.geometry.attributes.color;
    for (let i = 0; i < TRAMOS_ESTELA; i++) {
      const p = c.puntos[Math.min(i, c.n - 1)];
      const resto = 1 - i / (TRAMOS_ESTELA - 1);
      tinta.lerpColors(punta1, punta0, resto);
      pos.setXYZ(i * 2, p.x - ancho * resto, p.y, p.z);
      pos.setXYZ(i * 2 + 1, p.x + ancho * resto, p.y, p.z);
      col.setXYZW(i * 2, tinta.r, tinta.g, tinta.b, resto * alfa);
      col.setXYZW(i * 2 + 1, tinta.r, tinta.g, tinta.b, resto * alfa);
    }
    pos.needsUpdate = col.needsUpdate = true;
  }
  function apagar(c) { c.n = 0; c.m.visible = false; }
  // color null: viento blanco. doble: se permite la segunda cinta. avance: lo que se movió el mundo en este cuadro
  function estela(color, doble, x, y, avance) {
    const viva = color !== null, dos = viva && doble;
    punta0.set(viva ? color : BLANCO);
    punta1.set(viva ? MAGENTA : BLANCO);
    trazar(cintas[0], dos ? x - 0.3 : x, y, avance, dos ? 0.22 : viva ? 0.42 : 0.28, viva ? 0.75 : 0.22);
    if (!dos) return apagar(cintas[1]);
    punta0.set(CIAN);
    punta1.set(color);
    trazar(cintas[1], x + 0.3, y, avance, 0.22, 0.75);
  }
  const sinEstela = () => cintas.forEach(apagar);

  let reloj = 0, cayendo = 0;
  const COLA_CAIDA = 0.25; // una bajada de golpe dura un suspiro: las líneas se quedan un momento
  return {
    estela,
    sinEstela,
    estallido,
    // al cargar se muestran un momento para que suban a la GPU antes de la carrera
    ensayo(si) { for (const m of [chispas, onda, lineas, ...cintas.map(c => c.m)]) m.visible = si; },
    soltar,
    estrella,
    caida() { cayendo = COLA_CAIDA; },
    limpiar() { cayendo = 0; for (const e of estrellas) { e.vida = 0; e.m.visible = false; } sinEstela(); chispas.visible = onda.visible = false; for (const p of particulas) { p.vida = 0; p.m.visible = false; } aura.visible = lineas.visible = false; },
    // poder: segundos que quedan de cada uno. sinLineas: modo ahorro o «reducir movimiento»
    actualizar(dt, homer, poder = {}, velocidad = 0, sinLineas = false) {
      reloj += dt;
      if (chispas.visible || onda.visible) { edad += dt; moverEstallido(homer); }
      for (const p of particulas) {
        if (p.vida <= 0) continue;
        p.vida -= dt;
        p.m.position.addScaledVector(p.v, dt);
        const resto = Math.max(0, p.vida / p.total);
        p.m.scale.setScalar(p.tam * (1 + p.crece * (1 - resto)));
        p.m.material.opacity = resto;
        p.m.visible = p.vida > 0;
      }
      for (const e of estrellas) {
        if (e.vida <= 0) continue;
        e.vida -= dt;
        const resto = Math.max(0, e.vida / DURA_ESTRELLA);
        e.m.scale.setScalar(0.25 + 0.45 * (1 - resto));
        e.m.material.opacity = 0.9 * resto;
        e.m.visible = e.vida > 0;
      }
      // parpadea en los últimos 3 segundos para avisar que se acaba
      aura.visible = poder.verity > 0 && (poder.verity > 3 || Math.sin(reloj * 18) > 0);
      aura.position.set(homer.position.x, homer.position.y + 0.95, homer.position.z);
      aura.scale.setScalar(1 + Math.sin(reloj * 8) * 0.06);
      cayendo = Math.max(0, cayendo - dt);
      const monster = poder.monster > 0;
      rayaLuz.color.set(monster ? 0xb6ff8a : 0xffffff);
      rayaLuz.opacity = monster ? 0.75 : Math.max(0.4 * viento(velocidad), 0.6 * cayendo / COLA_CAIDA);
      lineas.visible = !sinLineas && rayaLuz.opacity > 0.02;
      if (lineas.visible) moverLineas(dt * (25 + 1.5 * velocidad));
    },
  };
}
