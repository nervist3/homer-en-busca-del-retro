import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { PUNTOS_POR_SEGUNDO, NIVELES, MEJORAS, PRECIOS, PRECIO_TABLA, PRECIO_VENTAJA, VENTAJA, ALTURA_TRAMPOLIN, climaEn, DURA_TABLA, duracionDe, leerMejoras, comprar, nivelDe, velocidadDe, loQueFalto, choca, COMBO, premioRaspando, premioCaja, FICHAS_JEFE, ladeoCamara, aperturaDe, sacudida, DEFORMA, deformacion, pisoBajo, RACHA, siguienteRacha, graciaAlAterrizar, reintentaConEspacio, alturaCamara, DESLIZ, restoDesliz, pisada, CAIDA_ALTA, caidaRapida, resumenCuadros } from './logica.js';
import { TECHO, FACTOR_MOVIL, CALMA, calentamiento, contacto, siguienteTramo, arcoZapatos } from './tramos.js';
import { conjunto, multiplicador, palabraDe, leerMetas, avanzar, recogerLetra, abrirCaja, costoRevivir, cobrarDiario, lograr, LOGROS, DIARIO, DISENOS, eventoDe, elegirDiseno, avanzarEvento, cobrarEvento, anotarPartida } from './metas.js';
import { TIRADOS, valla, buseta, larga, rampa, marca, chapa, hueco, callejero, trampolin, PODERES } from './piezas.js';
import { crearClima } from './clima.js';
import { crearEscenarios, letrero } from './escenarios.js';
import { cargarModelos, modelo } from './modelos3d.js';
import { volarChapa, anunciar, confeti, saltar, rayos } from './hud.js';
import { crearPost } from './post.js';
import { crearEfectos } from './efectos.js';
import { sombra, sombraGuia, contorno } from './graficos.js';
import { sonidos, activar, callar, estaMudo, alternarMudo, sfxCargados } from './sonido.js';
import { musica, decir, callarVoz, precargarAudio } from './musica.js';
import { VOCES } from './voces.js';

const VERSION = 19;          //se ve en el menú: sirve para saber si el celular ya cargó los cambios
const DESLIZADA = 45;        // píxeles que debe recorrer el dedo para contar como movimiento
const ESQUIVE = 0.38;        // segundos que dura la animación de cambiar de carril
const ANCHO = 2.2;           // separación entre carriles
const SALTO = 0.75;          // segundos de un salto a ras del piso
const ALTURA_SALTO = 1.9;
const GRAVEDAD = 8 * ALTURA_SALTO / SALTO ** 2;
const IMPULSO = 4 * ALTURA_SALTO / SALTO;
// con los súper zapatos se salta lo bastante para caer sobre los techos
const ALTURA_ZAPATOS = 3.6;
const IMPULSO_ZAPATOS = Math.sqrt(2 * GRAVEDAD * ALTURA_ZAPATOS);
const IMPULSO_TRAMPOLIN = Math.sqrt(2 * GRAVEDAD * ALTURA_TRAMPOLIN);
const ALTURA_VUELO = 3.5;
const VISTA = 95;            // hasta dónde se prepara el recorrido
let partidasJugadas = 0;     // cada partida alterna entre las dos canciones
const CUENTA = 3;            // segundos de cuenta atrás al reanudar
const TROPIEZO = 8;          // si vuelve a tropezar en este tiempo, pierde
const RODAR = 0.55;          // voltereta al caer de un techo
const BURLA = 2.2;           // segundos de burla de Bana
const INTRO = 4.2;           // el robo de los perros, una vez por sesión
const SALIDA = 1.1;          // la cámara gira hasta la espalda de Homer, una vez por sesión
const ESPERA = 500;          // ms sin botones al perder, para que no cuente un toque de la carrera
const PISTAS = [[3, 'Desliza a los lados para cambiar de carril'], [45, 'Desliza hacia arriba para saltar'], [90, 'Desliza hacia abajo para deslizarte'],
  [135, 'Sube por las rampas amarillas y corre por los techos'], [185, 'Toca dos veces para usar la tabla 67: aguanta un choque']];
const PODER = {
  monster: { nombre: 'Monster', icono: '⚡', color: 0x6dff3b }, empanada: { nombre: 'Pedos voladores', icono: '💨', color: 0xe9a83c }, verity: { nombre: 'VERITY', icono: '🙂', color: 0xffd500 },
  iman: { nombre: 'Desodorante', icono: '🧲', color: 0x1fa7e0 }, zapatos: { nombre: 'Súper zapatos', icono: '👟', color: 0xe0392f },
  doble: { nombre: 'Puntos x2', icono: '✖2', color: 0x8d3fd1 }, tabla: { nombre: 'Tabla', icono: '67', color: 0x2f9d62 },
};
// cuáles salen en el camino (repetidos = más frecuentes)
const SORTEO = ['monster', 'monster', 'empanada', 'empanada', 'iman', 'iman', 'iman', 'doble', 'doble', 'zapatos', 'zapatos', 'tabla', 'verity'];
const $ = id => document.getElementById(id);
const azar = lista => lista[Math.floor(Math.random() * lista.length)];
const quietud = matchMedia('(prefers-reduced-motion: reduce)');
const numero = n => Math.floor(n).toLocaleString('es');
// solo Android vibra; el botón de silencio también la apaga
const vibrar = ms => { if (!estaMudo() && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(ms); };

// ---------- escena ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.prepend(renderer.domElement);
const escena = new THREE.Scene();
const camara = new THREE.PerspectiveCamera(62, 1, 0.1, 120);
camara.position.set(0, 4.2, 6.2);
camara.lookAt(0, 1.2, -6);
const luzCielo = new THREE.HemisphereLight(0xdff1ff, 0x9a6a52, 2.1);
escena.add(luzCielo);
const sol = new THREE.DirectionalLight(0xfff0d2, 2);
sol.position.set(4, 8, 5);
escena.add(sol);
const clima = crearClima(escena, luzCielo, sol);
const post = crearPost(renderer);
function ajustar() {
  renderer.setSize(innerWidth, innerHeight);
  post.ajustar();
  camara.aspect = innerWidth / innerHeight;
  camara.updateProjectionMatrix();
}
addEventListener('resize', ajustar);
ajustar();

let mundo; // se arma cuando ya están los modelos
const efectos = crearEfectos(escena);
const CAMARA = camara.position.clone();
const CAIDA = 0.9;           // segundos entre el choque y la pantalla final

// ---------- la tabla 67 y las letras del reto ----------
function crearDiseno(id) {
  // el globo azul con el 67, acostado bajo los pies
  if (id === 'clasica') return modelo('globo67', { ancho: 1.7, alto: 0.12, largo: 0.95, giro: [-Math.PI / 2, 0, 0], centrado: true });
  const { fondo, borde, tinta } = DISENOS.find(d => d.id === id);
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 0.95), new THREE.MeshLambertMaterial({ color: borde }));
  const cara = letrero('67', 1.54, 0.79, { fondo, color: tinta, tam: 0.8 });
  cara.rotation.x = -Math.PI / 2;
  cara.position.y = 0.056;
  return new THREE.Group().add(base, cara);
}
const disenosHechos = {};
const vestirTabla = () => tabla.clear().add(disenosHechos[metas.diseno] ??= crearDiseno(metas.diseno));
const tablaSuelta = () => modelo('globo67', { ancho: 1.4, alto: 0.7, largo: 0.12, centrado: true });
const letras = {};
function letraSuelta(ch) {
  const base = letras[ch] ??= letrero(ch, 0.9, 0.9, { fondo: '#e0392f', tam: 0.8 });
  const g = new THREE.Group(), cara = base.clone(), atras = base.clone();
  atras.rotation.y = Math.PI;
  g.add(cara, atras);
  return g;
}
let tabla;

// ---------- sombras de los personajes ----------
const sombraDe = (ancho, largo) => { const s = sombra(ancho, largo); escena.add(s); return s; };
const sombraHomer = sombraGuia(1.6, 1.3), sombraBana = sombraDe(1.8, 1.5);
escena.add(sombraHomer);
const sombraPerros = [sombraDe(1, 1.4), sombraDe(1, 1.4)];

// ---------- Bana ----------
const bana = new THREE.Group();
bana.position.set(0, 0, -20);
bana.scale.setScalar(1.2);
escena.add(bana);

// ---------- objetos ----------
const MANO_Z = -20;          // desde donde tira Bana
const OBSTACULOS = {
  // lo que tira Bana: una marca avisa dónde cae
  bajo: () => { const g = new THREE.Group(), i = Math.floor(Math.random() * TIRADOS.length), cosa = TIRADOS[i](); g.add(marca(), cosa); cosa.visible = false; g.userData = { cosa, cafetera: i === 2 }; return g; },
  alto: valla,
  hueco,
  perro: o => { const g = new THREE.Group(), animal = callejero(); animal.rotation.y = o.carril > o.desde ? Math.PI / 2 : -Math.PI / 2; g.add(animal); return g; },
  bloque: () => buseta(Math.floor(Math.random() * 3)),
  largo: o => larga(Math.floor(Math.random() * 3), o.largo),
  movil: o => larga(1, o.largo),
  rampa,
};
const GESTO = 0.6;          // segundos que dura el lanzamiento
let gestoBana = 0;
// vuela de la mano de Bana a su marca mientras la marca va de z=-45 a z=-15
function lanzar(m) {
  const cosa = m.userData.cosa;
  const t = Math.min(1, (m.position.z + 45) / 30);
  if (t >= 0 && !cosa.visible) {
    if (m.userData.cafetera) sonidos.avisoCafetera();
    else sonidos.lanzar();
    gestoBana = GESTO;
    if (Math.random() < 0.12) hablar('Bana', m.userData.cafetera ? 'cafetera' : 'lanzar', { prioridad: 0 });
  }
  cosa.visible = t >= 0;
  if (t < 0) return;
  if (t === 1 && m.userData.cafetera && !m.userData.cayo) { m.userData.cayo = true; sonidos.golpeCafetera(); }
  const falta = 1 - t;
  cosa.position.set((bana.position.x - m.position.x) * falta, 2 * falta + Math.sin(Math.PI * t) * 2.5 + bana.position.y * falta, (bana.position.z - m.position.z) * falta);
  cosa.rotation.x = falta * 12;
}
let objetos = [];
const CRUCE = { perro: [-30, -12], bloque: [-40, -20] }; // [empieza a moverse, termina], en z
function cruzar(o) {
  const [ini, fin] = CRUCE[o.tipo];
  const t = THREE.MathUtils.clamp((o.m.position.z - ini) / (fin - ini), 0, 1);
  o.m.position.x = THREE.MathUtils.lerp(o.desde, o.carril, t) * ANCHO;
  o.senal.position.x = o.carril * ANCHO - o.m.position.x;
  o.senal.visible = t < 1;
  if (o.tipo === 'perro') o.m.children[0].position.y = t > 0 && t < 1 ? Math.abs(Math.sin(t * 22)) * 0.14 : 0;
}
// o: { clase, tipo, carril, d, largo, y }; d es la distancia a la que llega a Homer
function crear(o) {
  const m = o.clase === 'obstaculo' ? OBSTACULOS[o.tipo](o)
    : o.clase === 'chapa' ? chapa()
    : o.clase === 'letra' ? letraSuelta(o.tipo)
    : o.clase === 'ficha' ? PODERES.verity()
    : o.clase === 'trampolin' ? trampolin()
    : o.tipo === 'tabla' ? tablaSuelta() : PODERES[o.tipo]();
  const z = (j.recorrido - o.d) * (o.tipo === 'movil' ? FACTOR_MOVIL : 1);
  m.position.set(o.carril * ANCHO, o.y ?? (o.clase === 'obstaculo' ? 0 : 1.1), z);
  if (SOLIDOS.includes(o.tipo)) {
    const s = sombra(2.5, o.largo + 0.9, true);
    s.position.set(0, 0.05, -o.largo / 2);
    m.add(s);
  } else if (o.tipo !== 'bajo' && o.tipo !== 'hueco') { // lo que se recoge y las vallas; si está sobre un techo la sombra cae en él
    const s = sombra(...(o.tipo === 'alto' ? [2.4, 0.9] : o.clase === 'chapa' ? [0.7, 0.5] : o.clase === 'obstaculo' ? [2.4, 1.8] : [1.1, 0.8]));
    const piso = o.clase !== 'obstaculo' && o.y > TECHO ? TECHO : 0;
    if (!(o.clase === 'chapa' && o.y > 1 && o.y < TECHO + 0.7)) { // las de arcos y rampas van sin sombra
      s.position.y = piso + 0.06 - m.position.y;
      m.add(s);
    }
  }
  if (o.desde !== undefined) { // cambia de carril antes de llegar; una marca avisa adónde va
    m.position.x = o.desde * ANCHO;
    const senal = marca();
    m.add(senal);
    o = { ...o, senal };
  }
  escena.add(m);
  objetos.push({ ...o, m });
}
function quitar(o) { escena.remove(o.m); o.fuera = true; }
const SOLIDOS = ['rampa', 'largo', 'movil'];

