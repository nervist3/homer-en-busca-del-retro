// Cómo se reconoce cada poder en el propio Homer, cada uno con su color y en su sitio para que se distingan
// juntos: zapatones en los pies, ondas del imán alrededor, Homer verde con la Monster, «x2» sobre la cabeza,
// estela de la tabla y chispas de la empanada. La de Verity (escudo amarillo) está en efectos.js
import * as THREE from 'three';
import { modelo } from './modelos3d.js';
import { letrero } from './escenarios.js';

// zapatones chatos, de videojuego (m): anchos y altos para tragarse la pierna
const ZAPATO = { ancho: 0.36, alto: 0.34, largo: 0.62 };
const CORTE = 0.23;   // calzado, a Homer no se le dibuja nada por debajo de esta altura (en reposo): la pierna acaba dentro
const PIERNA = { x: 0.172, z: 0.005 }; // centro de cada pierna del modelo, en reposo
const CUELLO = 0.085; // del hueco del zapato (por donde entra la pierna) a su centro
// dónde va cada zapatón, acomodado a mano en Cascadeur (m en reposo; giro en radianes)
const POSE = { Left: { x: 0.168, y: 0.003, z: 0.051, giro: 0.044 }, Right: { x: -0.184, y: 0, z: 0.042, giro: -0.122 } };
// puño de bota: tapa el hueco entre la pierna y la boca del zapato; perfil [radio respecto a la pierna, altura]
const PUNO = [[0.9, 0.17], [1.15, 0.18], [1.3, 0.21], [1.3, 0.25], [1.17, 0.28], [0.92, 0.288]];
const MEDIA_PIERNA = { x: 0.11, z: 0.115 };
const AL_REVES = 0.05; // huevo de pascua: a veces se calza los zapatones al revés
const ONDAS = 3, VUELTA = 0.9; // ondas del imán y segundos que tarda cada una en cerrarse
const ROJO = 0xff3b30, IMAN = 0x35c8ff, VERDE = 0x6dff3b, TABLA = 0x3ee08a, DORADO = 0xffb52e;
const punto = new THREE.Vector3(), aPie = new THREE.Matrix4();

