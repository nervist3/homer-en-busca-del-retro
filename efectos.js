// Nubes y chispas, destellos de chapa, aura de Verity y líneas de velocidad (Monster y caídas)
import * as THREE from 'three';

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
  function soltar(color, x, y, z, { n = 1, fuerza = 1, tam = 0.12, vida = 0.5, crece = 0, haciaAtras = 0 } = {}) {
    for (let i = 0; i < n; i++) {
      const p = particulas[turno = (turno + 1) % particulas.length];
      p.m.material.color.set(color);
      p.m.position.set(x, y, z);
      p.v.set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).multiplyScalar(fuerza * 3);
      p.v.z += haciaAtras;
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

  const lineas = new THREE.Group();
  const trazo = new THREE.BoxGeometry(0.04, 0.04, 2.4);
  const rayaLuz = new THREE.MeshBasicMaterial({ transparent: true });
  for (let i = 0; i < 18; i++) {
    const l = new THREE.Mesh(trazo, rayaLuz);
    l.position.set((i % 2 ? 1 : -1) * (2 + Math.random() * 2.5), 0.4 + Math.random() * 3.6, -Math.random() * 30);
    lineas.add(l);
  }
  lineas.visible = false;
  escena.add(lineas);

  // cinta de luz que queda detrás de Homer
  const TRAMOS_ESTELA = 16;
  const cinta = new THREE.BufferGeometry();
  cinta.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAMOS_ESTELA * 6), 3));
  cinta.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TRAMOS_ESTELA * 8), 4));
  cinta.setIndex(Array.from({ length: TRAMOS_ESTELA - 1 }, (_, i) => [0, 1, 2, 1, 3, 2].map(k => i * 2 + k)).flat());
  const luz = new THREE.Mesh(cinta, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  luz.frustumCulled = false;
  luz.visible = false;
  escena.add(luz);
  const rastro = [];
  const tinta = new THREE.Color();
  // color null: se va apagando. avance: lo que se movió el mundo en este cuadro
  function estela(color, x, y, avance) {
    for (const p of rastro) p.z += avance;
    if (color !== null) rastro.unshift({ x, y, z: 0.15 });
    else rastro.pop();
    rastro.length = Math.min(rastro.length, TRAMOS_ESTELA);
    luz.visible = rastro.length > 1;
    if (!luz.visible) return;
    if (color !== null) tinta.set(color);
    const pos = cinta.attributes.position, col = cinta.attributes.color;
    for (let i = 0; i < TRAMOS_ESTELA; i++) {
      const p = rastro[Math.min(i, rastro.length - 1)];
      const resto = 1 - i / (TRAMOS_ESTELA - 1);
      for (const [k, lado] of [[0, -1], [1, 1]]) {
        pos.setXYZ(i * 2 + k, p.x + lado * 0.42 * resto, p.y, p.z);
        col.setXYZW(i * 2 + k, tinta.r, tinta.g, tinta.b, resto * 0.7);
      }
    }
    pos.needsUpdate = col.needsUpdate = true;
  }

  let reloj = 0, cayendo = 0;
  const COLA_CAIDA = 0.25; // una bajada de golpe dura un suspiro: las líneas se quedan un momento
  return {
    estela,
    soltar,
    estrella,
    caida() { cayendo = COLA_CAIDA; },
    limpiar() { cayendo = 0; for (const e of estrellas) { e.vida = 0; e.m.visible = false; } rastro.length = 0; luz.visible = false; for (const p of particulas) { p.vida = 0; p.m.visible = false; } aura.visible = lineas.visible = false; },
    // poder: segundos que quedan de cada uno
    actualizar(dt, homer, poder = {}) {
      reloj += dt;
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
      lineas.visible = monster || cayendo > 0;
      rayaLuz.color.set(monster ? 0xb6ff8a : 0xffffff);
      rayaLuz.opacity = monster ? 0.75 : 0.6 * cayendo / COLA_CAIDA;
      if (lineas.visible) for (const l of lineas.children) { l.position.z += dt * 55; if (l.position.z > 3) l.position.z -= 32; }
    },
  };
}