// ---------- Homer ----------
const homer = new THREE.Group();
escena.add(homer);
let mezclador, anim = {}, actual;
function animar(nombre) {
  const a = anim[nombre];
  if (!a || a === actual) return;
  a.reset();
  // salto, deslizamiento y caída no corren solos: posar() les pone el instante exacto
  a.timeScale = nombre in POSES ? 0 : 1;
  a.play();
  if (actual) actual.crossFadeTo(a, nombre.startsWith('esquive') ? 0.06 : 0.12, false); // el esquive es corto: entra rápido
  actual = a;
}
// empieza la animación sin mezclarla con la anterior
function ponerAnim(nombre) { actual = null; mezclador.stopAllAction(); animar(nombre); }
// [avance del movimiento 0..1, segundo de la animación]
const POSES = {
  saltar: [[0, 0.36], [0.18, 0.56], [0.5, 0.8], [0.82, 1.02], [1, 1.24]],  // solo el tramo en el aire
  deslizar: [[0, 0.1], [0.18, 0.34], [0.78, 0.62], [1, 1.25]],             // baja rápido y se mantiene abajo
  caer: [[0, 0.2], [1, 1.45]],
  rodar: [[0, 0.75], [1, 1.75]],
  voltereta: [[0, 1.12], [1, 2.15]],
  esquiveIzq: [[0, 0], [1, 0.38]],                                         // hechos en Blender
  esquiveDer: [[0, 0], [1, 0.38]],
};
function posar(nombre, avance) {
  const puntos = POSES[nombre];
  const i = Math.max(1, puntos.findIndex(([a]) => a >= avance));
  const [a0, t0] = puntos[i - 1], [a1, t1] = puntos[i];
  anim[nombre].time = t0 + (t1 - t0) * (avance - a0) / (a1 - a0);
}
// inclinaciones y rebotes que le dan vida al movimiento
function gesticular(dt, volando, enTabla, destino) {
  if (homer.rotation.y > Math.PI * 1.5) homer.rotation.y -= Math.PI * 2; // termina el giro sin devolverse
  const falta = destino - homer.position.x;
  const suave = Math.min(1, dt * 12);
  const costado = enTabla ? 0.8 : 0;
  const ladeo = j.esquive > 0 && !enTabla ? 0.35 : 1; // la animación de esquive ya se inclina sola
  homer.rotation.z += (THREE.MathUtils.clamp(-falta * 0.22, -0.35, 0.35) * ladeo - homer.rotation.z) * suave;
  homer.rotation.y += (costado + THREE.MathUtils.clamp(-falta * 0.25, -0.45, 0.45) * ladeo - homer.rotation.y) * suave;
  homer.rotation.x += ((volando ? -0.6 : 0) - homer.rotation.x) * Math.min(1, dt * 6);
  if (volando) homer.position.y += Math.sin(j.puntos / 110) * 0.16;
  // al saltar se estira y al caer se aplasta un instante
  j.aplaste = Math.max(0, j.aplaste - dt);
  j.estira = Math.max(0, j.estira - dt);
  const [ancho, alto] = deformacion(j.aplaste, j.estira);
  homer.scale.set(ancho, alto, ancho);
}
// el avance lo pone el juego: se anula el desplazamiento horizontal que traiga la animación
const caderas = clip => clip.tracks.find(t => /hips\.position$/i.test(t.name));
// base: [x, z] donde queda la cadera; por defecto, donde empieza la propia animación
function enSitio(clip, base) {
  const t = caderas(clip);
  if (t) {
    const [x, z] = base ?? [t.values[0], t.values[2]];
    for (let i = 0; i < t.values.length; i += 3) { t.values[i] = x; t.values[i + 2] = z; }
  }
  return clip;
}
// solo columna, brazos y cabeza (o todo lo demás): así Bana lanza sin dejar de correr
const parte = (clip, torso) => new THREE.AnimationClip(`${clip.name}-${torso}`, clip.duration,
  clip.tracks.filter(t => /(spine|neck|head|shoulder|arm|hand)/i.test(t.name) === torso));
let mezcladorBana, animBana;
const mezcladoresPerros = [];
// mete el modelo en su grupo, de espaldas a la cámara, y devuelve quien lo anima
function vestir(grupoPersonaje, gltf) {
  contorno(gltf.scene);
  gltf.scene.rotation.y = Math.PI;
  gltf.scene.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  grupoPersonaje.add(gltf.scene);
  return new THREE.AnimationMixer(gltf.scene);
}
async function cargar() {
  const loader = new GLTFLoader();
  await cargarModelos(loader);
  mundo = crearEscenarios(escena);
  tabla = new THREE.Group();
  tabla.visible = false;
  escena.add(tabla);
  const [correr, otros, extra, trucos, esquives, nuevas, villano, tiro, burla, piks, ganda, ...quietos] = await Promise.all(['homer/homer_correr', 'homer/homer_saltar_deslizar', 'homer/homer_extra', 'homer/homer_trucos', 'homer/homer_esquive', 'homer/homer_anim2', 'bana/bana_correr', 'bana/bana_lanzar', 'bana/bana_burla', 'piks/piks_correr', 'ganda/ganda_correr', 'piks/piks_extra', 'ganda/ganda_extra']
    .map(n => loader.loadAsync(`modelos/${n}.glb`)));
  [piks, ganda].forEach((gltf, i) => {
    const m = vestir(perros[i].grupo, gltf);
    const accion = (lista, patron) => m.clipAction(lista.find(c => patron.test(c.name)));
    perros[i].acciones = {
      correr: m.clipAction(gltf.animations[0]), reposo: accion(quietos[i].animations, /idle/i), cola: accion(quietos[i].animations, /wag/i),
    };
    perros[i].acciones.correr.play();
    perros[i].modelo = gltf.scene;
    mezcladoresPerros.push(m);
  });
  mezcladorBana = vestir(bana, villano);
  const carrera = enSitio(villano.animations[0]);
  animBana = {
    piernas: mezcladorBana.clipAction(parte(carrera, false)),
    torso: mezcladorBana.clipAction(parte(carrera, true)),
    lanzar: mezcladorBana.clipAction(parte(tiro.animations[0], true)),
    burla: mezcladorBana.clipAction(parte(burla.animations[0], true)),     // sin dejar de correr
    burlaCuerpo: mezcladorBana.clipAction(enSitio(burla.animations[0])), // parado, de frente
  };
  for (const a of Object.values(animBana)) a.play();
  animBana.lanzar.timeScale = 0;
  animBana.lanzar.weight = 0;
  animBana.burla.weight = 0;
  animBana.burlaCuerpo.weight = 0;
  animBana.burla.timeScale = 0;
  mezclador = vestir(homer, correr);
  const { values } = caderas(correr.animations[0]);
  const base = [values[0], values[2]]; // todas parten del mismo punto que la carrera
  const clip = (lista, patron) => mezclador.clipAction(enSitio(lista.find(c => patron.test(c.name)), base));
  // retocadas en Blender (homer_anim2, mismos tiempos); para volver a las de Meshy, pon RETOCADAS en false
  const RETOCADAS = true;
  const de = (lista, patron, nombre) => RETOCADAS ? clip(nuevas.animations, new RegExp(`^h2_${nombre}$`, 'i')) : clip(lista, patron);
  anim = {
    correr: de(correr.animations, /running/i, 'correr'), saltar: de(otros.animations, /jump/i, 'saltar'), deslizar: de(otros.animations, /slide/i, 'deslizar'),
    caer: de(extra.animations, /knock/i, 'caer'), reposo: clip(extra.animations, /idle/i), celebrar: de(extra.animations, /victory/i, 'celebrar'),
    rodar: de(trucos.animations, /roll/i, 'rodar'), voltereta: de(trucos.animations, /backflip/i, 'voltereta'),
    esquiveIzq: clip(esquives.animations, /esquive_izq/i), esquiveDer: clip(esquives.animations, /esquive_der/i),
  };
  animar('reposo');
}