// rig: la escena del modelo de Homer en reposo, ya metida en «homer» (y homer sin mover)
export function crearDistintivos(escena, homer, rig, efectos) {
  // ---------- zapatones: uno por pierna, colgado del hueso para que siga la animación ----------
  let piel;
  rig.traverse(o => { if (o.isSkinnedMesh) piel ??= o; });
  // las medidas son las del modelo en reposo (mira a +z): con la inversa de enlace del hueso no importa cómo esté girado ni posado Homer
  const enlace = hueso => piel.skeleton.boneInverses[piel.skeleton.bones.indexOf(hueso)];
  const colgar = (pieza, hueso) => {
    pieza.updateMatrix();
    pieza.applyMatrix4(enlace(hueso));
    hueso.add(pieza);
  };
  const anclas = [];
  const aroBota = new THREE.LatheGeometry(PUNO.map(([r, y]) => new THREE.Vector2(r, y)), 16).scale(MEDIA_PIERNA.x, 1, MEDIA_PIERNA.z);
  const cuero = new THREE.MeshLambertMaterial({ color: ROJO, emissive: ROJO, emissiveIntensity: 0.15 });
  const punos = [];
  const zapatos = ['Left', 'Right'].map(lado => {
    // la bota gira con el pie (la punta, siempre adelante) pero su boca va clavada donde acaba la pantorrilla
    const pierna = rig.getObjectByName(`${lado}Leg`), pie = rig.getObjectByName(`${lado}Foot`), pose = POSE[lado];
    const entero = modelo('zapato', { ...ZAPATO, giro: [0, Math.PI / 2, 0] });
    const z = entero.isLOD ? entero.levels[1].object : entero; // la liviana basta
    z.material = z.material.clone(); // el rojo brilla solo en los puestos, no en el de la calle
    z.material.emissive.set(ROJO);
    z.material.emissiveIntensity = 0.35;
    if (lado === 'Right') z.scale.x = -1; // el modelo es un zapato izquierdo: el derecho es su espejo
    z.position.set(0, pose.y - CORTE, CUELLO);
    // el eje pasa por la pierna: al voltear el zapato, la pierna sigue dentro
    const eje = new THREE.Group().add(z);
    eje.position.set(pose.x, CORTE, pose.z);
    const ancla = eje.position.clone().applyMatrix4(enlace(pierna));
    eje.rotation.y = pose.giro;
    colgar(eje, pie);
    anclas.push({ eje, pie, ancla });
    const puno = new THREE.Mesh(aroBota, cuero);
    puno.position.set(Math.sign(pose.x) * PIERNA.x, 0, PIERNA.z);
    colgar(puno, pierna);
    punos.push(puno);
    return eje;
  });

  // ---------- ondas del imán: anillos que se cierran sobre Homer ----------
  const aro = new THREE.RingGeometry(0.93, 1, 40);
  const ondas = Array.from({ length: ONDAS }, () => {
    const m = new THREE.Mesh(aro, new THREE.MeshBasicMaterial({ color: IMAN, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.x = -1.05; // acostados a medias: se ven como óvalos que lo rodean
    m.renderOrder = 2;
    return m;
  });
  // ---------- x2 flotando junto a la cabeza ----------
  const doble = letrero('x2', 0.62, 0.42, { fondo: '#8d3fd1', color: '#fff', tam: 0.85 });
  for (const m of [...ondas, doble]) { m.visible = false; escena.add(m); }
  for (const z of [...zapatos, ...punos]) z.visible = false;

  // ---------- Monster: Homer verde (solo cambian colores: no se prepara ningún sombreador nuevo) ----------
  const pieles = [], bordes = [];
  rig.traverse(o => {
    if (!o.isSkinnedMesh) return;
    const m = o.material;
    if (o.userData.contorno) bordes.push({ m, color: m.color.clone() });
    else pieles.push({ m, color: m.color.clone(), emissive: m.emissive.clone() });
  });
  // ---------- calzado, se le cortan los pies (a la piel y a su contorno) ----------
  const corte = { value: 0 };
  for (const { m } of [...pieles, ...bordes]) {
    const antes = m.onBeforeCompile, clave = m.customProgramCacheKey();
    m.onBeforeCompile = (s, r) => {
      antes.call(m, s, r);
      s.uniforms.corte = corte;
      s.vertexShader = `varying float vReposo;
${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvReposo = position.y;')}`;
      s.fragmentShader = `uniform float corte;
varying float vReposo;
${s.fragmentShader.replace('void main() {', 'void main() {\nif ( vReposo < corte ) discard;')}`;
    };
    m.customProgramCacheKey = () => `${clave}+corte`;
    m.needsUpdate = true;
  }
  let verde = false;
  const borde = document.getElementById('verde');
  function tenir(si) {
    if (si === verde) return;
    verde = si;
    borde.hidden = !si;
    for (const p of pieles) {
      p.m.color.copy(p.color);
      p.m.emissive.copy(p.emissive);
      if (si) { p.m.color.set(0xbdf7a4); p.m.emissive.set(0x0a4a06); } else p.m.emissiveIntensity = 1;
    }
    for (const b of bordes) si ? b.m.color.set(VERDE) : b.m.color.copy(b.color);
  }

  let reloj = 0, chispa = 0, calzaba = false, alReves = false;
  const al = () => Math.random() - 0.5;
  return {
    // poder: segundos que quedan de cada uno (vacío: ninguno, y todo vuelve a como estaba)
    actualizar(dt, poder = {}, objetos, { calma, ahorro }) {
      reloj += dt;
      const { x, y, z } = homer.position;
      const calza = poder.zapatos > 0, atrae = poder.iman > 0;
      for (const m of [...zapatos, ...punos]) m.visible = calza;
      // se sortea cada vez que se los pone
      if (calza && !calzaba && alReves !== (Math.random() < AL_REVES)) {
        alReves = !alReves;
        for (const m of zapatos) m.rotateY(Math.PI);
      }
      calzaba = calza;
      corte.value = calza ? CORTE : 0;
      // el pie es hijo de la pantorrilla: basta deshacer su giro de este cuadro
      if (calza) for (const { eje, pie, ancla } of anclas) {
        pie.updateMatrix();
        eje.position.copy(ancla).applyMatrix4(aPie.copy(pie.matrix).invert());
      }
      ondas.forEach((m, i) => {
        m.visible = atrae;
        if (!atrae) return;
        // «reducir movimiento»: quietas, una dentro de otra
        const fase = calma ? (i + 0.5) / ONDAS : (reloj / VUELTA + i / ONDAS) % 1;
        m.position.set(x, y + 0.85, z);
        m.scale.setScalar(1.75 - 1.2 * fase);
        m.material.opacity = calma ? 0.45 : 0.85 * Math.sin(Math.PI * fase);
      });
      doble.visible = poder.doble > 0;
      doble.position.set(x + 0.62, y + 2 + (calma ? 0 : Math.sin(reloj * 3) * 0.07), z);
      tenir(poder.monster > 0);
      // el brillo respira despacio (menos de una vez por segundo)
      if (verde) for (const p of pieles) p.m.emissiveIntensity = calma ? 0.8 : 0.8 + 0.4 * Math.sin(reloj * 4);

      // estelas y chispas, con las partículas de siempre
      if ((chispa -= dt) > 0 || dt <= 0) return;
      chispa = ahorro || calma ? 0.14 : 0.06;
      if (calza) for (const m of zapatos) {
        m.getWorldPosition(punto);
        efectos.soltar(ROJO, punto.x, punto.y + 0.08, punto.z + 0.15, { tam: 0.055, fuerza: 0.12, vida: 0.28, haciaAtras: 6, luz: true, estira: 0.09 });
      }
      if (verde) {
        efectos.soltar(VERDE, x + al() * 0.9, y + 0.3 + Math.random() * 1.4, z + 0.15, { tam: 0.07, fuerza: 0.5, vida: 0.4, sube: 1.6, luz: true });
        if (!calma) efectos.soltar(VERDE, x + al() * 0.35, y + 0.75 + al() * 0.5, z + 0.35, { tam: 0.12, fuerza: 0.15, vida: 0.3, haciaAtras: 6, luz: true, estira: 0.09 });
      }
      if (poder.tabla > 0) efectos.soltar(TABLA, x + al() * 1.1, y - 0.05, z + 0.45, { tam: 0.1, fuerza: 0.2, vida: 0.35, haciaAtras: 5, luz: true });
      if (poder.empanada > 0) efectos.soltar(DORADO, x + al() * 1.4, y + al() * 0.5, z + 0.5, { tam: 0.07, fuerza: 0.3, vida: 0.45, haciaAtras: 4, luz: true });
      // las chapas atraídas viajan dejando un rastro azul
      if (atrae) {
        let quedan = ahorro ? 3 : 7;
        for (const o of objetos) if (o.atraida && !o.fuera && quedan-- > 0)
          efectos.soltar(IMAN, o.m.position.x, o.m.position.y, o.m.position.z, { tam: 0.11, fuerza: 0.1, vida: 0.25, luz: true });
      }
    },
    // al cargar se muestran un momento para que suban a la GPU antes de la carrera
    ensayo(si) { for (const m of [...zapatos, ...punos, ...ondas, doble]) m.visible = si; },
  };
}
