// Nubes y chispas, destellos de chapa, estallidos de poder, aura de Verity y líneas de viento
import * as THREE from 'three';
import { viento } from './logica.js';
import { lienzo } from './graficos.js';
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
    uniforms: { mapa: { value: mapa } },
    // project_vertex lleva el parche de graficos.js: el centro se curva con el mundo
    vertexShader: /* glsl */`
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
  function soltar(hex, x, y, z, { n = 1, fuerza = 1, tam = 0.12, vida = 0.5, crece = 0, haciaAtras = 0, sube = 0, luz = false, estira = 0 } = {}) {
    for (let i = 0; i < n; i++) {
      Object.assign(p, NUEVA);
      pintar(hex);
      p.x = x; p.y = y; p.z = z;
      p.vx = (Math.random() - 0.5) * fuerza * 3;
      p.vy = (Math.random() - 0.3) * fuerza * 3 + sube;
      p.vz = (Math.random() - 0.5) * fuerza * 3 + haciaAtras;
      p.tam = tam * 1.7; // el borde difuminado se ve más chico que su tamaño
      p.vida = vida; p.crece = crece; p.estira = estira;
      p.cubre = luz ? LUZ : 1;
      p.alfa = luz ? 1 : 0.85;
      sueltas.poner(p);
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
    uniforms: { alfa: { value: 0 } },
    vertexShader: /* glsl */`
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

  const pieza = new THREE.Matrix4();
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

  let reloj = 0, cayendo = 0;
  const COLA_CAIDA = 0.25; // una bajada de golpe dura un suspiro: las líneas se quedan un momento
  return {
    estallido,
    // al cargar se muestran un momento para que suban a la GPU antes de la carrera
    ensayo(si) { for (const m of [sueltas.m, destellos.m, chispas.m, onda, lineas, aura]) m.visible = si; },
    soltar,
    estrella,
    caida() { cayendo = COLA_CAIDA; },
    limpiar() { cayendo = 0; for (const n of [sueltas, destellos, chispas]) n.limpiar(); onda.visible = aura.visible = lineas.visible = false; },
    // poder: segundos que quedan de cada uno. sinLineas: modo ahorro o «reducir movimiento»
    actualizar(dt, homer, poder = {}, velocidad = 0, sinLineas = false, calma = false) {
      reloj += dt;
      moverEstallido(homer, dt);
      sueltas.mover(dt);
      destellos.mover(dt);
      aura.visible = escudoVisible(poder.verity ?? 0, reloj, calma);
      aura.position.set(homer.position.x, homer.position.y + 0.95, homer.position.z);
      aura.scale.setScalar(calma ? 1 : 1 + Math.sin(reloj * 8) * 0.06);
      cayendo = Math.max(0, cayendo - dt);
      const monster = poder.monster > 0;
      rayaLuz.color.set(monster ? 0xb6ff8a : 0xffffff);
      rayaLuz.opacity = monster ? 0.75 : Math.max(0.4 * viento(velocidad), 0.6 * cayendo / COLA_CAIDA);
      lineas.visible = !sinLineas && rayaLuz.opacity > 0.02;
      if (lineas.visible) moverLineas(dt * (25 + 1.5 * velocidad));
    },
  };
}