// ---------- Bana en carrera ----------
// altura de lo que haya bajo un punto de la pista
function techoEn(x, z) {
  let alto = 0;
  for (const o of objetos) {
    if (!SOLIDOS.includes(o.tipo) || Math.abs(o.m.position.x - x) > 1.1) continue;
    const frente = o.m.position.z - z;
    if (frente < -0.5 || frente - o.largo > 0.5) continue;
    alto = Math.max(alto, o.tipo === 'rampa' ? TECHO * Math.min(1, Math.max(0, frente / o.largo)) : TECHO);
  }
  return alto;
}
function moverBana(dt) {
  gestoBana = Math.max(0, gestoBana - dt);
  const p = 1 - gestoBana / GESTO;
  const peso = gestoBana > 0 ? Math.min(1, p * 5, (1 - p) * 5) : 0;
  animBana.lanzar.time = 3.05 + 0.6 * p; // el tramo de la animación donde suelta el objeto
  animBana.lanzar.weight = peso;
  j.burla = Math.max(0, j.burla - dt);
  const b = 1 - j.burla / BURLA;
  const pesoBurla = j.burla > 0 ? Math.min(1, b * 6, (1 - b) * 6) : 0;
  animBana.burla.time = 1.2 + b * BURLA;
  animBana.burla.weight = pesoBurla;
  animBana.torso.weight = Math.max(0, 1 - peso - pesoBurla);
  const hablando = !$('bana').hidden && $('bana').textContent.startsWith('Bana');
  const destino = Math.sin(j.puntos / j.multiplicador / 900) * ANCHO;
  bana.rotation.z = THREE.MathUtils.clamp((bana.position.x - destino) * 0.4, -0.25, 0.25);
  bana.rotation.y += ((hablando ? 0.9 : 0) - bana.rotation.y) * Math.min(1, dt * 5);
  bana.position.x = destino;
  const cerca = MANO_Z + (j.jefe ? (FICHAS_JEFE - j.jefe.faltan) * 2.3 : 0); // cada carita lo acerca
  bana.position.z += (cerca - bana.position.z) * Math.min(1, dt * 3);
  bana.position.y += (techoEn(destino, bana.position.z) - bana.position.y) * Math.min(1, dt * 9); // Bana brinca por encima
}

// parado y burlándose de frente, o corriendo
function banaBurla() {
  for (const n of ['piernas', 'torso', 'lanzar', 'burla']) animBana[n].weight = 0;
  animBana.burlaCuerpo.weight = 1;
  animBana.burlaCuerpo.time = 1;
  bana.rotation.set(0, Math.PI, 0);
}
function banaCorre() {
  for (const n of ['lanzar', 'burla', 'burlaCuerpo']) animBana[n].weight = 0;
  animBana.piernas.weight = animBana.torso.weight = 1;
  bana.rotation.set(0, 0, 0);
}
function perrosHacen(nombre) {
  for (const { acciones, modelo: cuerpo } of perros) {
    // las animaciones quietas del catálogo miran al lado contrario que la carrera
    cuerpo.rotation.y = nombre === 'correr' ? Math.PI : 0;
    for (const a of Object.values(acciones)) a.stop();
    acciones[nombre].reset().play();
  }
}

// ---------- presentación ----------
// Bana se burla, se lleva a los perros y huye
function presentar(dt) {
  j.intro -= dt;
  const t = INTRO - j.intro;
  const huida = THREE.MathUtils.clamp((t - 1.9) / 1.9, 0, 1);
  if (huida > 0 && animBana.burlaCuerpo.weight > 0) { banaCorre(); perrosHacen('correr'); sonidos.ladrido(); }
  homer.position.x = -1.7; // a un lado para que se vea el robo
  bana.position.set(0.5, 0, THREE.MathUtils.lerp(-5.5, MANO_Z, huida));
  for (const p of perros) {
    p.grupo.visible = huida < 1;
    p.grupo.position.set(0.5 + p.lado * THREE.MathUtils.lerp(1.2, 0.5, huida), 0, THREE.MathUtils.lerp(-4, MANO_Z + 1, huida));
    p.grupo.rotation.set(0, huida > 0 ? 0 : Math.PI, 0);
    p.grupo.scale.setScalar(2 * (1 - 0.6 * huida));
  }
  if (j.intro <= 0) terminarIntro();
}
function terminarIntro() {
  j.intro = 0;
  homer.position.x = 0;
  banaCorre();
  perrosHacen('correr');
  bana.position.set(0, 0, MANO_Z);
  for (const p of perros) { p.grupo.visible = false; p.grupo.rotation.set(0, 0, 0); p.grupo.scale.setScalar(2); p.grupo.position.set(p.lado * 1.05, 0, 1); }
  $('bana').hidden = true;
  callarVoz();
  hablar('Homer', 'empezar', { prioridad: 2 });
  if (j.salida > 0) salir(0);
}
function salir(dt) {
  j.salida = Math.max(0, j.salida - dt);
  const t = THREE.MathUtils.smoothstep(1 - j.salida / SALIDA, 0, 1);
  const giro = Math.PI * (1 - t);
  camara.position.set(Math.sin(giro) * CAMARA.z, THREE.MathUtils.lerp(2, CAMARA.y, t), Math.cos(giro) * CAMARA.z);
  camara.lookAt(0, THREE.MathUtils.lerp(0.9, 1.2, t), THREE.MathUtils.lerp(0, -6, t));
  homer.rotation.y = Math.PI * (1 - THREE.MathUtils.smoothstep(t, 0.35, 0.9));
  animar(t < 0.55 ? 'reposo' : 'correr');
  if (j.salida <= 0) encuadrar(false);
}

// ---------- Piks y Ganda ----------
// Piks se rescata al pasar el nivel 1 y Ganda al pasar el 2; acompañan a Homer sin chocar
const perros = [
  { nombre: 'Piks', desdeNivel: 2, lado: -1, grupo: new THREE.Group() },
  { nombre: 'Ganda', desdeNivel: 3, lado: 1, grupo: new THREE.Group() },
];
for (const p of perros) { p.grupo.visible = false; p.grupo.scale.setScalar(2); escena.add(p.grupo); }
function seguir(dt) {
  const apretados = homer.position.y > 1 ? 0.55 : 1.05; // en los techos van más juntos
  for (const { grupo: g, lado } of perros) {
    g.position.x += (homer.position.x + lado * apretados - g.position.x) * Math.min(1, dt * 8);
    const subida = homer.position.y - g.position.y;
    g.position.y += subida * Math.min(1, dt * 11);
    g.rotation.x = THREE.MathUtils.clamp(subida * 0.7, -0.5, 0.5);
    g.rotation.z = homer.rotation.z * 0.6;
  }
}

// ---------- progreso guardado ----------
let j = null;
let record = Number(localStorage.getItem('homer.record')) || 0;
let chapasTotal = Number(localStorage.getItem('homer.chapas')) || 0;
let mejoras = leerMejoras(localStorage.getItem('homer.mejoras'));
let metas = leerMetas(localStorage.getItem('homer.metas'));
function guardar() {
  localStorage.setItem('homer.record', record);
  localStorage.setItem('homer.chapas', chapasTotal);
  localStorage.setItem('homer.mejoras', JSON.stringify(mejoras));
  localStorage.setItem('homer.metas', JSON.stringify(metas));
}
// mensaje arriba de la pista (avisos y frases de Bana)
function aviso(texto, segundos = 3) {
  $('bana').textContent = texto;
  $('bana').hidden = false;
  j.frase = segundos;
}
// alguien dice algo propio de ese momento. globo: escribirlo arriba de la pista
function hablar(quien, momento, { prioridad = 1, globo = false, nota = '', segundos = 3 } = {}) {
  const [texto] = azar(VOCES[quien][momento]);
  if (!decir(texto, prioridad)) return false;
  if (globo) aviso(`${quien}: ${texto}${nota}`, segundos);
  return true;
}
// una frase detrás de otra, solo si la partida sigue siendo la misma
function luego(segundos, partida, accion) { setTimeout(() => { if (j === partida && !j?.pausa) accion(); }, segundos * 1000); }
function premiar(motivo) {
  const caja = abrirCaja();
  chapasTotal += caja.chapas;
  metas.tablas += caja.tablas;
  guardar();
  const premio = [caja.chapas && `${caja.chapas} chapas`, caja.tablas && `${caja.tablas} tabla${caja.tablas > 1 ? 's' : ''} 67`].filter(Boolean).join(' y ');
  aviso(`${motivo} Caja sorpresa: ${premio}`, 4);
  sonidos.mision();
}
function sumar(id, cantidad) {
  if (avanzarEvento(metas, id, cantidad)) { guardar(); aviso('¡Evento semanal cumplido! Cobra el premio en Misiones'); sonidos.mision(); }
  const { cumplidas, completo } = avanzar(metas, id, cantidad);
  if (!cumplidas.length) return;
  guardar();
  if (completo) premiar(`¡Multiplicador x${multiplicador(metas)}!`);
  else { aviso(`Misión cumplida: ${cumplidas[0]}`); sonidos.mision(); }
}

function ganarLogro(id) {
  const logro = lograr(metas, id);
  if (!logro) return;
  chapasTotal += logro.premio;
  guardar();
  if (j) { aviso(`🏅 Logro: ${logro.nombre} (+${logro.premio} chapas)`, 3); sonidos.mision(); }
}

