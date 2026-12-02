// El Token Pirata: medallón dorado de estrella con anillo cortado, gema ámbar y calavera (modelos/props/token.glb,
// hecho con Meshy), con aro de neón, halo y copias de color que se separan en el glitch (infinito.js).
// Hay uno solo: se arma al cargar y se reutiliza cada vez que aparece (en carrera no se crea nada)
import * as THREE from 'three';
import { modelo } from './modelos3d.js';
import { glitch } from './infinito.js';

let hecho;
export const tokenPirata = () => (hecho ??= armar());
// el del horizonte del infinito: otro igual, que la niebla no tapa (nunca se alcanza)
export function tokenEsperanza() {
  const m = armar();
  m.traverse(o => { if (o.material) { o.material.fog = false; o.frustumCulled = false; } });
  return m;
}
function armar() {
  const cuerpo = modelo('token', { alto: 1.25, centrado: true });
  // su propio color también brilla, para que el latido se note de día y de noche
  const mapa = cuerpo.material.map;
  const oro = cuerpo.material = new THREE.MeshLambertMaterial({ map: mapa, emissive: 0xffffff, emissiveMap: mapa, flatShading: true }); // el modelo viene sin normales
  const neon = color => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
  const aro = new THREE.Mesh(new THREE.TorusGeometry(0.69, 0.03, 6, 40), neon(0xff3fb4));
  aro.material.opacity = 1;
  const cian = new THREE.Mesh(cuerpo.geometry, neon(0x3dfcff)), magenta = new THREE.Mesh(cuerpo.geometry, neon(0xff3fb4));
  const gira = new THREE.Group().add(cuerpo, aro, cian, magenta);
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const d = c.getContext('2d'), g = d.createRadialGradient(32, 32, 4, 32, 32, 32);
  g.addColorStop(0, '#ffffffaa'); g.addColorStop(0.35, '#ff3fb466'); g.addColorStop(0.7, '#3dfcff22'); g.addColorStop(1, '#3dfcff00');
  d.fillStyle = g; d.fillRect(0, 0, 64, 64);
  const luz = new THREE.CanvasTexture(c);
  luz.colorSpace = THREE.SRGBColorSpace;
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: luz, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.position.z = -0.4; // detrás y quieto: no gira
  const todo = new THREE.Group().add(gira, halo);
  Object.assign(todo.userData, { gira, cian, magenta, halo, oro, aro, t: 0, g: {} });
  return todo;
}

// cada cuadro: se balancea (el reverso es liso: no da la vuelta), late y de vez en cuando se rompe en colores. En ahorro sin halo ni copias de color;
// con «reducir movimiento» no gira ni tiembla, solo late suave
export function animarToken(m, dt, calma, ahorro) {
  const u = m.userData, s = glitch(u.t += dt, calma, u.g);
  u.gira.rotation.y = calma ? 0 : Math.sin(u.t * 2.4) * 0.85;
  u.gira.position.set(s.dx, s.dy, 0);
  u.halo.visible = !ahorro;
  u.halo.scale.setScalar(0.85 + 0.25 * s.pulso);
  u.cian.visible = u.magenta.visible = !ahorro && s.separa > 0;
  u.cian.position.x = s.separa;
  u.magenta.position.x = -s.separa;
  u.oro.emissiveIntensity = 0.05 + 0.2 * s.pulso;
  u.aro.material.opacity = Math.min(1, 0.55 + 0.45 * s.pulso);
}
