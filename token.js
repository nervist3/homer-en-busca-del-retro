// El Token Pirata, hecho con código: medallón dorado de estrella con anillo cortado, centro ámbar facetado y una
// calavera con huesos cruzados; aro de neón, halo y copias de color que se separan en el glitch (infinito.js).
// Hay uno solo: se arma al cargar y se reutiliza cada vez que aparece (en carrera no se crea nada)
import * as THREE from 'three';
import { pieza, pintar, B, C, E } from './piezas.js';
import { glitch } from './infinito.js';

const PI = Math.PI;
function estrella(puntas, fuera, dentro) {
  const s = new THREE.Shape();
  for (let i = 0; i < puntas * 2; i++) {
    const r = i % 2 ? dentro : fuera, a = PI / 2 + i * PI / puntas;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return s;
}
function calavera() {
  const s = new THREE.Shape();
  s.moveTo(-0.08, -0.18); s.lineTo(0.08, -0.18); s.lineTo(0.09, -0.09); s.lineTo(0.132, -0.06);
  s.absarc(0, 0.03, 0.16, -0.6, PI + 0.6, false);
  s.lineTo(-0.09, -0.09); s.closePath();
  const hueco = (puntos) => { const h = new THREE.Path(); puntos.forEach(([x, y], i) => h[i ? 'lineTo' : 'moveTo'](x, y)); h.closePath(); return h; };
  for (const x of [-0.065, 0.065]) { const ojo = new THREE.Path(); ojo.absarc(x, 0.02, 0.047, 0, PI * 2, true); s.holes.push(ojo); }
  s.holes.push(hueco([[0, -0.035], [0.026, -0.08], [-0.026, -0.08]]));                       // nariz
  for (const x of [-0.042, 0, 0.042]) s.holes.push(hueco([[x - 0.007, -0.172], [x + 0.007, -0.172], [x + 0.007, -0.125], [x - 0.007, -0.125]])); // dientes
  return s;
}
const plano = (forma, grosor) => new THREE.ExtrudeGeometry(forma, { depth: grosor, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -grosor / 2);

let hecho;
export function tokenPirata() {
  if (hecho) return hecho;
  const oro = new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 90, specular: 0xfff2c0, emissive: 0x5a3300 });
  const cuerpo = pieza('token', () => [
    pintar(plano(estrella(12, 0.62, 0.52), 0.08), 0xf2b51c, 0, 0, 0),
    pintar(new THREE.TorusGeometry(0.45, 0.04, 6, 30, PI * 2 * 0.84), 0xffe58a, 0, 0, 0, [0, 0, 0.9]), // anillo cortado
    C(0xff9a1a, 0.12, 0.32, 0.07, 0, 0, 0.075, 8, [PI / 2, 0, 0]), C(0xff9a1a, 0.12, 0.32, 0.07, 0, 0, -0.075, 8, [-PI / 2, 0, 0]), // ámbar
  ], oro);
  const blanco = new THREE.MeshBasicMaterial({ vertexColors: true });
  const hueso = giro => [B(0xffffff, 0.6, 0.06, 0.2, 0, 0, 0, [0, 0, giro]),
    ...[1, -1].flatMap(s => [-0.03, 0.03].map(n => E(0xffffff, 0.045, s * 0.3 * Math.cos(giro) - n * Math.sin(giro), s * 0.3 * Math.sin(giro) + n * Math.cos(giro), 0)))];
  const huesos = pieza('tokenCalavera', () => [pintar(plano(calavera(), 0.26), 0xffffff, 0, 0.03, 0), ...hueso(0.75), ...hueso(-0.75)], blanco);
  const neon = color => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.69, 0.03, 6, 40), neon(0xff3fb4));
  aro.material.opacity = 1;
  const cian = new THREE.Mesh(cuerpo.geometry, neon(0x3dfcff)), magenta = new THREE.Mesh(cuerpo.geometry, neon(0xff3fb4));
  const gira = new THREE.Group().add(cuerpo, huesos, aro, cian, magenta);
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const d = c.getContext('2d'), g = d.createRadialGradient(32, 32, 4, 32, 32, 32);
  g.addColorStop(0, '#ffffffaa'); g.addColorStop(0.35, '#ff3fb466'); g.addColorStop(0.7, '#3dfcff22'); g.addColorStop(1, '#3dfcff00');
  d.fillStyle = g; d.fillRect(0, 0, 64, 64);
  const luz = new THREE.CanvasTexture(c);
  luz.colorSpace = THREE.SRGBColorSpace;
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: luz, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.position.z = -0.4; // detrás y quieto: no gira
  hecho = new THREE.Group().add(gira, halo);
  Object.assign(hecho.userData, { gira, cian, magenta, halo, oro, aro, t: 0, g: {} });
  return hecho;
}

// cada cuadro: gira, late y de vez en cuando se rompe en colores. En ahorro sin halo ni copias de color;
// con «reducir movimiento» no gira ni tiembla, solo late suave
export function animarToken(m, dt, calma, ahorro) {
  const u = m.userData, s = glitch(u.t += dt, calma, u.g);
  if (!calma) u.gira.rotation.y += dt * 2.4;
  u.gira.position.set(s.dx, s.dy, 0);
  u.halo.visible = !ahorro;
  u.halo.scale.setScalar(0.85 + 0.25 * s.pulso);
  u.cian.visible = u.magenta.visible = !ahorro && s.separa > 0;
  u.cian.position.x = s.separa;
  u.magenta.position.x = -s.separa;
  u.oro.emissiveIntensity = s.pulso;
  u.aro.material.opacity = Math.min(1, 0.55 + 0.45 * s.pulso);
}