// ---------- pantallas ----------
// en el menú Homer mira a la cámara; jugando, la cámara va detrás
function encuadrar(menu) {
  camara.fov = 62;
  camara.updateProjectionMatrix();
  homer.rotation.set(0, menu ? Math.PI : 0, 0);
  homer.scale.set(1, 1, 1);
  anim.correr.timeScale = 1;
  if (menu) { camara.position.set(0, 1.9, 4.8); camara.lookAt(0, 0.75, 0); }
  else { camara.position.copy(CAMARA); camara.lookAt(0, 1.2, -6); }
}
function despejar() {
  objetos.forEach(quitar); objetos = [];
  homer.position.set(0, 0, 0);
  bana.position.set(0, 0, MANO_Z);
  bana.rotation.set(0, 0, 0);
  bana.visible = true;
  gestoBana = 0;
  banaCorre();
  perrosHacen('correr');
  tabla.visible = false;
  for (const id of ['cuenta', 'peligro']) $(id).hidden = true;
  mundo.mostrar(1);
  efectos.limpiar();
  for (const p of perros) { p.grupo.visible = false; p.grupo.rotation.set(0, 0, 0); p.grupo.scale.setScalar(2); p.grupo.position.set(p.lado * 1.05, 0, 1); }
}
const BOTON = { inicio: 'Jugar', pausa: 'Continuar', fin: 'Jugar otra vez', victoria: 'Jugar otra vez' };
// modo: 'inicio', 'pausa', 'revivir', 'fin', 'victoria', 'tienda', 'misiones' o 'perfil'
let espera;
function pantalla(modo, titulo, lineas = []) {
  clearTimeout(espera);
  $('botones').inert = modo === 'revivir' || modo === 'fin';
  if ($('botones').inert) espera = setTimeout(() => { $('botones').inert = false; }, ESPERA);
  $('pantalla').dataset.modo = modo;
  $('pantalla').hidden = false;
  $('pantalla').scrollTop = 0; // cada pantalla empieza arriba, no donde quedó la anterior
  $('titulo').textContent = titulo;
  $('texto').replaceChildren(...lineas.map(t => Object.assign(document.createElement('span'), { textContent: t })));
  $('jugar').textContent = modo === 'revivir' ? `Revivir (${costoRevivir(j.revividas)} chapas)` : BOTON[modo] ?? '';
  $('jugar').hidden = !(modo === 'revivir' || modo in BOTON);
  for (const id of ['abrirTienda', 'abrirMisiones', 'abrirPerfil']) $(id).hidden = !['inicio', 'fin', 'victoria'].includes(modo);
  $('menu').hidden = modo === 'inicio';
  $('otra').hidden = modo !== 'revivir';
  $('menu').textContent = { pausa: 'Salir al menú', tienda: 'Volver', misiones: 'Volver', perfil: 'Volver', revivir: 'Terminar' }[modo] ?? 'Menú';
  $('marcador').hidden = ['inicio', 'tienda', 'misiones', 'perfil', 'victoria'].includes(modo);
  $('lista').hidden = !['tienda', 'misiones', 'perfil', 'pausa', 'fin'].includes(modo);
  $('tabla').hidden = true;
}
const saldo = () => `Chapas: ${numero(chapasTotal)}`;
function irAlMenu() {
  musica('menu');
  metas = leerMetas(JSON.stringify(metas)); // por si cambió el día
  despejar();
  encuadrar(true);
  ponerAnim('reposo');
  const diario = cobrarDiario(metas);
  if (diario) { chapasTotal += diario.chapas; guardar(); sonidos.mision(); }
  pantalla('inicio', 'Homer en busca del retro', [
    'Bana se robó a Piks y Ganda.',
    ...(diario ? [`🎁 Premio del día ${diario.racha} de ${DIARIO.length}: ${diario.chapas} chapas${diario.extra ? ', una tabla 67 y una ventaja' : ''}`] : []),
    'Desliza el dedo (o usa las flechas). Toca dos veces (o la tecla E) para usar la tabla 67.',
    ...(!metas.evento.cobrado && metas.evento.progreso >= eventoDe(metas.evento.semana).meta ? ['🎯 Evento semanal cumplido: cobra el premio en Misiones'] : []),
    `Récord: ${numero(record)} · ${saldo()} · x${multiplicador(metas)}`,
    `Versión ${VERSION}`,
  ]);
}
function elemento(titulo, detalle, boton) {
  const li = document.createElement('li'), datos = document.createElement('div');
  datos.append(Object.assign(document.createElement('strong'), { textContent: titulo }), Object.assign(document.createElement('small'), { textContent: detalle }));
  li.append(datos);
  if (boton) li.append(boton);
  return li;
}
function tarjetaEvento() {
  const { semana, progreso, cobrado } = metas.evento, reto = eventoDe(semana);
  let boton;
  if (!cobrado && progreso >= reto.meta) {
    boton = Object.assign(document.createElement('button'), { type: 'button', textContent: `Cobrar ${reto.premio}` });
    boton.setAttribute('aria-label', `Cobrar ${reto.premio} chapas del evento semanal`);
    boton.addEventListener('click', () => {
      chapasTotal += cobrarEvento(metas);
      guardar(); activar(); sonidos.mision();
      $('lista').replaceChildren(...listaMisiones());
    });
  }
  return elemento(`Evento semanal: ${reto.nombre}`, cobrado ? 'Premio cobrado. El lunes hay otro reto.'
    : `${reto.texto}: ${numero(progreso)} de ${numero(reto.meta)}. Premio: ${reto.premio} chapas. Cóbralo antes del lunes.`, boton);
}
function misionesEnCurso() {
  return conjunto(metas.conjunto).map((m, i) => {
    const hecho = metas.progreso[i];
    const li = elemento(`${hecho >= m.meta ? '✔ ' : ''}${m.texto(m.meta)}`, `${numero(hecho)} de ${numero(m.meta)}`);
    li.firstChild.append(Object.assign(document.createElement('progress'), { max: m.meta, value: hecho, ariaLabel: m.texto(m.meta) }));
    return li;
  });
}
function listaMisiones() {
  const palabra = palabraDe(metas.reto.fecha), n = metas.reto.letras;
  return [
    tarjetaEvento(),
    ...misionesEnCurso(),
    elemento(`Reto de hoy: ${[...palabra].map((c, i) => (i < n ? c : '_')).join(' ')}`,
      n >= palabra.length ? 'Completado. Vuelve mañana.' : `Recoge las letras de ${palabra} y gana una caja sorpresa.`),
    ...LOGROS.map(l => elemento(`${metas.logros.includes(l.id) ? '🏅 ' : '🔒 '}${l.nombre}`, `${l.detalle} · ${l.premio} chapas`)),
  ];
}
function abrirMisiones() {
  musica('menu');
  despejar();
  encuadrar(true);
  ponerAnim('reposo');
  pantalla('misiones', 'Misiones', [`Multiplicador x${multiplicador(metas)}. Cumple las tres para subirlo.`]);
  $('lista').replaceChildren(...listaMisiones());
}
function abrirPerfil() {
  musica('menu');
  despejar();
  encuadrar(true);
  ponerAnim('reposo');
  const s = metas.estadisticas;
  pantalla('perfil', 'Perfil', ['Partidas, metros y chapas se cuentan desde la versión 5.']);
  $('lista').replaceChildren(...[
    ['Récord', numero(record)], ['Partidas jugadas', numero(s.partidas)], ['Metros recorridos', numero(s.metros)],
    ['Carrera más larga', `${numero(s.mejorMetros)} m`], ['Chapas recogidas', numero(s.chapas)],
    ['Logros', `${metas.logros.length} de ${LOGROS.length}`], ['Grupos de misiones cumplidos', numero(metas.conjunto)],
    ['Diseños de tabla', `${metas.disenos.length} de ${DISENOS.length}`], ['Racha del premio diario', `${metas.diario.racha} de ${DIARIO.length}`],
  ].map(([titulo, valor]) => elemento(titulo, valor)));
}
function botonCompra(texto, etiqueta, activo, comprarAlgo) {
  const boton = Object.assign(document.createElement('button'), { type: 'button', textContent: texto, disabled: !activo });
  boton.setAttribute('aria-label', etiqueta);
  boton.addEventListener('click', () => {
    if (!comprarAlgo()) return;
    guardar(); activar(); sonidos.chapa();
    pintarTienda();
  });
  return boton;
}
function pintarTienda() {
  $('texto').firstChild.textContent = saldo();
  const poderes = Object.entries(MEJORAS).map(([id, m]) => {
    const nivel = mejoras[id], precio = PRECIOS[nivel];
    return elemento(`${m.nombre} ${'★'.repeat(nivel)}${'☆'.repeat(PRECIOS.length - nivel)}`,
      `${m.detalle}: ${duracionDe(id, mejoras)} s${precio ? ` → ${duracionDe(id, mejoras) + m.extra} s` : ''}`,
      botonCompra(precio ? `${precio} chapas` : 'Al máximo', precio ? `Mejorar ${m.nombre} por ${precio} chapas` : `${m.nombre} al máximo`,
        precio && chapasTotal >= precio, () => {
          const compra = comprar(chapasTotal, mejoras, id);
          if (compra) ({ chapas: chapasTotal, niveles: mejoras } = compra);
          return compra;
        }));
  });
  const extra = elemento(`Tabla 67 (tienes ${metas.tablas})`, `Aguanta un choque durante ${DURA_TABLA} s`,
    botonCompra(`${PRECIO_TABLA} chapas`, `Comprar una tabla 67 por ${PRECIO_TABLA} chapas`, chapasTotal >= PRECIO_TABLA, () => {
      if (chapasTotal < PRECIO_TABLA) return false;
      chapasTotal -= PRECIO_TABLA;
      metas.tablas++;
      return true;
    }));
  const ventaja = elemento(`Ventaja de salida (tienes ${metas.ventajas})`, `Empiezas volando a toda velocidad ${VENTAJA} s`,
    botonCompra(`${PRECIO_VENTAJA} chapas`, `Comprar una ventaja de salida por ${PRECIO_VENTAJA} chapas`, chapasTotal >= PRECIO_VENTAJA, () => {
      if (chapasTotal < PRECIO_VENTAJA) return false;
      chapasTotal -= PRECIO_VENTAJA;
      metas.ventajas++;
      return true;
    }));
  const disenos = DISENOS.map(({ id, nombre, precio, fondo, borde, tinta }) => {
    const tengo = metas.disenos.includes(id), enUso = metas.diseno === id;
    const li = elemento(`Tabla ${nombre}`, 'Solo cambia cómo se ve',
      botonCompra(enUso ? 'En uso' : tengo ? 'Usar' : `${precio} chapas`,
        enUso ? `Diseño ${nombre} en uso` : tengo ? `Usar el diseño ${nombre}` : `Comprar el diseño ${nombre} por ${precio} chapas`,
        !enUso && (tengo || chapasTotal >= precio), () => {
          const nuevo = elegirDiseno(metas, chapasTotal, id);
          if (nuevo === null) return false;
          chapasTotal = nuevo;
          return true;
        }));
    const muestra = Object.assign(document.createElement('b'), { className: 'muestra', textContent: '67', ariaHidden: 'true' });
    Object.assign(muestra.style, { background: fondo, borderColor: borde, color: tinta });
    li.prepend(muestra);
    return li;
  });
  $('lista').replaceChildren(extra, ventaja, ...poderes, ...disenos);
}
function abrirTienda() {
  musica('menu');
  despejar();
  encuadrar(true);
  ponerAnim('reposo');
  pantalla('tienda', 'Tienda', [saldo()]);
  pintarTienda();
}

