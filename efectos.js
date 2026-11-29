// Nubes y chispas, aura de Verity y líneas de velocidad de la Monster
import * as THREE from 'three';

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

  const aura = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05, 1),
    new THREE.MeshBasicMaterial({ color: 0xffd500, wireframe: true, transparent: true, opacity: 0.35 }));
  aura.visible = false;
  escena.add(aura);

  const lineas = new THREE.Group();
  const trazo = new THREE.BoxGeometry(0.04, 0.04, 2.4);
  const verde = new THREE.MeshBasicMaterial({ color: 0xb6ff8a, transparent: true, opacity: 0.75 });
  for (let i = 0; i < 18; i++) {
    const l = new THREE.Mesh(trazo, verde);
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

  let reloj = 0;
  return {
    estela,
    soltar,
    limpiar() { rastro.length = 0; luz.visible = false; for (const p of particulas) { p.vida = 0; p.m.visible = false; } aura.visible = lineas.visible = false; },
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
      // parpadea en los últimos 3 segundos para avisar que se acaba
      aura.visible = poder.verity > 0 && (poder.verity > 3 || Math.sin(reloj * 18) > 0);
      aura.position.set(homer.position.x, homer.position.y + 0.95, homer.position.z);
      aura.rotation.y += dt * 2;
      aura.scale.setScalar(1 + Math.sin(reloj * 8) * 0.06);
      lineas.visible = poder.monster > 0;
      if (lineas.visible) for (const l of lineas.children) { l.position.z += dt * 55; if (l.position.z > 3) l.position.z -= 32; }
    },
  };
}
