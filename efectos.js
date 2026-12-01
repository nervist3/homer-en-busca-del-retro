// Nubes y chispas, destellos de chapa, estallidos de poder, aura de Verity, líneas de viento y lo que pasa por el cielo
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pintar as pintada } from './piezas.js'; // aquí dentro ya hay otra «pintar»
import { viento } from './logica.js';
import { lienzo, curvaLado, CURVA, luzNoche } from './graficos.js';
import { PASO, NUEVA, nacer, mover, chispaDe, ondaDe, DURA_ONDA } from './particulas.js';
import { ESCUDO, escudoVisible } from './estela.js';

// premultiplicado: lo mate (cubre 1) se mezcla normal; la luz (cubre < 1) suma como aditiva pero tapa un poco
// el fondo, porque sumando sola se pierde contra el cielo de día
const MEZCLA = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const LUZ = 0.45;

// reserva fija de manchas difuminadas en una sola pieza; cada una mira a la cámara y se estira según su eje
function crearNube(escena, mapa, cuantas, { depthTest = true, orden = 0 } = {}) {
  const datos = new Float32Array(cuantas * PASO);
  const bufer = new THREE.InstancedInterleavedBuffer(datos, PASO).setUsage(THREE.DynamicDrawUsage);
  const plano = new THREE.PlaneGeometry(2, 2);
  const g = new THREE.InstancedBufferGeometry();
  g.setIndex(plano.index);
  g.setAttribute('position', plano.attributes.position);
  g.setAttribute('uv', plano.attributes.uv);
  ['sitio', 'tinte', 'eje'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(bufer, 4, i * 4)));
  g.instanceCount = cuantas;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    ...MEZCLA, depthTest,
    uniforms: { mapa: { value: mapa }, curvaLado },
    // project_vertex lleva el parche de graficos.js: el centro se curva con el mundo
    vertexShader: /* glsl */`
#include <common>
attribute vec4 sitio, tinte, eje;
varying vec2 vUv;
varying vec4 vTinte;
varying float vCubre;
void main() {
  vec3 transformed = sitio.xyz;
  #include <project_vertex>
  vec2 d = (modelViewMatrix * vec4(eje.xyz, 0.0)).xy;
  float largo = length(d);
  vec2 a = largo > 0.0001 ? d / largo : vec2(1.0, 0.0);
  mvPosition.xy += a * position.x * (sitio.w + largo) + vec2(-a.y, a.x) * position.y * sitio.w;
  gl_Position = projectionMatrix * mvPosition;
  vUv = uv;
  vTinte = tinte;
  vCubre = eje.w;
}`,
    fragmentShader: /* glsl */`
uniform sampler2D mapa;
varying vec2 vUv;
varying vec4 vTinte;
varying float vCubre;
void main() {
  float forma = texture2D(mapa, vUv).a;
  // la luz tiene el centro casi blanco
  gl_FragColor = vec4(mix(vTinte.rgb, vec3(1.0), (1.0 - vCubre) * smoothstep(0.7, 1.0, forma)), 1.0);
  #include <colorspace_fragment>
  float a = forma * vTinte.a;
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * vCubre);
}`,
  }));
  m.frustumCulled = false;
  m.visible = false;
  m.renderOrder = orden;
  escena.add(m);
  let turno = 0;
  return {
    m,
    poner(p) {
      nacer(datos, turno = (turno + 1) % cuantas, p);
      bufer.needsUpdate = m.visible = true;
    },
    mover(dt) {
      if (!m.visible) return;
      m.visible = mover(datos, dt) > 0;
      bufer.needsUpdate = true;
    },
    limpiar() { datos.fill(0); bufer.needsUpdate = true; m.visible = false; },
  };
}

// escudo: nada en el centro y luz solo en la silueta (Fresnel; las cuentas, en estela.js).
// project_vertex lleva el parche de graficos.js: así se curva con el mundo
function burbuja(color) {
  return new THREE.ShaderMaterial({
    ...MEZCLA,
    uniforms: { color: { value: new THREE.Color(color) }, curvaLado },
    vertexShader: /* glsl */`
#include <common>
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
  float borde = 1.0 - abs(dot(normalize(vCara), normalize(vVista)));
  float a = ${ESCUDO.pico} * smoothstep(${ESCUDO.desde}, ${ESCUDO.hasta}, borde);
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * ${ESCUDO.cubre});
}`,
  });
}