// ---------- partida ----------
function botonTabla() {
  $('tabla').textContent = `67 ×${metas.tablas}`;
  $('tabla').setAttribute('aria-label', `Usar tabla 67, quedan ${metas.tablas}`);
  $('tabla').disabled = metas.tablas < 1;
}
function mostrarJuego() {
  $('pantalla').hidden = true;
  $('marcador').hidden = false;
  $('pausa').hidden = false;
  $('tabla').hidden = false;
  botonTabla();
}
// solo se ofrece en los primeros segundos de la partida
function botonVentaja() {
  const sale = !!j && j.recorrido < 90 && !j.aventajado && metas.ventajas > 0 && j.muerto === undefined && !j.pausa;
  if ($('ventaja').hidden === sale) {
    $('ventaja').hidden = !sale;
    $('ventaja').textContent = `🚀 Ventaja ×${metas.ventajas}`;
  }
}
function usarVentaja() {
  if (!j || j.pausa || j.muerto !== undefined || j.cuenta > 0 || j.intro > 0 || j.salida > 0 || j.aventajado || metas.ventajas < 1 || j.recorrido >= 90) return;
  metas.ventajas--;
  j.aventajado = true;
  guardar();
  j.poder.monster = j.poder.empanada = VENTAJA;
  for (const o of objetos) if (o.clase === 'chapa') quitar(o);
  rutaAerea(VENTAJA, j.velocidad * 1.5);
  sonidos.poder();
  hablar('Homer', 'monster', { prioridad: 2 });
  botonVentaja();
}
let introVista = false;
function empezar() {
  despejar();
  encuadrar(false);
  vestirTabla();
  j = {
    puntos: 0, recorrido: 0, siguiente: CALMA, tramos: 0, chapas: 0, gastadas: 0, carril: 0, antes: 0, rebote: 0, esquive: 0,
    y: 0, vy: 0, enSuelo: true, aire: 0, pideSalto: 0, desliz: 0, poder: {}, gracia: 0, aplaste: 0, estira: 0, sacude: 0, deAlto: false, pedo: 0, techo: 0, polvo: 0, rodar: 0, rueda: false, voltea: false, burla: 0,
    intro: introVista || quietud.matches ? 0 : INTRO, salida: introVista || quietud.matches ? 0 : SALIDA, jefe: null, velocidad: 14, estela: 0, congela: 0, lento: 0, combo: 0, tiempoCombo: 0, racha: 0, tiempoRacha: 0, batido: false, marca: record, tropiezo: 0, cambio: 0, cuenta: 0, ultimo: '', duros: 0, alto: 0,
    frase: 5, nivel: 1, multiplicador: multiplicador(metas), revividas: 0,
    pista: localStorage.getItem('homer.tutorial') ? PISTAS.length : 0,
  };
  $('bana').hidden = true;
  introVista = true;
  j.cancion = partidasJugadas++ % 2 ? 'partida2' : 'partida1';
  musica(j.cancion); // dentro del toque: el iPhone solo deja arrancar una canción así
  callarVoz(); // la frase del choque no debe tapar la de salida
  for (const o of calentamiento()) crear(o);
  mostrarJuego();
  ponerAnim(j.salida > 0 ? 'reposo' : 'correr');
  if (j.intro > 0) {
    banaBurla();
    perrosHacen('reposo');
    hablar('Bana', 'intro', { prioridad: 3, globo: true, nota: ' (toca para saltar)', segundos: 2.2 });
    const partida = j;
    luego(2.1, partida, () => { if (partida.intro > 0) hablar('Homer', 'intro', { prioridad: 3, globo: true, segundos: 2.2 }); });
    presentar(0);
  }
  else {
    if (j.salida > 0) salir(0);
    hablar('Homer', 'empezar', { prioridad: 2 });
  }
  anunciar(NIVELES[0], 'lugar');
}
// cierra la partida guardando récord y chapas recogidas
function cerrar() {
  record = Math.max(record, Math.floor(j.puntos));
  chapasTotal += j.chapas;
  anotarPartida(metas, { metros: j.recorrido, chapas: j.chapas + j.gastadas });
  j = null;
  guardar();
  $('bana').hidden = true;
  $('pausa').hidden = true;
  $('tabla').hidden = true;
  $('ventaja').hidden = true;
  pintarPoderes();
}
// Homer y los perros celebran de frente
function celebrar() {
  sonidos.victoria();
  objetos.forEach(quitar); objetos = [];
  encuadrar(true);
  homer.position.set(0, 0, 0);
  tabla.visible = false;
  bana.visible = false;
  for (const p of perros) { p.grupo.position.set(p.lado * 0.85, 0, 0.5); p.grupo.rotation.set(0, Math.PI, 0); }
  ponerAnim('celebrar');
  perrosHacen('cola');
}
function terminar(gano) {
  const puntos = j.puntos, recogidas = j.chapas, marca = j.marca, metros = j.recorrido, nuevo = marca > 0 && puntos > marca;
  cerrar();
  ganarLogro('partida');
  if (gano) ganarLogro('bana');
  musica(null);
  camara.position.copy(CAMARA);
  efectos.limpiar();
  if (gano) celebrar();
  if (gano) { // primero se rinde Bana, luego celebra Homer
    callarVoz();
    hablar('Bana', 'atrapado', { prioridad: 4 });
    setTimeout(() => { if (!j) decir(VOCES.Homer.victoria[0][0], 5); }, 3300);
  }
  $('anuncio').className = 'capa'; // que no quede un letrero de la carrera encima
  if (gano || nuevo) confeti(90);
  pantalla(gano ? 'victoria' : 'fin', gano ? '¡Alcanzaste a Bana!' : '¡Chocaste!', [
    ...(gano ? ['Piks y Ganda vuelven a casa.', ...(nuevo ? ['🏆 ¡Nuevo récord!'] : [])] : loQueFalto(puntos, marca, metros)),
    `Puntos: ${numero(puntos)}`,
    `Récord: ${numero(record)}`,
    `Recogiste ${recogidas} · ${saldo()}`,
  ]);
  if (!gano) $('lista').replaceChildren(...misionesEnCurso());
}
function pausar(si) {
  if (!j || j.muerto !== undefined || !!j.pausa === si) return;
  j.pausa = si;
  callar(si);
  if (si) callarVoz();
  if (si) {
    $('ventaja').hidden = true;
    pantalla('pausa', 'Pausa');
    $('lista').replaceChildren(...listaMisiones());
  } else {
    mostrarJuego();
    j.cuenta = CUENTA;
    contar(0);
  }
  $('pausa').hidden = si;
}
function usarTabla() {
  if (!j || j.pausa || j.muerto !== undefined || j.poder.tabla > 0 || metas.tablas < 1) return;
  metas.tablas--;
  j.poder.tabla = DURA_TABLA;
  guardar();
  botonTabla();
  sonidos.poder();
}
function destello() {
  $('golpe').classList.remove('activo');
  void $('golpe').offsetWidth; // reinicia el destello
  $('golpe').classList.add('activo');
}
function chocar() {
  j.muerto = CAIDA;
  j.congela = 0.13; // el instante del golpe se queda quieto
  j.lento = 0;
  musica(null);
  callarVoz();
  hablar(azar(['Bana', 'Homer']), 'choque', { prioridad: 4 });
  homer.rotation.set(0, 0, 0);
  homer.scale.set(1, 1, 1);
  tabla.visible = false;
  banaBurla();
  animar('caer');
  posar('caer', 0);
  sonidos.choque();
  vibrar(220);
  efectos.soltar(0xffffff, homer.position.x, homer.position.y + 1, 0, { n: 24, fuerza: 2, tam: 0.16, vida: 0.7 });
  destello();
  pintarPoderes();
  $('tabla').hidden = true;
  $('ventaja').hidden = true;
}
// golpe contra `o`: la tabla 67 lo aguanta; sin ella, se acaba
function golpe(o) {
  if (!(j.poder.tabla > 0)) { chocar(); return true; }
  j.poder.tabla = 0;
  j.congela = 0.09;
  j.gracia = 1.5;
  j.tropiezo = 0;
  vibrar(90);
  j.sacude = 0.22;
  quitar(o);
  sonidos.choque();
  efectos.soltar(PODER.tabla.color, homer.position.x, homer.position.y + 0.5, 0, { n: 20, fuerza: 2, tam: 0.15, vida: 0.7 });
  aviso('¡La tabla 67 te salvó!', 2);
  ganarLogro('salvado');
  return false;
}
// Homer cae de espaldas y la cámara tiembla
function caer(dt) {
  j.muerto -= dt;
  const t = 1 - Math.max(0, j.muerto) / CAIDA;
  posar('caer', t);
  homer.position.y = Math.max(0, homer.position.y - dt * 8);
  homer.position.z += (0.8 - homer.position.z) * Math.min(1, dt * 9); // rebota hacia atrás para no quedar metido en el obstáculo
  const fuerza = quietud.matches ? 0 : 0.35 * Math.max(0, 1 - t * 2);
  camara.rotation.z *= 1 - Math.min(1, dt * 9); // endereza si chocó a medio cambio de carril
  j.alto = alturaCamara(j.alto, homer.position.y, dt); // baja con Homer, sin saltar a la altura de la calle
  camara.position.set(homer.position.x * 0.5 + (Math.random() - 0.5) * fuerza, CAMARA.y + j.alto + (Math.random() - 0.5) * fuerza, CAMARA.z);
  if (j.muerto > 0) return;
  const costo = costoRevivir(j.revividas);
  if (chapasTotal + j.chapas < costo) return terminar(false);
  j.esperando = true;
  $('pausa').hidden = true;
  $('bana').hidden = true;
  pantalla('revivir', '¡Chocaste!', [`Puntos: ${numero(j.puntos)}`, `Tienes ${numero(chapasTotal + j.chapas)} chapas`]);
}
function revivir() {
  const costo = costoRevivir(j.revividas);
  if (chapasTotal + j.chapas < costo) return;
  chapasTotal -= costo;
  if (chapasTotal < 0) { j.gastadas -= chapasTotal; j.chapas += chapasTotal; chapasTotal = 0; }
  guardar();
  for (const o of objetos) if (o.clase === 'obstaculo' && o.d < j.recorrido + 40) quitar(o);
  objetos = objetos.filter(o => !o.fuera);
  Object.assign(j, { revividas: j.revividas + 1, muerto: undefined, esperando: false, gracia: 2.5, aplaste: 0, estira: 0, sacude: 0, deAlto: false, alto: 0, y: 0, vy: 0, enSuelo: true, desliz: 0, pideSalto: 0, tropiezo: 0, cuenta: CUENTA });
  homer.position.set(j.carril * ANCHO, 0, 0);
  camara.position.set(homer.position.x * 0.5, CAMARA.y, CAMARA.z);
  mostrarJuego();
  ponerAnim('correr');
  callarVoz();
  hablar('Homer', 'revivir', { prioridad: 3 });
  banaCorre();
  homer.rotation.set(0, 0, 0);
  contar(0);
}
function contar(dt) {
  j.cuenta -= dt;
  const n = Math.ceil(j.cuenta);
  $('cuenta').hidden = n <= 0;
  if (n > 0 && $('cuenta').textContent !== String(n)) { $('cuenta').textContent = n; sonidos.chapa(); }
}
// tropezar de costado: Bana aprovecha y tira algo; otro tropiezo seguido ya es choque
function tropezar() {
  j.tropiezo = TROPIEZO;
  j.burla = BURLA;
  j.congela = 0.07;
  j.sacude = 0.22;
  sonidos.tropiezo();
  destello();
  vibrar(90);
  aviso('¡Cuidado! Otro tropiezo y pierdes', 2.5);
  hablar(azar(['Bana', 'Homer']), 'tropiezo', { prioridad: 3 });
  const d = j.recorrido + 44;
  if (!objetos.some(o => o.clase === 'obstaculo' && o.carril === j.carril && d > o.d - 14 && d < o.d + (o.largo || 0) + 14))
    crear({ clase: 'obstaculo', tipo: 'bajo', carril: j.carril, d, largo: 0 });
}
// premio por quitarse en el último momento
function raspar() {
  j.combo = j.tiempoCombo > 0 ? j.combo + 1 : 1;
  j.tiempoCombo = COMBO;
  if (j.combo >= 5) ganarLogro('combo');
  const premio = premioRaspando(j.combo, j.multiplicador);
  j.puntos += premio;
  j.cambio = 0;
  if (!quietud.matches) j.lento = 0.3;
  const cartel = $('premio');
  cartel.textContent = `¡Raspando${j.combo > 1 ? ` x${j.combo}` : ''}! +${numero(premio)}`;
  cartel.classList.remove('activo');
  void cartel.offsetWidth;
  cartel.classList.add('activo');
  saltar('puntos');
  sonidos.lanzar();
  if (Math.random() < 0.5) hablar('Homer', 'raspando', { prioridad: 1 });
}

