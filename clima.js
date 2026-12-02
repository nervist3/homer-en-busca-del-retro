// Noche con el relámpago del Catatumbo y lluvia. Cuándo toca cada cosa lo decide climaEn (logica.js)
import * as THREE from 'three';
import { sonidos } from './sonido.js';
import { anochecer, charco } from './piezas.js';
import { luzNoche, luzFarol } from './graficos.js';

const GOTAS = 320;
const quieto = matchMedia('(prefers-reduced-motion: reduce)'); // sin destellos si se pide menos movimiento

export function crearClima(escena, cielo, sol) {
  const luces = [cielo.intensity, sol.intensity], color = cielo.color.clone(), azul = new THREE.Color(0x8fa6ff);
  const naranja = new THREE.Color(0xff9a4d), solBase = sol.color.clone(); // ocaso: logica.js (climaEn.ocaso)
  const morado = new THREE.Color(0xc04dff); // el Modo Infinito tiñe luz y niebla (clima.neon, de 0 a 1)
  const puntos = new Float32Array(GOTAS * 6);
  const gota = (i, y) => {
    const x = Math.random() * 20 - 10, z = Math.random() * 36 - 30;
    puntos.set([x, y, z, x + 0.03, y + 0.55, z - 0.12], i * 6);
  };
  for (let i = 0; i < GOTAS; i++) gota(i, Math.random() * 10);
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.BufferAttribute(puntos, 3));
  const lluvia = new THREE.LineSegments(geometria, new THREE.LineBasicMaterial({ color: 0xd8ecff, transparent: true, depthWrite: false }));
  lluvia.frustumCulled = false;
  escena.add(lluvia);
  let rayo = 0, proximo = 3;

  return (clima, dt) => {
    anochecer(clima.noche);
    luzNoche.value = clima.noche;
    if (clima.rayos > 0.6 && !quieto.matches && (proximo -= dt) <= 0) {
      rayo = 0.35;
      proximo = 4 + Math.random() * 5;
      sonidos.trueno();
    }
    rayo = Math.max(0, rayo - dt);
    // un destello y un segundo golpe de luz, sin parpadeo rápido
    const luz = clima.noche > 0 ? Math.sin(rayo / 0.35 * Math.PI) : 0;
    const oscuro = Math.min(0.72, clima.noche * 0.72 + clima.lluvia * 0.25) * (1 - luz * 0.7);
    cielo.intensity = luces[0] * (1 - oscuro * 0.65);
    sol.intensity = luces[1] * (1 - oscuro);
    cielo.color.copy(color).lerp(azul, clima.noche);
    const ocaso = (clima.ocaso ?? 0) * (1 - (escena.userData.cieloDeNoche ?? 0)) * (1 - clima.noche); // luz naranja antes de oscurecer
    if (ocaso > 0) { cielo.color.lerp(naranja, ocaso * 0.6); sol.color.copy(solBase).lerp(naranja, ocaso * 0.9); } else sol.color.copy(solBase);
    if (clima.neon) cielo.color.lerp(morado, clima.neon * 0.3);
    // el cielo oscurece más que las cosas; el de URBE de noche ya viene oscuro (escenarios.js) y no se apaga otra vez
    const cieloFijo = escena.userData.cieloDeNoche ?? 0; // de 0 a 1: entre dos lugares va por la mitad
    luzFarol.value = Math.min(1, Math.max(cieloFijo, clima.noche + clima.lluvia * 0.52));
    escena.backgroundIntensity = THREE.MathUtils.lerp((1 - oscuro) ** 2, 1, cieloFijo) + luz * 0.5;
    // la niebla parte siempre del color del lugar
    if (escena.fog) {
      escena.fog.base ??= escena.fog.color.clone();
      escena.fog.color.copy(escena.fog.base).multiplyScalar(THREE.MathUtils.lerp(1 - oscuro, 1, cieloFijo));
      if (ocaso > 0) escena.fog.color.lerp(naranja, ocaso * 0.55);
      if (clima.neon) escena.fog.color.lerp(morado, clima.neon * 0.2);
    }
    if (charco.estado) {
      if (!quieto.matches) charco.estado.x += dt;
      charco.estado.y = clima.lluvia;
      charco.estado.z = clima.noche;
      charco.estado.w = luz;
    }
    lluvia.visible = clima.lluvia > 0;
    if (!lluvia.visible) return;
    lluvia.material.opacity = (quieto.matches ? 0.28 : 0.55) * clima.lluvia;
    if (quieto.matches) return;// con «reducir movimiento» no caen ráfagas de gotas
    for (let i = 0; i < GOTAS; i++) {
      const k = i * 6, cae = 20 * dt;
      puntos[k + 1] -= cae; puntos[k + 4] -= cae;
      if (puntos[k + 1] < 0) gota(i, 9 + Math.random());
    }
    geometria.attributes.position.needsUpdate = true;
  };
}