export function crearEfectos(escena) {
  // mancha redonda que se difumina hasta nada
  const mancha = lienzo(64, 64, c => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [r, a] of [[0, 1], [0.2, 0.85], [0.45, 0.45], [0.7, 0.14], [1, 0]]) g.addColorStop(r, `rgba(255,255,255,${a})`);
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  });
  const sueltas = crearNube(escena, mancha, 96);
  const p = {}, color = new THREE.Color(); // de uso pasajero
  function pintar(hex) {
    color.set(hex);
    p.r = color.r; p.g = color.g; p.b = color.b;
  }
  // luz: brillo o chispa; sin ella es materia (polvo, migas, vapor). estira: largo según la velocidad
  function soltar(hex, x, y, z, { n = 1, fuerza = 1, tam = 0.12, vida = 0.5, crece = 0, haciaAtras = 0, haciaLado = 0, sube = 0, luz = false, estira = 0, nube = sueltas } = {}) {
    for (let i = 0; i < n; i++) {
      Object.assign(p, NUEVA);
      pintar(hex);
      p.x = x; p.y = y; p.z = z;
      p.vx = (Math.random() - 0.5) * fuerza * 3 + haciaLado;
      p.vy = (Math.random() - 0.3) * fuerza * 3 + sube;
      p.vz = (Math.random() - 0.5) * fuerza * 3 + haciaAtras;
      p.tam = tam * 1.7; // el borde difuminado se ve más chico que su tamaño
      p.vida = vida; p.crece = crece; p.estira = estira;
      p.cubre = luz ? LUZ : 1;
      p.alfa = luz ? 1 : 0.85;
      nube.poner(p);
    }
  }
  // la estela comprada (versión 84): reserva propia, no le quita polvo a la carrera. lado: solo en la vista de la tienda
  const rastros = crearNube(escena, mancha, 48);
  let porSalir = 0, turnoColor = 0;
  function estela(colores, homer, dt, lado = false) {
    for (porSalir += dt * 40; porSalir >= 1; porSalir--) {
      soltar(colores[turnoColor++ % colores.length], homer.position.x + (Math.random() - 0.5) * 0.4, homer.position.y + 0.35 + Math.random() * 0.7, homer.position.z + (lado ? 0 : 0.35),
        { fuerza: 0.12, tam: 0.09, vida: lado ? 0.8 : 0.45, haciaAtras: lado ? 0 : 5, haciaLado: lado ? 2.6 : 0, estira: 0.06, nube: rastros });
    }
  }

  // destello de cada chapa (un brillo y dos rayos en cruz): reserva fija, porque se recogen muchas seguidas.
  // Sin prueba de profundidad: la chapa se recoge dentro del cuerpo de Homer y quedaría tapada
  const destellos = crearNube(escena, mancha, 18, { depthTest: false, orden: 1 });
  function estrella(x, y, z) {
    const giro = Math.random() * Math.PI / 2;
    for (let i = 0; i < 3; i++) {
      Object.assign(p, NUEVA);
      pintar(0xfff27a);
      p.x = x; p.y = y; p.z = z;
      p.cubre = LUZ; p.alfa = 0.9; p.vida = 0.22; p.crece = 0.8;
      p.tam = i ? 0.07 : 0.3;
      if (i) { p.ex = Math.cos(giro + i * Math.PI / 2) * 0.55; p.ey = Math.sin(giro + i * Math.PI / 2) * 0.55; }
      destellos.poner(p);
    }
  }

  const aura = new THREE.Mesh(new THREE.SphereGeometry(1.15, 24, 16), burbuja(0xffd500));
  aura.visible = false;
  escena.add(aura);

  // estallido al agarrar un poder: partículas y chispas con gravedad y una onda fina, centradas en Homer
  const chispas = crearNube(escena, mancha, 60, { orden: 2 });
  const saturados = [0x00eaff, 0xff1fd1, 0xfff200, 0xff7a00];
  // anillo con el borde difuminado: la forma de la geometría solo ahorra pintar el centro
  const onda = new THREE.Mesh(new THREE.RingGeometry(0.68, 1, 48), new THREE.ShaderMaterial({
    ...MEZCLA, depthTest: false,
    uniforms: { alfa: { value: 0 }, curvaLado },
    vertexShader: /* glsl */`
#include <common>
varying float vRadio;
void main() {
  vRadio = length(position.xy);
  #include <begin_vertex>
  #include <project_vertex>
}`,
    fragmentShader: /* glsl */`
uniform float alfa;
varying float vRadio;
void main() {
  float x = (vRadio - 0.85) / 0.06;
  float a = exp(-x * x) * alfa;
  gl_FragColor = vec4(mix(vec3(0.0, 0.8, 1.0), vec3(1.0, 0.01, 0.65), smoothstep(0.8, 0.9, vRadio)), 1.0);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * 0.45);
}`,
  }));
  onda.visible = false;
  onda.renderOrder = 2;
  onda.frustumCulled = false;
  escena.add(onda);
  const abre = {};
  let edad = 0, serena = false;
  function moverEstallido(homer, dt) {
    chispas.m.position.set(homer.position.x, homer.position.y + 0.95, homer.position.z);
    chispas.mover(dt);
    if (!onda.visible) return;
    ondaDe(edad += dt, serena, abre);
    onda.position.copy(chispas.m.position);
    onda.scale.setScalar(abre.radio / 0.85);
    onda.material.uniforms.alfa.value = abre.alfa;
    onda.visible = edad < DURA_ONDA;
  }
  // e: lo que dice estallidoDe (logica.js)
  function estallido(homer, e) {
    chispas.limpiar();
    for (let i = 0; i < e.particulas; i++) {
      Object.assign(p, NUEVA);
      pintar(saturados[i % saturados.length]);
      p.cubre = LUZ;
      chispas.poner(chispaDe(i, e.particulas, e.calma, p));
    }
    edad = 0;
    serena = e.calma;
    onda.visible = true;
    moverEstallido(homer, 0); // ya colocado: la micro pausa dibuja este cuadro
  }

  // explosión de la tabla 67: chispas y una onda que corre por el piso hasta donde limpia
  const suelo = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 64, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  suelo.visible = false;
  suelo.frustumCulled = false;
  escena.add(suelo);
  const DURA_SUELO = 0.55;
  let desde = 0, alcance = 0, quieta = false;
  function moverSuelo(dt) {
    if (!suelo.visible) return;
    const t = (desde += dt) / DURA_SUELO;
    // «reducir movimiento»: aparece ya abierta y solo se apaga
    suelo.scale.setScalar(quieta ? alcance * 0.3 : 1 + (alcance - 1) * (1 - (1 - Math.min(1, t)) ** 3));
    suelo.material.opacity = Math.max(0, 1 - t);
    suelo.visible = t < 1;
  }
  function explosion(color, x, y, z, radio, { calma = false, ahorro = false } = {}) {
    suelo.material.color.set(color);
    suelo.position.set(x, y + 0.08, z);
    desde = 0; alcance = radio; quieta = calma; suelo.visible = true;
    moverSuelo(0);
    if (calma) return;
    soltar(color, x, y + 0.5, z, { n: ahorro ? 12 : 30, fuerza: 4, tam: 0.22, vida: 0.8, sube: 2, luz: true, estira: 0.06 });
    soltar(0xffffff, x, y + 0.4, z, { n: ahorro ? 4 : 10, fuerza: 2.5, tam: 0.3, vida: 0.45, crece: 1.5, luz: true });
  }

  const pieza = new THREE.Matrix4();
  // líneas de viento por los costados, en una sola pieza
  const RAYAS = 34, DE_LADO = 18; // las primeras van a los costados y el resto por arriba
  const rayaLuz = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
  const lineas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.04, 0.04, 2.4), rayaLuz, RAYAS);
  const sitios = Array.from({ length: RAYAS }, (_, i) => {
    const arriba = i >= DE_LADO;
    return new THREE.Vector3((i % 2 ? 1 : -1) * (arriba ? 1.6 + Math.random() * 5 : 3.1 + Math.random() * 2.2),
      arriba ? 5.6 + Math.random() * 3.4 : 0.4 + Math.random() * 3.6, -Math.random() * 30);
  });
  // estiron: cuanto más rápido, más largas
  function moverLineas(avance, estiron = 1) {
    for (let i = 0; i < RAYAS; i++) {
      const s = sitios[i];
      s.z += avance;
      if (s.z > 3) s.z -= 32;
      const grueso = i < DE_LADO ? 1 : 1.7; // contra el cielo hacen falta más gordas
      lineas.setMatrixAt(i, pieza.makeScale(grueso, grueso, estiron).setPosition(s));
    }
    lineas.instanceMatrix.needsUpdate = true;
  }
  moverLineas(0);
  lineas.frustumCulled = false;
  lineas.visible = false;
  escena.add(lineas);

  // nubes en dos capas, todas en una pieza y sin vida que gastar: las altas van despacio y las bajas pasan
  // rápido por encima y a los lados. Con esa diferencia se nota que se avanza
  const CAPAS = [
    // [cuántas, paso (parte de lo corrido), más cerca, fondo, x, alto, tamaño, opacidad]
    [6, 0.3, -18, 57, 6.5, 5.4, 1.5, 0.95],
    [5, 0.85, -7, 68, 4.5, 8.6, 1.05, 0.75],
  ];
  const algodon = crearNube(escena, mancha, 33, { orden: -2 });
  const cumulos = CAPAS.flatMap(([n, paso, cerca, fondo, x, alto, tam, alfa]) => Array.from({ length: n }, (_, i) => (
    { x: (i % 2 ? 1 : -1) * (x + (i * 5) % (alto > 7 ? 5 : 8)), alto: alto + (i * 7) % 4 * (alto > 7 ? 0.7 : 1), z: cerca - (i + 0.5) * fondo / n, paso, cerca, fondo, tam, alfa })));
  const blanco = new THREE.Color(0xffffff), azulNoche = new THREE.Color(0x4a5888);
  // lo lejano cae con la curva del mundo; a nubes y aves se les devuelve la caída para que sigan en el cielo
  const sinCaer = (y, z) => y + CURVA * Math.max(0, -z - 1) ** 2;
  function nubes(avance, noche) {
    color.copy(blanco).lerp(azulNoche, noche);
    for (const n of cumulos) {
      n.z += avance * n.paso;
      if (n.z > n.cerca) n.z -= n.fondo;
      const hondo = n.cerca - n.z, alfa = n.alfa * Math.min(1, hondo / 8, (n.fondo - hondo) / 12);
      for (const [dx, dy, k, largo] of [[0, 0, 1, 2.2], [0.7, 0.75, 0.83, 0.6], [-1.2, 0.25, 0.65, 0.5]]) {
        Object.assign(p, NUEVA);
        p.r = color.r; p.g = color.g; p.b = color.b;
        p.x = n.x + dx * n.tam / 1.5; p.y = sinCaer(n.alto + dy * n.tam / 1.5, n.z);
        p.z = n.z; p.tam = n.tam * k; p.ex = largo * n.tam / 1.5; p.alfa = alfa;
        algodon.poner(p);
      }
    }
  }

  // sartas de banderines en postes altos que pasan por encima de la pista: una sola pieza repetida.
  // Más altas que el túnel (dentro quedan tapadas) y que cualquier salto
  const SARTAS = 5, CADA = 22, ALTO_SARTA = 9.4;
  const caja = (c, w, h, d, x, y) => pintada(new THREE.BoxGeometry(w, h, d), c, x, y, 0);
  const sartas = new THREE.InstancedMesh(mergeGeometries([
    ...[-6.1, 6.1].map(x => caja(0x4a505a, 0.13, ALTO_SARTA + 4.6, 0.13, x, (ALTO_SARTA - 4.6) / 2)),
    caja(0x33363d, 12.2, 0.035, 0.035, 0, ALTO_SARTA),
    ...Array.from({ length: 17 }, (_, i) => pintada(new THREE.CircleGeometry(0.34, 3), [0xffd21e, 0xe0392f, 0xf7f3e8, 0x1fa7e0][i % 4], -5.6 + i * 0.7, ALTO_SARTA - 0.18, 0, [0, 0, -Math.PI / 2])),
  ]), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), SARTAS);
  // aves 3D que vienen de frente: cuerpo, cabeza, pico, cola y alas articuladas desde el hombro con retraso en la punta y ratos de planeo
  const AVES = 7;
  const trozoAve = (w, h, d, color, x = 0, y = 0, z = 0, segX = 1, giro) =>
    pintada(new THREE.BoxGeometry(w, h, d, segX, 1, 1), color, x, y, z, giro);
  const ave3D = mergeGeometries([
    trozoAve(0.12, 0.11, 0.44, 0x263242, 0, 0, 0),                      // cuerpo
    trozoAve(0.09, 0.09, 0.16, 0x2f3e52, 0, 0.03, 0.25),                // cabeza
    trozoAve(0.05, 0.04, 0.12, 0xe8b84b, 0, 0.02, 0.37),                // pico
    trozoAve(0.18, 0.025, 0.2, 0x1d2633, 0, 0.01, -0.28, 1, [0.1, 0, 0]), // cola
    ...[-1, 1].flatMap(s => [
      trozoAve(0.32, 0.025, 0.2, 0x324256, s * 0.22, 0.02, 0.02, 3),    // ala interior (hombro -> codo)
      trozoAve(0.34, 0.02, 0.13, 0x222c3a, s * 0.54, 0.02, -0.02, 3),   // punta del ala (retrasada)
    ]),
  ]);
  const aAveData = new Float32Array(AVES * 3);
  for (let i = 0; i < AVES; i++) {
    aAveData[i * 3] = i * 1.9 + 0.4;          // fase
    aAveData[i * 3 + 1] = 8.5 + (i % 3) * 1.8; // ritmo propio
    aAveData[i * 3 + 2] = 0.85 + (i % 4) * 0.12; // escala
  }
  ave3D.setAttribute('aAve', new THREE.InstancedBufferAttribute(aAveData, 3));
  const aveTiempo = { value: 0 };
  const matAve = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  matAve.onBeforeCompile = s => {
    s.uniforms.uAveTiempo = aveTiempo;
    s.vertexShader = `uniform float uAveTiempo;\nattribute vec3 aAve;\n${s.vertexShader}`
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float ax = abs(transformed.x);
        if (ax > 0.06) {
          float s = sign(transformed.x);
          float tramo = clamp((ax - 0.06) / 0.65, 0.0, 1.0);
          float bate = smoothstep(-0.35, 0.25, sin(uAveTiempo * 0.45 + aAve.x * 1.7));
          float ang = sin(uAveTiempo * aAve.y + aAve.x - tramo * 1.55) * 0.58 * bate + 0.12 * (1.0 - bate);
          float dx = ax - 0.06, dy = transformed.y - 0.02;
          float c = cos(ang), sn = sin(ang);
          transformed.x = s * (0.06 + dx * c - dy * sn);
          transformed.y = 0.02 + dx * sn + dy * c;
        }`);
  };
  matAve.customProgramCacheKey = () => 'avesVueloV1';
  const aves = new THREE.InstancedMesh(ave3D, matAve, AVES);
  const vuelos = Array.from({ length: AVES }, (_, i) => ({
    bx: (i % 2 ? 1 : -1) * (3.6 + (i * 2.7) % 5.5),
    by: 7.4 + (i * 1.9) % 3.6,
    z: -6 - i * 11,
    vx: 0.7 + (i % 3) * 0.25,
    fase: i * 1.7,
    esc: 0.85 + (i % 4) * 0.12,
  }));
  const avePos = new THREE.Vector3(), aveQuat = new THREE.Quaternion(), aveEsc = new THREE.Vector3(), aveEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  for (const m of [sartas, aves]) { m.frustumCulled = false; m.visible = false; escena.add(m); }
  let corrido = 0, aleteo = 0;
  // banderines: false en el Puente, donde tapaban el nombre del peaje.
  // avance: metros de este cuadro. ahorro: solo los banderines. calma («reducir movimiento»): nubes quietas y sin aves
  function aire(avance, dt, noche, { corriendo, ahorro, calma, banderines = true }) {
    sartas.visible = corriendo && banderines;
    algodon.m.visible = false;
    aves.visible = corriendo && !ahorro && !calma;
    if (!corriendo) return;
    corrido = (corrido + avance) % CADA;
    for (let i = 0; i < SARTAS; i++) sartas.setMatrixAt(i, pieza.makeTranslation(0, 0, corrido - i * CADA + 4));
    sartas.instanceMatrix.needsUpdate = true;
    if (!ahorro) nubes(calma ? 0 : avance, noche);
    if (!aves.visible) return;
    aleteo += dt;
    aveTiempo.value = aleteo;
    for (let i = 0; i < AVES; i++) {
      const v = vuelos[i];
      v.z += avance + dt * (5.2 + (i % 3) * 0.8);
      if (v.z > 2) v.z -= 77;
      const dx = Math.sin(aleteo * v.vx + v.fase) * 1.8;
      const vx = Math.cos(aleteo * v.vx + v.fase) * 1.8 * v.vx;
      const dy = Math.sin(aleteo * 0.9 + v.fase) * 0.65;
      const vy = Math.cos(aleteo * 0.9 + v.fase) * 0.65 * 0.9;
      const rumbo = Math.atan2(vx, 7);
      aveEuler.set(-vy * 0.12, rumbo, -vx * 0.22);
      aveQuat.setFromEuler(aveEuler);
      avePos.set(v.bx + dx, sinCaer(v.by + dy, v.z), v.z);
      aveEsc.setScalar(v.esc);
      aves.setMatrixAt(i, pieza.compose(avePos, aveQuat, aveEsc));
    }
    aves.instanceMatrix.needsUpdate = true;
  }

  // fuegos artificiales: una flor de luz lejos y arriba, que se abre, frena y cae. Reserva propia: no le quita polvo a la carrera
  const fuegos = crearNube(escena, mancha, 72, { orden: 1 });
  const FLOR = 24;
  function fuego(hex, x, y, z) {
    for (let i = 0; i < FLOR; i++) {
      Object.assign(p, NUEVA);
      pintar(i % 6 ? hex : 0xffffff);
      const a = i / FLOR * Math.PI * 2, v = (i % 2 ? 9 : 6) + Math.random() * 1.5;
      p.x = x; p.y = sinCaer(y, z); p.z = z;
      p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v;
      p.tam = 0.8; p.vida = 1.1 + Math.random() * 0.3; p.crece = -0.5;
      p.gravedad = 2.5; p.freno = 2.2; p.estira = 0.07; p.cubre = LUZ;
      fuegos.poner(p);
    }
  }

  let reloj = 0, cayendo = 0;
  const COLA_CAIDA = 0.25; // una bajada de golpe dura un suspiro: las líneas se quedan un momento
  return {
    estallido,
    explosion,
    estela,
    aire,
    fuego,
    // al cargar se muestran un momento para que suban a la GPU antes de la carrera
    ensayo(si) { for (const m of [rastros.m, sueltas.m, destellos.m, chispas.m, algodon.m, fuegos.m, onda, suelo, lineas, aura, sartas, aves]) m.visible = si; },
    soltar,
    estrella,
    caida() { cayendo = COLA_CAIDA; },
    limpiar() { cayendo = 0; for (const n of [sueltas, destellos, chispas, fuegos, rastros]) n.limpiar(); onda.visible = suelo.visible = aura.visible = lineas.visible = false; },
    // poder: segundos que quedan de cada uno. sinLineas: modo ahorro o «reducir movimiento»
    actualizar(dt, homer, poder = {}, velocidad = 0, sinLineas = false, calma = false) {
      reloj += dt;
      moverEstallido(homer, dt);
      moverSuelo(dt);
      sueltas.mover(dt);
      rastros.mover(dt);
      destellos.mover(dt);
      fuegos.mover(dt);
      aura.visible = escudoVisible(poder.verity ?? 0, reloj, calma);
      aura.position.set(homer.position.x, homer.position.y + 0.95, homer.position.z);
      aura.scale.setScalar(calma ? 1 : 1 + Math.sin(reloj * 8) * 0.06);
      cayendo = Math.max(0, cayendo - dt);
      const monster = poder.monster > 0;
      rayaLuz.color.set(monster ? 0xb6ff8a : 0xffffff);
      // de noche las líneas de siempre parecían rayones sobre el cielo: van más tenues
      rayaLuz.opacity = monster ? 0.75 : Math.max(0.4 * viento(velocidad), 0.6 * cayendo / COLA_CAIDA) * (1 - 0.6 * luzNoche.value);
      lineas.visible = !sinLineas && rayaLuz.opacity > 0.02;
      if (lineas.visible) moverLineas(dt * (25 + 1.5 * velocidad), 0.8 + 1.4 * viento(velocidad));
    },
  };
}