function mover(dir) {
  if (!j || j.pausa || j.muerto !== undefined || j.cuenta > 0) return;
  if (j.intro > 0) return terminarIntro();
  if (j.salida > 0) return;
  if (dir === 'izq' || dir === 'der') {
    const nuevo = Math.min(1, Math.max(-1, j.carril + (dir === 'izq' ? -1 : 1)));
    if (nuevo === j.carril) return;
    j.antes = j.carril;
    j.carril = nuevo;
    j.cambio = 0.3;
    j.esquive = ESQUIVE;
    sonidos.carril();
    if (j.enSuelo) efectos.soltar(0xfff3b0, homer.position.x, j.y + 0.15, 0.1, { n: 6, fuerza: 0.9, tam: 0.045, vida: 0.25, haciaAtras: 2 });
  }
  if (j.poder.empanada > 0) return;
  if (dir === 'arriba') j.pideSalto = 0.18; // si falta un pelín para aterrizar, salta al tocar el piso
  if (dir === 'abajo') {
    if (!j.enSuelo) j.vy = -16; // baja de golpe
    j.desliz = DESLIZ;
    j.rueda = Math.random() < 0.5; // a veces rueda en vez de deslizarse
    j.rodar = 0;
    j.pideSalto = 0;
    sonidos.desliz();
    sumar('deslizar', 1);
    animar('deslizar');
    posar('deslizar', 0);
  }
}
const TECLAS = { ArrowLeft: 'izq', a: 'izq', ArrowRight: 'der', d: 'der', ArrowUp: 'arriba', w: 'arriba', ' ': 'arriba', ArrowDown: 'abajo', s: 'abajo' };
addEventListener('keydown', e => {
  if (e.key === 'Escape' || e.key === 'p') return pausar(!j?.pausa);
  if (e.key === 'e' && !e.repeat) return usarTabla();
  if (e.key === 'v' && !e.repeat) return usarVentaja();
  const modo = $('pantalla').dataset.modo;
  if (reintentaConEspacio({ tecla: e.key, repetida: e.repeat, modo, visible: !$('pantalla').hidden,
    bloqueado: $('botones').inert, enControl: !!e.target.closest?.('button, a, input, select, textarea') })) {
    e.preventDefault();
    return $(modo === 'revivir' ? 'otra' : 'jugar').click(); // «Otra vez» repite sin gastar chapas
  }
  const d = TECLAS[e.key];
  if (d && j && !j.pausa && j.muerto === undefined) { e.preventDefault(); if (!e.repeat) mover(d); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(true); });
$('pausa').addEventListener('click', e => { e.currentTarget.blur(); pausar(true); });
$('tabla').addEventListener('click', e => { e.currentTarget.blur(); usarTabla(); });
$('ventaja').addEventListener('click', e => { e.currentTarget.blur(); usarVentaja(); });
// el navegador solo deja sonar después de un primer toque
for (const tipo of ['pointerdown', 'keydown']) addEventListener(tipo, () => { activar(); musica(j ? j.cancion : 'menu'); precargarAudio(); }, { once: true });
function pintarEfectos() {
  $('efectos').setAttribute('aria-pressed', post.activo());
  $('efectos').setAttribute('aria-label', post.activo() ? 'Quitar efectos de imagen' : 'Poner efectos de imagen');
}
$('efectos').addEventListener('click', e => { e.currentTarget.blur(); post.alternar(); pintarEfectos(); });
pintarEfectos();
function pintarMudo() {
  if (estaMudo()) callarVoz();
  $('mudo').textContent = estaMudo() ? '🔇' : '🔊';
  $('mudo').setAttribute('aria-label', estaMudo() ? 'Activar sonido' : 'Silenciar');
}
$('mudo').addEventListener('click', e => { e.currentTarget.blur(); activar(); alternarMudo(); pintarMudo(); });
pintarMudo();
let toque = null, ultimoToque = 0;
renderer.domElement.addEventListener('pointerdown', e => {
  if (j?.intro > 0 && !j.pausa) { terminarIntro(); return; }
  toque = { x: e.clientX, y: e.clientY, hechos: new Set() }; });
addEventListener('pointermove', e => {
  if (!toque) return;
  const dx = e.clientX - toque.x, dy = e.clientY - toque.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < DESLIZADA) return;
  const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'der' : 'izq') : (dy > 0 ? 'abajo' : 'arriba');
  // cada dirección vale una vez por toque: seguir arrastrando no salta dos carriles
  if (!toque.hechos.has(dir)) mover(dir);
  toque = { x: e.clientX, y: e.clientY, hechos: toque.hechos.add(dir), movido: true };
});
addEventListener('pointerup', e => {
  // un toque sin deslizar; dos seguidos sacan la tabla
  if (toque && !toque.movido && e.target === renderer.domElement) {
    if (e.timeStamp - ultimoToque < 350) usarTabla();
    ultimoToque = e.timeStamp;
  }
  toque = null;
});
addEventListener('pointercancel', () => { toque = null; });
$('jugar').addEventListener('click', () => { activar(); if (j?.pausa) pausar(false); else if (j?.esperando) revivir(); else empezar(); });
// repetir desde la pantalla de revivir, sin pasar por la final
$('otra').addEventListener('click', () => { activar(); cerrar(); ganarLogro('partida'); empezar(); });
$('abrirTienda').addEventListener('click', abrirTienda);
$('abrirMisiones').addEventListener('click', abrirMisiones);
$('abrirPerfil').addEventListener('click', abrirPerfil);
$('menu').addEventListener('click', () => {
  if (j?.esperando) return terminar(false);
  if (j) { cerrar(); callar(false); }
  irAlMenu();
});

// ---------- persecución final ----------
function iniciarJefe() {
  j.jefe = { faltan: FICHAS_JEFE, tiro: 1.5, ficha: 1 };
  anunciar('¡ATRAPA A BANA!', 'record');
  hablar('Bana', 'jefe', { prioridad: 3 });
  aviso(`Recoge ${FICHAS_JEFE} caritas Verity para alcanzarlo`, 4);
  sonidos.record();
}
const libre = (carril, d, margen) => !objetos.some(o => o.clase === 'obstaculo' && (o.carril === carril || o.desde === carril) && d > o.d - margen && d < o.d + (o.largo || 0) + margen);
function pelear(dt) {
  const jefe = j.jefe;
  jefe.tiro -= dt;
  jefe.ficha -= dt;
  const carril = azar([-1, 0, 1]);
  if (jefe.tiro <= 0 && libre(carril, j.recorrido + 44, 12)) {
    crear({ clase: 'obstaculo', tipo: 'bajo', carril, d: j.recorrido + 44, largo: 0 });
    jefe.tiro = 1.1 + Math.random();
  }
  if (jefe.ficha <= 0 && !objetos.some(o => o.clase === 'ficha') && libre(carril, j.recorrido + 40, 5)) {
    crear({ clase: 'ficha', tipo: 'ficha', carril, d: j.recorrido + 40 });
    jefe.ficha = 2.5;
  }
}
// mientras vuela: hileras de chapas en el aire que serpentean entre carriles
function rutaAerea(segundos, velocidad) {
  let carril = j.carril;
  const total = Math.floor(segundos * velocidad / 2.2) - 6;
  for (let i = 0; i < total; i++) {
    if (i % 7 === 6) carril = carril === 0 ? azar([-1, 1]) : 0;
    crear({ clase: 'chapa', carril, d: j.recorrido + 12 + i * 2.2, y: ALTURA_VUELO + 0.8 });
  }
}
function darPoder(tipo) {
  if (tipo === 'tabla') { metas.tablas++; guardar(); botonTabla(); return aviso('+1 tabla 67', 2); }
  j.poder[tipo] = duracionDe(tipo, mejoras);
  if (VOCES.Homer[tipo]) hablar('Homer', tipo, { prioridad: 2 });
  if (tipo === 'empanada') rutaAerea(j.poder.empanada, j.velocidad);
  if (tipo === 'zapatos') chapasEnArco(j.carril, j.recorrido + j.velocidad * 0.6, j.velocidad);
}
function abrirSorpresa() {
  const premio = premioCaja();
  if (premio.tipo === 'chapas') { j.chapas += premio.cantidad; saltar('chapas'); return aviso(`Caja sorpresa: ${premio.cantidad} chapas`, 2); }
  darPoder(premio.tipo);
  if (premio.tipo !== 'tabla') aviso(`Caja sorpresa: ${PODER[premio.tipo].nombre}`, 2);
}

// ---------- el recorrido ----------
// el arco sigue el salto con súper zapatos; no se ponen chapas donde haya un vehículo o una rampa
function chapasEnArco(carril, d, velocidad) {
  const duracion = 2 * IMPULSO_ZAPATOS / GRAVEDAD;
  for (const c of arcoZapatos(carril, d, velocidad * duracion, ALTURA_ZAPATOS))
    if (!objetos.some(o => SOLIDOS.includes(o.tipo) && o.carril === carril && c.d > o.d - 1 && c.d < o.d + o.largo + 1)) crear(c);
}
function preparar(velocidad) {
  while (j.siguiente - j.recorrido < VISTA) {
    const t = siguienteTramo(j);
    const inicio = j.siguiente;
    for (const o of t.objetos) crear({ ...o, d: inicio + o.d });
    const hueco = Math.max(12, velocidad * 0.75);
    const enHueco = inicio + t.largo + hueco / 2;
    j.tramos++;
    // en el espacio entre tramos aparecen poderes y las letras del reto
    if (j.tramos % 5 === 3) crear({ clase: 'poder', tipo: azar(SORTEO), carril: azar([-1, 0, 1]), d: enHueco });
    const palabra = palabraDe(metas.reto.fecha);
    if (j.tramos % 4 === 2 && metas.reto.letras < palabra.length) crear({ clase: 'letra', tipo: palabra[metas.reto.letras], carril: azar([-1, 0, 1]), d: enHueco });
    if (j.tramos % 10 === 5) crear({ clase: 'poder', tipo: 'caja', carril: azar([-1, 0, 1]), d: enHueco });
    // mientras duren los zapatos, un arco en cada espacio invita a saltar
    if ((j.poder.zapatos ?? 0) * velocidad > enHueco - j.recorrido) chapasEnArco(azar([-1, 0, 1]), enHueco - velocidad / 2, velocidad);
    j.siguiente = inicio + t.largo + hueco;
  }
}
function recoger(o) {
  const { x, y, z } = o.m.position;
  quitar(o);
  if (o.clase === 'chapa') {
    j.chapas++;
    if (j.chapas >= 100) ganarLogro('chapas');
    j.racha = siguienteRacha(j.racha, j.tiempoRacha);
    j.tiempoRacha = RACHA;
    sonidos.chapa(j.racha);
    const enPantalla = o.m.position.clone().project(camara);
    volarChapa((enPantalla.x + 1) / 2 * innerWidth, (1 - enPantalla.y) / 2 * innerHeight);
    if (quietud.matches) efectos.soltar(0x9cff5c, x, y, z, { n: 4, tam: 0.07, vida: 0.3 });
    else efectos.estrella(x, y, z);
    return sumar('chapas', 1);
  }
  if (o.clase === 'ficha') {
    efectos.soltar(PODER.verity.color, x, y, z, { n: 24, fuerza: 2, tam: 0.14, vida: 0.7 });
    sonidos.poder();
    saltar('puntos');
    if (--j.jefe.faltan <= 0) { terminar(true); return true; }
    rayos();
    aviso(`¡Casi! Faltan ${j.jefe.faltan}`, 2);
    return;
  }
  if (o.clase === 'letra') {
    // una letra que quedó atrás en el camino ya no cuenta
    if (o.tipo !== palabraDe(metas.reto.fecha)[metas.reto.letras]) return;
    efectos.soltar(0xe0392f, x, y, z, { n: 14, fuerza: 1.5, tam: 0.12, vida: 0.6 });
    if (recogerLetra(metas)) return premiar('¡Reto del día completado!');
    guardar(); sonidos.mision();
    return aviso(`Letra ${o.tipo}: ${metas.reto.letras} de ${palabraDe(metas.reto.fecha).length}`, 2);
  }
  efectos.soltar(o.tipo === 'caja' ? 0xffd21e : PODER[o.tipo].color, x, y, z, { n: 16, fuerza: 1.6, tam: 0.13, vida: 0.6 });
  sonidos[o.tipo === 'empanada' ? 'pedo' : 'poder']();
  rayos();
  if (o.tipo === 'caja') abrirSorpresa();
  else darPoder(o.tipo);
  sumar('poderes', 1);
  vibrar(30);
}

// una ficha por poder, con una barra que se vacía
const fichas = Object.fromEntries(Object.entries(PODER).map(([id, d]) => {
  const ficha = document.createElement('div'), barra = document.createElement('i');
  ficha.className = 'ficha';
  ficha.hidden = true;
  ficha.style.setProperty('--color', `#${d.color.toString(16).padStart(6, '0')}`);
  ficha.append(Object.assign(document.createElement('b'), { textContent: d.icono }), Object.assign(document.createElement('span'), { textContent: d.nombre }), barra);
  $('poder').append(ficha);
  return [id, { ficha, barra }];
}));
function pintarPoderes(p = {}) {
  for (const [id, { ficha, barra }] of Object.entries(fichas)) {
    ficha.hidden = !(p[id] > 0);
    ficha.classList.toggle('acaba', p[id] < 2.5); // parpadea cuando está por terminar
    if (!ficha.hidden) barra.style.transform = `scaleX(${Math.min(1, p[id] / (id === 'tabla' ? DURA_TABLA : duracionDe(id, mejoras)))})`;
  }
}

function paso(dt) {
  if (!j || j.esperando) return;
  if (j.muerto !== undefined) return caer(dt);
  if (j.cuenta > 0) return contar(dt);
  if (j.intro > 0) return presentar(dt);
  if (j.salida > 0) return salir(dt);
  const p = j.poder;
  for (const k in p) p[k] = Math.max(0, p[k] - dt);
  const turbo = p.monster > 0 ? 1.5 : 1;
  const nivel = Math.min(NIVELES.length, nivelDe(j.recorrido));
  if (nivel !== j.nivel) {
    j.nivel = nivel;
    anunciar(NIVELES[nivel - 1], 'lugar');
    if (nivel >= 2) ganarLogro('piks');
    if (nivel >= 3) ganarLogro('ganda');
    for (const perro of perros) if (perro.desdeNivel === nivel) {
      aviso(`¡Rescataste a ${perro.nombre}!`);
      sonidos.ladrido();
      hablar('Homer', perro.nombre, { prioridad: 3 });
    }
  }
  for (const perro of perros) perro.grupo.visible = nivel >= perro.desdeNivel;
  const velocidad = velocidadDe(j.recorrido) * turbo;
  j.tropiezo = Math.max(0, j.tropiezo - dt);
  j.cambio = Math.max(0, j.cambio - dt);
  j.esquive = Math.max(0, j.esquive - dt);
  j.tiempoCombo = Math.max(0, j.tiempoCombo - dt);
  j.tiempoRacha = Math.max(0, j.tiempoRacha - dt);
  j.sacude = Math.max(0, j.sacude - dt);
  if (!j.batido && j.marca > 0 && j.puntos > j.marca) {
    j.batido = true;
    anunciar('¡NUEVO RÉCORD!', 'record');
    confeti();
    sonidos.record();
  }
  $('peligro').hidden = !(j.tropiezo > 0);
  j.puntos += PUNTOS_POR_SEGUNDO * turbo * j.multiplicador * (p.doble > 0 ? 2 : 1) * dt;
  if (!j.jefe && nivelDe(j.recorrido) > NIVELES.length) iniciarJefe();
  j.velocidad = velocidad;
  const avance = velocidad * dt;
  // cuánto se nota la velocidad en la imagen
  j.estela = Math.min(1, Math.max(0, (velocidad - 17) / 22) + (p.monster > 0 ? 0.55 : 0));
  j.recorrido += avance;
  preparar(velocidad);
  if (j.jefe) pelear(dt);
  sumar('puntos', j.puntos);

  homer.position.x += (j.carril * ANCHO - homer.position.x) * Math.min(1, dt * 18);
  const volando = p.empanada > 0;
  if (volando) j.gracia = 1;
  else j.gracia = Math.max(0, j.gracia - dt);
  j.rebote = Math.max(0, j.rebote - dt);
  let inmune = p.verity > 0 || j.gracia > 0;

  // mover todo; las rampas van primero porque sostienen a Homer al entrar al vehículo
  let suelo = 0;
  for (const o of objetos) {
    o.antes = o.m.position.z;
    if (!o.atraida) o.m.position.z = (j.recorrido - o.d) * (o.tipo === 'movil' ? FACTOR_MOVIL : 1);
    if (o.desde !== undefined) cruzar(o);
  }
  for (const o of [...objetos].sort((a, b) => (b.tipo === 'rampa') - (a.tipo === 'rampa'))) {
    if (o.fuera || !SOLIDOS.includes(o.tipo) || Math.abs(o.m.position.x - homer.position.x) > 1.1) continue;
    const c = contacto(o, o.m.position.z, o.antes, Math.max(j.y, suelo));
    if (!c) continue;
    if (c.apoyo !== undefined) suelo = Math.max(suelo, c.apoyo);
    else if (inmune) continue;
    else if (c === 'frente') { if (golpe(o)) return; }
    else if (j.rebote > 0) continue;
    else if (j.carril !== j.antes) { // de costado: rebota al carril de antes
      j.carril = j.antes;
      j.rebote = 0.3;
      j.cambio = j.esquive = 0;
      if (j.tropiezo > 0) { if (golpe(o)) return; }
      else tropezar();
    } else suelo = TECHO; // se acabó la inmunidad estando dentro: queda arriba
  }

  // altura de Homer
  j.pideSalto = Math.max(0, j.pideSalto - dt);
  if (volando) {
    j.y += (ALTURA_VUELO - j.y) * Math.min(1, dt * 6);
    j.vy = 0; j.desliz = 0; j.enSuelo = false; j.aire = SALTO * 0.5; j.deAlto = true;
  } else {
    if (j.pideSalto > 0 && j.enSuelo) {
      j.voltea = p.zapatos > 0 && Math.random() < 0.5;
      j.rodar = 0;
      j.vy = p.zapatos > 0 ? IMPULSO_ZAPATOS : IMPULSO; j.enSuelo = false; j.aire = 0; j.desliz = 0; j.pideSalto = 0;
      j.deAlto = p.zapatos > 0;
      j.aplaste = 0; j.estira = DEFORMA;
      sonidos.salto();
      sumar('saltos', 1);
    }
    j.vy -= GRAVEDAD * dt;
    // antes de mover: una bajada de golpe puede tocar el piso en este mismo cuadro
    if (caidaRapida(j.vy, j.enSuelo) && !quietud.matches) efectos.caida();
    j.y += j.vy * dt;
    if (j.y <= suelo) {
      if (!j.enSuelo) {
        j.gracia = graciaAlAterrizar(j.gracia, j.deAlto);
        inmune ||= j.gracia > 0; // vale desde el mismo cuadro en que toca el piso
        j.deAlto = false;
      }
      if (!j.enSuelo && j.vy < -4) {
        j.aplaste = DEFORMA; j.estira = 0;
        j.sacude = j.vy < CAIDA_ALTA ? 0.22 : 0.14;
        if (j.vy < CAIDA_ALTA) j.rodar = RODAR; // caída desde lo alto
        sonidos.aterrizar();
        efectos.soltar(0xfff3b0, homer.position.x, suelo + 0.15, 0.1, { n: 8, fuerza: 1.2, tam: 0.05, vida: 0.3 });
      }
      j.y = suelo; j.vy = 0; j.enSuelo = true;
    } else if (j.y > suelo + 0.05) {
      if (j.enSuelo) { j.enSuelo = false; j.aire = SALTO * 0.6; } // se acabó el techo
    }
    if (!j.enSuelo) j.aire += dt;
  }
  if (j.enSuelo && j.y > 1.9) {
    j.techo += avance;
    if (j.techo >= 1) { sumar('techo', Math.floor(j.techo)); j.techo %= 1; }
  }
  j.desliz = restoDesliz(j.desliz, j.enSuelo, dt);

  const enTabla = p.tabla > 0;
  j.rodar = Math.max(0, j.rodar - dt);
  const vuelo = Math.min(1, j.aire / (p.zapatos > 0 ? SALTO * 1.4 : SALTO));
  if (j.desliz > 0) {
    const gesto = j.rueda && !enTabla ? 'rodar' : 'deslizar';
    animar(gesto);
    posar(gesto, 1 - j.desliz / DESLIZ);
  } else if (!j.enSuelo && !volando) {
    const gesto = j.voltea && !enTabla ? 'voltereta' : 'saltar';
    animar(gesto);
    posar(gesto, Math.min(gesto === 'saltar' ? 0.8 : 1, vuelo));
  } else if (j.rodar > 0 && !enTabla) { animar('rodar'); posar('rodar', 1 - j.rodar / RODAR); }
  else if (j.esquive > 0 && !enTabla && !volando) {
    const gesto = j.carril < j.antes ? 'esquiveIzq' : 'esquiveDer';
    animar(gesto);
    posar(gesto, 1 - j.esquive / ESQUIVE);
  } else animar(enTabla ? 'reposo' : 'correr');
  anim.correr.timeScale = volando ? 0.35 : Math.min(1.7, 0.4 + velocidad / 23); // las piernas siguen la velocidad
  // un paso en cada apoyo, solo con la animación de correr sobre la calle o un techo
  const corre = j.enSuelo && !volando && actual === anim.correr;
  if (corre && j.zancada !== undefined && pisada(j.zancada, anim.correr.time)) sonidos.paso();
  j.zancada = corre ? anim.correr.time : undefined;
  homer.position.y = j.y + (enTabla ? 0.18 : 0);
  gesticular(dt, volando, enTabla, j.carril * ANCHO);
  tabla.visible = enTabla;
  tabla.position.set(homer.position.x, homer.position.y - 0.08, 0);
  tabla.rotation.set(0, 0, homer.rotation.z);
  if (enTabla && !j.enSuelo && !volando && vuelo < 1) { // truco: giro completo de Homer y la tabla
    const giro = THREE.MathUtils.smoothstep(vuelo, 0, 0.9) * Math.PI * 2;
    homer.rotation.y = 0.8 + giro;
    tabla.rotation.y = giro;
  }
  seguir(dt);
  const brillo = p.verity > 0 ? PODER.verity.color : p.monster > 0 ? PODER.monster.color : enTabla ? 0x7dffb0 : null;
  efectos.estela(brillo, homer.position.x, homer.position.y + 0.12, avance);
  const calma = quietud.matches;
  j.alto = alturaCamara(j.alto, j.y, dt); // sube con Homer para no tapar la pista
  camara.position.y = CAMARA.y + j.alto + (calma ? 0 : sacudida(j.sacude));
  camara.position.x += (homer.position.x * 0.5 - camara.position.x) * Math.min(1, dt * 7);
  camara.rotation.z += ((calma ? 0 : ladeoCamara(j.esquive, j.carril - j.antes)) - camara.rotation.z) * Math.min(1, dt * 9);
  const apertura = aperturaDe(velocidad, !j.enSuelo && !calma);
  camara.fov += (apertura - camara.fov) * Math.min(1, dt * 3);
  camara.updateProjectionMatrix();
  // polvo al correr y al aterrizar
  j.polvo -= dt;
  if (j.enSuelo && !volando && (j.polvo <= 0 || j.aplaste > 0.17)) {
    const caida = j.aplaste > 0.17;
    efectos.soltar(0xe8d9c0, homer.position.x, j.y + 0.12, 0.25, { n: caida ? 10 : 1, fuerza: caida ? 0.9 : 0.25, tam: caida ? 0.08 : 0.035, vida: 0.3, crece: 1.2, haciaAtras: 2.5 });
    j.polvo = j.desliz > 0 ? 0.04 : 0.11;
  }

  // nube de pedos mientras vuela
  if (volando) {
    efectos.soltar(azar([0x9aad3c, 0xc2b35a, 0x7d8f2f]), homer.position.x, j.y + 0.55, 0.35, { n: 1, fuerza: 0.35, tam: 0.12, vida: 0.5, crece: 1.4, haciaAtras: 2 });
    j.pedo -= dt;
    if (j.pedo <= 0) { sonidos.pedo(); j.pedo = 0.5 + Math.random() * 0.4; }
  }

  musica(p.verity > 0 ? 'verity' : j.cancion, turbo > 1 ? 1.12 : 1);

  // escenario
  mundo.ir(j.nivel);
  mundo.avanzar(avance);

  // Bana huye, tira cosas y habla; la primera vez salen las pistas
  moverBana(dt);
  if (j.pista < PISTAS.length && j.recorrido >= PISTAS[j.pista][0]) {
    aviso(PISTAS[j.pista][1], 2.8);
    if (++j.pista === PISTAS.length) localStorage.setItem('homer.tutorial', '1');
  }
  j.frase -= dt;
  if (j.frase <= 0) {
    const mostrar = $('bana').hidden && j.pista === PISTAS.length;
    if (mostrar && hablar('Bana', 'azar', { prioridad: 1, globo: true })) { /* habló */ }
    else { $('bana').hidden = true; j.frase = 6 + Math.random() * 6; }
  }

  // obstáculos sueltos y cosas que se recogen
  for (const o of objetos) {
    if (o.fuera) continue;
    const pos = o.m.position;
    if (o.tipo === 'bajo' && o.clase === 'obstaculo') lanzar(o.m);
    if (o.clase !== 'obstaculo' && o.clase !== 'trampolin') o.m.rotation.y += dt * 3;
    if (o.clase === 'chapa' && p.iman > 0 && pos.z > -16 && pos.z < 1) o.atraida = true;
    if (o.atraida) { // el desodorante las trae hasta Homer
      const meta = new THREE.Vector3(homer.position.x, j.y + 0.9, 0);
      pos.lerp(meta, Math.min(1, dt * 12));
      if (pos.distanceTo(meta) < 0.9 && recoger(o)) return;
      continue;
    }
    if (pos.z - (o.largo || 0) > 7) { quitar(o); continue; }
    if (o.clase === 'obstaculo' && j.cambio > 0 && !inmune && o.antes < 0 && pos.z >= 0 && o.carril === j.antes && j.carril !== j.antes) raspar();
    if (SOLIDOS.includes(o.tipo)) continue;
    const cruza = o.antes <= 0.7 && pos.z >= -0.7;
    if (!cruza || Math.abs(pos.x - homer.position.x) > 1.1) continue;
    if (o.clase === 'trampolin') {
      if (!volando && j.y < 0.7) rebotar();
    } else if (o.clase === 'obstaculo') {
      if (inmune || !choca(o.tipo, j.y, j.desliz > 0)) continue;
      if (golpe(o)) return;
    } else if (Math.abs(pos.y - (j.y + 0.9)) < 1.4 && recoger(o)) return;
  }
  objetos = objetos.filter(o => !o.fuera);

  $('puntos').textContent = numero(j.puntos);
  $('multi').textContent = `x${j.multiplicador * (p.doble > 0 ? 2 : 1)}`;
  $('nivel').textContent = NIVELES[j.nivel - 1];
  $('chapas').textContent = j.chapas;
  $('chapas').setAttribute('aria-label', `${j.chapas} chapas`);
  pintarPoderes(p);
  botonVentaja();
}
function rebotar() {
  Object.assign(j, { vy: IMPULSO_TRAMPOLIN, enSuelo: false, aire: 0, desliz: 0, pideSalto: 0, rodar: 0, voltea: true, aplaste: 0, estira: DEFORMA, deAlto: true });
  sonidos.trampolin();
  vibrar(30);
  ganarLogro('trampolin');
}

function ponerSombra(s, de, visible) {
  s.visible = visible;
  if (!visible) return;
  const guia = s === sombraHomer, { x, y, z } = de.position;
  const piso = guia ? pisoBajo(techoEn(x, z), y) : techoEn(x, z);
  // los techos de los buses sobresalen un poco de TECHO: la guía va por encima para no quedar tapada
  s.position.set(x, piso + (guia && piso > 0 ? 0.11 : 0.06), z);
  s.scale.setScalar(Math.max(guia ? 0.6 : 0.35, 1 - Math.max(0, y - piso) * (guia ? 0.1 : 0.18)));
  if (!guia) return;
  const sube = techoEn(x, z - 0.3) - techoEn(x, z + 0.3);
  s.rotation.x = Math.abs(sube) < 0.4 ? Math.atan2(sube, 0.6) : 0; // se acuesta sobre la rampa
}
function imagen() {
  if (!j) return {};
  if (j.muerto !== undefined) return { golpe: Math.max(0, j.muerto / CAIDA) };
  return { velocidad: j.estela, verity: j.poder.verity > 0 ? 1 : 0, golpe: Math.max(0, (j.tropiezo - TROPIEZO + 0.5) * 1.2) };
}
const reloj = new THREE.Clock();
function cuadro(real) {
  if (j?.congela > 0 && !j.pausa) { // pausa de impacto: se dibuja la misma escena
    j.congela -= real;
    return post.dibujar(escena, camara, imagen());
  }
  let dt = real;
  if (j?.lento > 0 && !j.pausa) { j.lento -= real; dt = real * 0.45; } // cámara lenta
  if (!j?.pausa) {
    paso(dt);
    mezclador?.update(dt);
    mezcladorBana?.update(j ? dt : dt * 0.3);
    for (const m of mezcladoresPerros) m.update(dt);
    mundo?.animar(dt);
    clima(j ? climaEn(j.recorrido) : { noche: 0, lluvia: 0 }, dt);
    efectos.actualizar(dt, homer, j?.muerto === undefined ? j?.poder : undefined);
  }
  ponerSombra(sombraHomer, homer, true);
  ponerSombra(sombraBana, bana, bana.visible);
  perros.forEach((p, i) => ponerSombra(sombraPerros[i], p.grupo, p.grupo.visible));
  post.dibujar(escena, camara, imagen());
}
// ---------- medidor de fluidez: solo aparece si la dirección termina en ?fps ----------
const medidor = new URLSearchParams(location.search).has('fps') && Object.assign(document.createElement('pre'), { ariaHidden: 'true' });
if (medidor) {
  medidor.style.cssText = 'position:fixed;left:8px;top:38%;z-index:99;margin:0;padding:6px 8px;border-radius:8px;background:#000b;color:#7dffb0;font:12px/1.4 monospace;pointer-events:none';
  document.body.append(medidor);
  renderer.info.autoReset = false; // el posprocesado dibuja dos veces: se suman las dos
}
let muestras = [], antes = performance.now();
function medir() {
  const ahora = performance.now();
  const dura = ahora - antes;
  antes = ahora;
  if (dura > 1000) return void (muestras = []); // carga o pestaña en segundo plano: no es un tirón del juego
  muestras.push(dura);
  const resumen = resumenCuadros(muestras);
  if (!resumen) return;
  muestras = [];
  const { triangles, calls } = renderer.info.render;
  medidor.textContent = `${resumen.fps} fps (peor ${resumen.peor} ms)\n${Math.round(triangles / 1000)} mil triángulos\n${calls} piezas\nnitidez ${renderer.getPixelRatio()} · ✨ ${post.activo() ? 'sí' : 'no'}\n${j ? NIVELES[j.nivel - 1] : 'menú'}`;
}
renderer.setAnimationLoop(() => {
  if (medidor) renderer.info.reset();
  cuadro(Math.min(reloj.getDelta(), 0.05));
  if (medidor) medir();
});

cargar().then(() => { for (const id of ['jugar', 'abrirTienda', 'abrirMisiones', 'abrirPerfil']) $(id).disabled = false; irAlMenu(); })
  .catch(e => { console.error(e); $('jugar').textContent = 'No cargaron los modelos'; });

if (location.hostname === 'localhost') window.depurar = { empezar, pausar, irAlMenu, abrirTienda, abrirMisiones, abrirPerfil, mover, usarTabla, usarVentaja, revivir, paso, crear, estado: () => j, objetos: () => objetos,
  cuadro: (segundos = 1 / 60) => cuadro(segundos), camara, homer, sombra: sombraHomer, sfx: sfxCargados }; // cuadro: avanza juego y animaciones a mano
