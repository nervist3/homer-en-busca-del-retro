import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { PUNTOS_POR_SEGUNDO, NIVELES, MEJORAS, PRECIOS, PRECIO_TABLA, PRECIO_VENTAJA, VENTAJA, ALTURA_TRAMPOLIN, DURA_TABLA, duracionDe, leerMejoras, comprar, nivelDe, loQueFalto, choca, COMBO, premioRaspando, premioCaja, FICHAS_JEFE, ladeoCamara, aperturaDe, sacudida, DEFORMA, deformacion, pisoBajo, RACHA, siguienteRacha, graciaAlAterrizar, reintentaConEspacio, alturaCamara, DESLIZ, restoDesliz, pisada, CAIDA_ALTA, caidaRapida, resumenCuadros, nitidez, vigilarFluidez, estallidoDe, PLAZO_REVIVIR, restoRevivir, velocidadReal, cruza, ANCHO, SEGUIR, SALTO, GRAVEDAD, IMPULSO, BAJADA } from './logica.js';
import { TECHO, techoDe, FACTOR_MOVIL, CALMA, calentamiento, contacto, siguienteTramo, arcoZapatos, vehiculos, MALTA_DESDE, aLimpiar, huecoDe } from './tramos.js';
import { conjunto, multiplicador, palabraDe, leerMetas, avanzar, recogerLetra, abrirCaja, costoRevivir, PRECIO_MALTA, comprarMalta, cobrarDiario, lograr, LOGROS, DIARIO, DISENOS, eventoDe, elegirDiseno, avanzarEvento, cobrarEvento, anotarPartida, anotarInfinito, EMPANADAS, elegirEmpanada, anotarRecord, fechaDe } from './metas.js';
import { TIRADOS, valla, buseta, larga, rampa, marca, chapa, hueco, callejero, trampolin, PODERES, busCruza, malta, BUSETAS, carro, cava, charco, luzCruce } from './piezas.js';
import { giroDe, maniobra, destella, LUZ } from './ruedas.js';
import { factorDe, estorba, BUS_RUEDAS, ACERCA } from './marcha.js';
import { buscarCorte, iniciar, avanzarCorte, ventana } from './cortes.js';
import { crearClima } from './clima.js';
import { crearEscenarios, letrero } from './escenarios.js';
import { cargarModelos, modelo, detalle } from './modelos3d.js';
import { volarChapa, anunciar, confeti, saltar, rayos, fogonazo, destelloInfinito } from './hud.js';
import { crearPost } from './post.js';
import { crearEfectos } from './efectos.js';
import { sombra, sombraGuia, contorno } from './graficos.js';
import { sonidos, activar, callar, estaMudo, alternarMudo, sfxCargados } from './sonido.js';
import { musica, decir, callarVoz, precargarAudio } from './musica.js';
import { VOCES } from './voces.js';
import { COSTADO, MONTAR, LADEO, GROSOR, PLANTA, POSE, poseSurf, ola, montar, ladeoEmpanada } from './empanada.js';
import { peligros, elegirCarril, MIRA_PASEO, tiroDe, SUELTA, FIN, panicoDe, POSE_BANA, BRAZOS, poseBana, conPose, tanda, esperaTiro, libreEn } from './bana.js';
import { FESTEJO, velocidadInfinito, enVuelta, climaInfinito, proximoToken, CERCA_TOKEN, seEscapa } from './infinito.js';
import { tokenPirata, animarToken } from './token.js';

const VERSION = 41;       //se ve en el menú: sirve para saber si el celular ya cargó los cambios
const DESLIZADA = 45;        // píxeles que debe recorrer el dedo para contar como movimiento
const ESQUIVE = 0.38;        // segundos que dura la animación de cambiar de carril
// carril, salto y bajada rápida vienen de logica.js (los mismos que usa la simulación de simular.js)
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
const PISTAS = [[3, 'Desliza a los lados: las busetas no se saltan, se esquivan'], [45, 'Desliza hacia arriba para saltar'], [90, 'Desliza hacia abajo para deslizarte'],
  [135, 'Sube por las rampas amarillas y corre por los techos'], [185, 'Toca dos veces para usar la tabla 67: aguanta un choque']];
const PODER = {
  monster: { nombre: 'Monster', icono: '⚡', color: 0x6dff3b }, empanada: { nombre: 'Empanada voladora', icono: '🥟', color: 0xe9a83c }, verity: { nombre: 'VERITY', icono: '🙂', color: 0xffd500 },
  iman: { nombre: 'Desodorante', icono: '🧲', color: 0x1fa7e0 }, zapatos: { nombre: 'Súper zapatos', icono: '👟', color: 0xe0392f },
  doble: { nombre: 'Puntos x2', icono: '✖2', color: 0x8d3fd1 }, tabla: { nombre: 'Tabla', icono: '67', color: 0x2f9d62 },
};
// cuáles salen en el camino (repetidos = más frecuentes)
const SORTEO = ['monster', 'monster', 'empanada', 'empanada', 'iman', 'iman', 'iman', 'doble', 'doble', 'zapatos', 'zapatos', 'tabla', 'verity'];
const $ = id => document.getElementById(id);
const azar = lista => lista[Math.floor(Math.random() * lista.length)];
const quietud = matchMedia('(prefers-reduced-motion: reduce)');
const formato = new Intl.NumberFormat('es'); // el marcador cambia en cada cuadro: un solo formateador
const numero = n => formato.format(Math.floor(n));
// solo Android vibra; el botón de silencio también la apaga
const vibrar = ms => { if (!estaMudo() && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(ms); };

// ---------- escena ----------
// modo ahorro: null mientras el jugador no lo haya elegido (entonces se activa solo si el juego va lento)
let ahorro = localStorage.getItem('homer.ahorro') === '1', ahorroElegido = localStorage.getItem('homer.ahorro') !== null;
// con ✨ los bordes ya los suaviza el posprocesado: suavizar también la pantalla sería trabajo doble.
// Se decide al abrir: si se cambia ✨ o el ahorro en plena sesión, los bordes siguen igual hasta recargar
const renderer = new THREE.WebGLRenderer({ antialias: localStorage.getItem('homer.efectos') === '0' && !ahorro });
renderer.setPixelRatio(nitidez(devicePixelRatio, ahorro));
document.body.prepend(renderer.domElement);
const escena = new THREE.Scene();
const camara = new THREE.PerspectiveCamera(62, 1, 0.1, 120);
camara.position.set(0, 3.8, 6.2);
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
// la empanada voladora con la apariencia elegida: el mismo modelo con su material teñido (los de la calle no cambian)
const pieles = {};
function vestirEmpanada() {
  const piel = EMPANADAS.find(e => e.id === metas.empanada) ?? EMPANADAS[0];
  tablaEmpanada.traverse(o => {
    if (!o.isMesh || o.userData.contorno) return;
    const base = o.userData.piel ??= o.material;
    o.material = !piel.tinte ? base : pieles[`${piel.id} ${base.uuid}`] ??= Object.assign(base.clone(), {
      color: new THREE.Color(piel.tinte), emissive: new THREE.Color(piel.brillo ?? 0x000000) });
  });
}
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
  bajo: o => { const g = new THREE.Group(), i = o.cafetera ? 2 : Math.floor(Math.random() * TIRADOS.length), cosa = TIRADOS[i](); g.add(marca(), cosa); cosa.visible = false; g.userData = { cosa, cafetera: i === 2 }; return g; },
  alto: valla,
  hueco,
  perro: o => { const g = new THREE.Group(), animal = callejero(); animal.rotation.y = o.carril > o.desde ? Math.PI / 2 : -Math.PI / 2; g.add(animal); return g; },
  // el bus claro en marcha lleva las ruedas que giran (las del bus que se cambia, con la luz apagada)
  bloque: o => o.desde !== undefined ? busCruza(Math.sign(o.carril - o.desde))
    : o.f && o.modelo === BUS_RUEDAS ? busCruza(1) : buseta(o.modelo ?? Math.floor(Math.random() * BUSETAS)),
  largo: o => o.alto ? cava(o.largo) : larga(Math.floor(Math.random() * 3), o.largo),
  movil: o => larga(1, o.largo, true),
  carro,
  rampa: o => { const m = rampa(); m.scale.y = techoDe(o) / TECHO; return m; }, // la del cava, más empinada
};
let tiroT = Infinity; // avance del lanzamiento más reciente en curso: lo anota lanzar y lo usa moverBana
const manoBana = new THREE.Vector3(0, 2.4, MANO_Z), otraMano = new THREE.Vector3(); // entre las dos manos de Bana
// mientras la marca va de z=-45 a z=-15: primero Bana lo sostiene sobre la cabeza (se ve venir, hasta SUELTA),
// luego vuela desde donde lo soltó hasta caer justo en la marca
function lanzar(m) {
  const u = m.userData, cosa = u.cosa;
  const t = Math.min(1, (m.position.z + 45) / 30);
  cosa.visible = t >= 0;
  if (t < 0) return;
  if (!u.visto) {
    u.visto = true;
    if (u.cafetera) sonidos.avisoCafetera();
    if (Math.random() < 0.12) hablar('Bana', u.cafetera ? 'cafetera' : 'lanzar', { prioridad: 0 });
  }
  if (t < FIN) tiroT = Math.min(tiroT, t);
  if (t < SUELTA) {
    cosa.position.set(manoBana.x - m.position.x, manoBana.y + 0.3, manoBana.z - m.position.z);
    cosa.rotation.x = 0;
    return;
  }
  if (u.sx === undefined) { // se suelta aquí: desde ahí vuela aunque Bana se cambie de carril
    u.sx = manoBana.x; u.sy = manoBana.y + 0.3; u.sz = manoBana.z;
    if (!u.cafetera) sonidos.lanzar();
  }
  if (t === 1 && u.cafetera && !u.cayo) { u.cayo = true; sonidos.golpeCafetera(); }
  const v = (t - SUELTA) / (1 - SUELTA), falta = 1 - v;
  cosa.position.set((u.sx - m.position.x) * falta, u.sy * falta + Math.sin(Math.PI * v) * 2.5, (u.sz - m.position.z) * falta);
  cosa.rotation.x = falta * 12;
}
let objetos = [];
const CRUCE_PERRO = [-30, -12]; // [empieza a moverse, termina], en z
function cruzar(o) {
  const [ini, fin] = CRUCE_PERRO;
  const t = o.tipo === 'perro' ? THREE.MathUtils.clamp((o.m.position.z - ini) / (fin - ini), 0, 1) : senalar(o);
  o.m.position.x = THREE.MathUtils.lerp(o.desde, o.carril, t) * ANCHO;
  o.senal.position.x = o.carril * ANCHO - o.m.position.x;
  o.senal.visible = t < 1;
  if (o.tipo === 'perro') o.m.children[0].position.y = t > 0 && t < 1 ? Math.abs(Math.sin(t * 22)) * 0.14 : 0;
}
// el bus que se cambia: luz intermitente y carrocería inclinada; devuelve cuánto se ha movido de lado
function senalar(o) {
  const calma = quietud.matches, { avance, luz, ladeo } = maniobra(o.m.position.z, calma), { cuerpo, ejes } = o.m.userData;
  if (luz && o.desdeLuz === undefined) { o.desdeLuz = performance.now(); sonidos.corneta(); }
  o.m.userData.luz.visible = luz && destella((performance.now() - o.desdeLuz) / 1000, calma);
  // gira sobre la altura del eje, para que las ruedas del modelo no se salgan de las que giran
  const giro = ladeo * Math.sign(o.carril - o.desde), alto = ejes[0].parent.position.y;
  cuerpo.rotation.z = giro;
  cuerpo.position.set(alto * Math.sin(giro), alto * (1 - Math.cos(giro)), 0);
  return avance;
}
// corte de carril (cortes.js): se le pone la direccional (el bus claro ya la trae), la marca en el piso y suena la corneta
function avisarCorte(o) {
  const bajo = o.tipo === 'carro', luz = o.m.userData.luz ?? luzCruce();
  if (!o.m.userData.luz) o.m.add(luz);
  luz.position.set(Math.sign(o.carril - o.desde) * 0.72, bajo ? 0.65 : 1, bajo ? 0.1 : 0.9);
  o.luz = luz;
  o.senal = marca();
  o.m.add(o.senal);
  sonidos.corneta();
}
function cortar(o, dt) {
  const calma = quietud.matches, { avance, luz, ladeo, listo } = avanzarCorte(o, dt, calma);
  const de = o.corte.desde, giro = ladeo * Math.sign(o.carril - de), { cuerpo, ejes } = o.m.userData;
  o.m.position.x = THREE.MathUtils.lerp(de, o.carril, avance) * ANCHO;
  o.senal.position.x = o.carril * ANCHO - o.m.position.x;
  o.senal.visible = !listo;
  o.luz.visible = luz && destella(o.corte.t, calma);
  // se inclina la carrocería (el primer hijo); el bus con ruedas, a la altura del eje (como en senalar)
  (cuerpo ?? o.m.children[0]).rotation.z = giro;
  if (cuerpo) { const alto = ejes[0].parent.position.y; cuerpo.position.set(alto * Math.sin(giro), alto * (1 - Math.cos(giro)), 0); }
}
// solo para probar (window.depurar): pone una camioneta al lado de Homer y la hace cortarle ya, sin las reglas
function forzarCorte() {
  if (!j) return;
  const f = ACERCA.camioneta, [min] = ventana(j.velocidad, f);
  crear({ clase: 'obstaculo', tipo: 'bloque', modelo: 0, f, carril: j.carril === 0 ? 1 : 0, d: j.recorrido + (min + 2) / f, largo: 0 });
  avisarCorte(iniciar(objetos.at(-1), j.carril));
  return objetos.at(-1);
}
// las ruedas giran según lo que el vehículo avanza por la calle: el que viene en marcha, lo que se acerca
// de más; el que cambia de carril, al ritmo del bus en contra desde que enciende la luz. En ahorro no se dibujan
function rodar(o) {
  const z = o.m.position.z, f = factorDe(o), avanzado = f !== 1 ? z * (1 - 1 / f) : Math.max(0, z - LUZ) * (FACTOR_MOVIL - 1);
  for (const eje of o.m.userData.ejes) {
    eje.visible = !ahorro && z > -60; // más lejos no se distingue el giro
    eje.rotation.x = giroDe(avanzado, eje.userData.radio);
  }
}
// o: { clase, tipo, carril, d, largo, y }; d es la distancia a la que llega a Homer
function crear(o) {
  const m = o.clase === 'obstaculo' ? OBSTACULOS[o.tipo](o)
    : o.clase === 'chapa' ? chapa()
    : o.clase === 'letra' ? letraSuelta(o.tipo)
    : o.clase === 'malta' ? malta()
    : o.clase === 'token' ? tokenPirata()
    : o.clase === 'ficha' ? PODERES.verity()
    : o.clase === 'trampolin' ? trampolin()
    : o.clase === 'charco' ? charco()
    : o.tipo === 'tabla' ? tablaSuelta() : PODERES[o.tipo]();
  const z = (j.recorrido - o.d) * factorDe(o);
  m.position.set(o.carril * ANCHO, o.y ?? (o.clase === 'obstaculo' ? 0 : 1.1), z);
  if (SOLIDOS.includes(o.tipo) || o.tipo === 'carro') {
    const s = sombra(2.5, o.largo + 0.9, true);
    s.position.set(0, 0.05, -o.largo / 2);
    m.add(s);
  } else if (o.tipo !== 'bajo' && o.tipo !== 'hueco' && o.clase !== 'token' && o.clase !== 'charco') { // lo que se recoge y las vallas; si está sobre un techo la sombra cae en él (el token es uno solo y flota sobre un hueco)
    const s = sombra(...(o.tipo === 'alto' ? [2.4, 0.9] : o.clase === 'chapa' ? [0.7, 0.5] : o.clase === 'obstaculo' ? [2.4, 1.8] : [1.1, 0.8]));
    const piso = o.piso ?? (o.clase !== 'obstaculo' && o.y > TECHO ? TECHO : 0); // `piso`: sobre qué techo va (tramos.js)
    if (!(o.clase === 'chapa' && (ahorro || o.rampa || (o.y > 1 && o.y < TECHO + 0.7)))) { // las de arcos y rampas van sin sombra; en ahorro, ninguna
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
  if (m.userData.ejes) rodar(objetos.at(-1));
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
function ponerAnim(nombre) { desposar(); actual = null; mezclador.stopAllAction(); animar(nombre); }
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
function gesticular(dt, enTabla, destino) {
  if (homer.rotation.y > Math.PI * 1.5) homer.rotation.y -= Math.PI * 2; // termina el giro sin devolverse
  const falta = destino - homer.position.x;
  const suave = Math.min(1, dt * 12);
  const costado = j.montado ? COSTADO : enTabla ? 0.8 : 0;
  const ladeo = j.esquive > 0 && !enTabla && !j.montado ? 0.35 : 1; // la animación de esquive ya se inclina sola
  // sobre la empanada se inclina mucho más, hacia la curva
  const lado = j.montado ? -j.ladeo * LADEO : THREE.MathUtils.clamp(-falta * 0.22, -0.35, 0.35) * ladeo;
  homer.rotation.z += (lado - homer.rotation.z) * suave;
  homer.rotation.y += (costado + THREE.MathUtils.clamp(-falta * 0.25, -0.45, 0.45) * ladeo - homer.rotation.y) * suave;
  // al saltar se estira y al caer se aplasta un instante
  j.aplaste = Math.max(0, j.aplaste - dt);
  j.estira = Math.max(0, j.estira - dt);
  const [ancho, alto] = deformacion(j.aplaste, j.estira);
  homer.scale.set(ancho, alto, ancho);
}
// ---------- la empanada voladora: pose de surf girando huesos encima de la animación ----------
let tablaEmpanada; // la tabla: va dentro de Homer, así se inclina y gira con él
const surf = { puesta: false, angulos: new Float32Array(POSE.length) }; // lo demás, al cargar
const olaAhora = {}, subida = {}; // se reescriben en cada cuadro
const MIGA = 0xc98a3a;
const giroHueso = new THREE.Quaternion(), dedo = new THREE.Vector3(), pies = new THREE.Vector3();
// giros de huesos sumados a una animación. Al cargar, con el esqueleto en reposo: cada eje del modelo
// (fila [hueso, eje, ...]), visto desde el padre de cada hueso
function posador(raiz, filas) {
  raiz.updateMatrixWorld(true);
  const deRaiz = raiz.getWorldQuaternion(new THREE.Quaternion()).invert();
  const p = { huesos: [], ejes: [], antes: [], angulos: new Float32Array(filas.length), puesta: false };
  for (const [nombre, eje] of filas) {
    const hueso = raiz.getObjectByName(nombre);
    const padre = hueso.parent.getWorldQuaternion(new THREE.Quaternion()).premultiply(deRaiz).invert();
    p.huesos.push(hueso);
    p.antes.push(new THREE.Quaternion());
    p.ejes.push(new THREE.Vector3().setComponent(eje, 1).applyQuaternion(padre));
  }
  return p;
}
// quita la pose antes de volver a animar: el mezclador no reescribe los huesos que no cambian y los giros se acumulaban
function quitarPose(p) {
  if (!p.puesta) return;
  for (let i = p.huesos.length - 1; i >= 0; i--) p.huesos[i].quaternion.copy(p.antes[i]);
  p.puesta = false;
}
// después de que el mezclador puso la animación: gira cada hueso según p.angulos
function ponerPose(p) {
  for (let i = 0; i < p.huesos.length; i++) {
    p.antes[i].copy(p.huesos[i].quaternion);
    p.huesos[i].quaternion.premultiply(giroHueso.setFromAxisAngle(p.ejes[i], p.angulos[i]));
  }
  p.puesta = true;
}
function prepararSurf(raiz) {
  Object.assign(surf, posador(raiz, POSE));
  surf.dedos = ['LeftToeBase', 'RightToeBase'].map(n => raiz.getObjectByName(n));
}
const desposar = () => quitarPose(surf);
// gira los huesos y deja los pies justo sobre la empanada
function surfear() {
  poseSurf(surf.angulos, j.flex, j.ladeo, olaAhora.vaiven, j.peso);
  ponerPose(surf);
  pies.set(0, Infinity, 0);
  for (const d of surf.dedos) {
    d.updateWorldMatrix(true, false);
    homer.worldToLocal(dedo.setFromMatrixPosition(d.matrixWorld));
    pies.x += dedo.x / 2; pies.z += dedo.z / 2;
    pies.y = Math.min(pies.y, dedo.y); // el pie más bajo: al bajarse ya corre y el otro va en el aire
  }
  // con las rodillas dobladas los pies suben: Homer baja lo mismo para que sigan en la empanada (o en el piso)
  const planta = pies.y - PLANTA;
  homer.position.y = j.pie - planta * homer.scale.y;
  tablaEmpanada.position.set(pies.x, planta - subida.alto / homer.scale.y - GROSOR * subida.tam, pies.z);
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
// ---------- poses de Bana encima de su animación (bana.js): mirar atrás, lanzar y pánico ----------
const banaPose = { puesta: false, fijada: false, fijos: [], pesos: { atras: 0, cargar: 0, soltar: 0, panico: 0 }, vaiven: 0 };
function prepararBana(raiz) {
  Object.assign(banaPose, posador(raiz, POSE_BANA));
  // brazos fijos: el objetivo de cada capa se calcula una vez, desde el reposo
  for (const [capa, filas] of Object.entries(BRAZOS)) {
    const p = posador(raiz, filas);
    filas.forEach(([, , grados], i) => {
      const hueso = p.huesos[i];
      let f = banaPose.fijos.find(x => x.capa === capa && x.hueso === hueso);
      if (!f) banaPose.fijos.push(f = { capa, hueso, objetivo: hueso.quaternion.clone(), antes: new THREE.Quaternion() });
      f.objetivo.premultiply(new THREE.Quaternion().setFromAxisAngle(p.ejes[i], grados * Math.PI / 180));
    });
  }
  banaPose.manos = ['LeftHand', 'RightHand'].map(n => raiz.getObjectByName(n));
}
function quitarPoseBana() {
  quitarPose(banaPose);
  if (!banaPose.fijada) return;
  for (let i = banaPose.fijos.length - 1; i >= 0; i--) banaPose.fijos[i].hueso.quaternion.copy(banaPose.fijos[i].antes);
  banaPose.fijada = false;
}
// después de su mezclador: los brazos van hacia la pose fija según el peso de cada capa y encima los giros sumados
function posarBana() {
  const w = banaPose.pesos;
  if (conPose(w)) {
    for (const f of banaPose.fijos) { f.antes.copy(f.hueso.quaternion); f.hueso.quaternion.slerp(f.objetivo, w[f.capa]); }
    banaPose.fijada = true;
    poseBana(banaPose.angulos, w, banaPose.vaiven);
    ponerPose(banaPose);
  }
  // de entre sus manos sale lo que tira
  banaPose.manos[0].getWorldPosition(manoBana);
  manoBana.add(banaPose.manos[1].getWorldPosition(otraMano)).multiplyScalar(0.5);
}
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
    burlaCuerpo: mezcladorBana.clipAction(enSitio(burla.animations[0])), // parado, de frente
  };
  for (const a of Object.values(animBana)) a.play();
  animBana.lanzar.timeScale = 0;
  animBana.lanzar.weight = 0;
  animBana.burlaCuerpo.weight = 0;
  prepararBana(villano.scene);
  mezclador = vestir(homer, correr);
  prepararSurf(correr.scene);
  tablaEmpanada = modelo('empanada', { ancho: 2, alto: GROSOR });
  tablaEmpanada.visible = false;
  homer.add(tablaEmpanada);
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
    alto = Math.max(alto, techoDe(o) * (o.tipo === 'rampa' ? Math.min(1, Math.max(0, frente / o.largo)) : 1));
  }
  return alto;
}
const peligro = [Infinity, Infinity, Infinity], tiro = {}; // se reescriben en cada cuadro
const SUDOR = { n: 1, fuerza: 0.8, tam: 0.16, vida: 0.45, sube: 1.5 };
const PANICO = VOCES.Bana.azar[0][0]; // «¡No disparen, soy estúpido!»
function moverBana(dt) {
  const calma = quietud.matches, w = banaPose.pesos;
  // lanzamiento: anticipación con el objeto en alto y latigazo al soltar (bana.js)
  tiroDe(tiroT, tiro);
  tiroT = Infinity;
  animBana.lanzar.time = tiro.reloj;
  animBana.lanzar.weight = tiro.peso;
  animBana.torso.weight = 1 - tiro.peso;
  // pánico en la persecución final, cuando Homer ya va cerca
  const panico = j.jefe ? panicoDe(j.jefe.faltan, FICHAS_JEFE) : 0;
  if (panico && !j.panico) { j.panico = true; callarVoz(); decir(PANICO, 3); }
  j.pesoPanico += (panico - j.pesoPanico) * Math.min(1, dt * 3);
  // mirar atrás burlándose: al hacer tropezar a Homer, cuando habla y de vez en cuando
  j.burla = Math.max(0, j.burla - dt);
  j.burlaEn -= dt;
  if (j.burlaEn <= 0) { j.burla = Math.max(j.burla, BURLA); j.burlaEn = 7 + Math.random() * 5; }
  const b = 1 - j.burla / BURLA;
  j.habla = Math.max(0, (j.habla ?? 0) - dt);
  const hablando = j.habla > 0; // mientras suena su frase, Bana se voltea
  const atras = (1 - j.pesoPanico) * Math.max(hablando ? 1 : 0, j.burla > 0 ? Math.min(1, b * 6, (1 - b) * 6) : 0);
  j.atras += (atras - j.atras) * Math.min(1, dt * 8);
  w.atras = j.atras * (1 - tiro.peso);
  w.panico = j.pesoPanico * (1 - 0.6 * tiro.peso);
  w.cargar = tiro.cargar;
  w.soltar = tiro.soltar;
  j.faseBana += dt * (11 + 7 * w.panico);
  banaPose.vaiven = calma ? 0 : Math.sin(j.faseBana);
  animBana.piernas.timeScale = animBana.torso.timeScale = 1 + 0.8 * w.panico; // en pánico corre a lo loco
  bana.rotation.y = -0.6 * w.atras - 0.25 * w.panico; // de medio lado, hacia donde se tuerce: se le ve la cara
  // carril: mira por delante y se va a uno libre en vez de atravesar los vehículos (bana.js)
  j.banaQuieto += dt;
  const vista = Math.max(14, j.velocidad * 0.9);
  const carril = elegirCarril(peligros(objetos, j.recorrido, bana.position.z, vista + MIRA_PASEO, peligro), j.banaCarril, j.banaQuieto, Math.random, vista);
  if (carril !== j.banaCarril) { j.banaCarril = carril; j.banaQuieto = 0; }
  const falta = carril * ANCHO - bana.position.x;
  bana.position.x += falta * Math.min(1, dt * 6);
  bana.rotation.z = THREE.MathUtils.clamp(-falta * 0.3, -0.4, 0.4); // se tira hacia el lado al que va
  const cerca = MANO_Z + (j.jefe ? (FICHAS_JEFE - j.jefe.faltan) * 2.3 : 0); // cada carita lo acerca
  bana.position.z += (cerca - bana.position.z) * Math.min(1, dt * 3);
  j.banaPiso += (techoEn(bana.position.x, bana.position.z) - j.banaPiso) * Math.min(1, dt * 9); // sube por las rampas
  // brinco de lado al cambiar de carril
  bana.position.y = j.banaPiso + (calma ? 0 : 0.5 * Math.sin(Math.PI * Math.min(1, Math.abs(falta) / ANCHO)));
  // gotas de sudor
  j.sudor -= dt;
  if (w.panico > 0.5 && !calma && j.sudor <= 0) {
    efectos.soltar(0xbfe9ff, bana.position.x + (Math.random() - 0.5) * 0.6, bana.position.y + 2.5, bana.position.z, SUDOR);
    j.sudor = ahorro ? 0.3 : 0.12;
  }
}

// sin poses sumadas ni carrera de pánico
function quieta() {
  const w = banaPose.pesos;
  w.atras = w.cargar = w.soltar = w.panico = 0;
  animBana.piernas.timeScale = animBana.torso.timeScale = 1;
}
// parado y burlándose de frente, o corriendo
function banaBurla() {
  quieta();
  for (const n of ['piernas', 'torso', 'lanzar']) animBana[n].weight = 0;
  animBana.burlaCuerpo.weight = 1;
  animBana.burlaCuerpo.time = 1;
  bana.rotation.set(0, Math.PI, 0);
}
function banaCorre() {
  quieta();
  for (const n of ['lanzar', 'burlaCuerpo']) animBana[n].weight = 0;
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
// Piks se rescata al llegar al Paseo de La Chinita y Ganda al llegar a URBE de noche; acompañan a Homer sin chocar
const perros = [
  { nombre: 'Piks', desdeNivel: 2, lado: -1, grupo: new THREE.Group() },
  { nombre: 'Ganda', desdeNivel: 4, lado: 1, grupo: new THREE.Group() },
];
// logro de cada llegada y la burla escrita de Bana donde no hay perro que rescatar (sin voz grabada)
const LLEGADAS = [['piks', 2], ['casco', 3], ['ganda', 4]];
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
if (!metas.records.length && record > 0) anotarRecord(metas, { puntos: record }); // el récord de antes de la versión 31 abre la tabla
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
// alguien dice algo propio de ese momento (solo voz, sin globo de texto)
function hablar(quien, momento, { prioridad = 1 } = {}) {
  const [texto] = azar(VOCES[quien][momento]);
  if (!decir(texto, prioridad)) return false;
  if (quien === 'Bana' && j) j.habla = 3;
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
  camara.fov = menu ? 62 : 60;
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
  tiroT = Infinity;
  banaCorre();
  perrosHacen('correr');
  tabla.visible = false;
  for (const id of ['cuenta', 'peligro', 'infinito', 'caritas']) $(id).hidden = true;
  mundo.mostrar(1);
  efectos.limpiar();
  for (const p of perros) { p.grupo.visible = false; p.grupo.rotation.set(0, 0, 0); p.grupo.scale.setScalar(2); p.grupo.position.set(p.lado * 1.05, 0, 1); }
}
const BOTON = { inicio: 'Jugar', pausa: 'Continuar', fin: 'Jugar otra vez', victoria: 'Jugar otra vez' };
// modo: 'inicio', 'pausa', 'revivir', 'fin', 'victoria', 'tienda', 'misiones', 'perfil' o 'records'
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
  $('jugar').textContent = modo === 'revivir' ? `Revivir (${cuantasMaltas(costoRevivir(j.revividas))})` : BOTON[modo] ?? '';
  $('plazo').hidden = modo !== 'revivir';
  $('plazo').textContent = PLAZO_REVIVIR;
  $('jugar').hidden = !(modo === 'revivir' || modo in BOTON);
  for (const id of ['abrirTienda', 'abrirMisiones', 'abrirPerfil', 'abrirRecords']) $(id).hidden = !['inicio', 'fin', 'victoria'].includes(modo);
  $('menu').hidden = modo === 'inicio';
  $('otra').hidden = modo !== 'revivir';
  $('menu').textContent = { pausa: 'Salir al menú', tienda: 'Volver', misiones: 'Volver', perfil: 'Volver', records: 'Volver', revivir: 'Terminar' }[modo] ?? 'Menú';
  $('marcador').hidden = ['inicio', 'tienda', 'misiones', 'perfil', 'records', 'victoria'].includes(modo);
  $('lista').hidden = !['tienda', 'misiones', 'perfil', 'records', 'pausa', 'fin'].includes(modo);
  $('lista').scrollTop = 0;
  $('tabla').hidden = true;
}
const saldo = () => `Chapas: ${numero(chapasTotal)} · Maltas: ${numero(metas.maltas)}`;
const cuantasMaltas = n => `${numero(n)} Malta${n === 1 ? '' : 's'}`;
function irAlMenu() {
  musica('menu');
  metas = leerMetas(JSON.stringify(metas)); // por si cambió el día
  despejar();
  encuadrar(true);
  ponerAnim('reposo');
  const diario = cobrarDiario(metas);
  if (diario) { chapasTotal += diario.chapas; guardar(); sonidos.mision(); }
  pantalla('inicio', 'Homer en busca del retro', [
    'Bana se robó a Piks y Ganda. Persíguelo del Puente sobre el Lago hasta URBE de noche.',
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
    ['Maltas', numero(metas.maltas)], ['Logros', `${metas.logros.length} de ${LOGROS.length}`], ['Grupos de misiones cumplidos', numero(metas.conjunto)],
    ['Diseños de tabla', `${metas.disenos.length} de ${DISENOS.length}`], ['Racha del premio diario', `${metas.diario.racha} de ${DIARIO.length}`],
    ['Modo infinito: lo más lejos', `+${numero(metas.infinito.metros)} m`], ['Mejor puntuación con el infinito', numero(metas.infinito.puntos)],
    ['Token Pirata', metas.infinito.tokens ? `☠ Tocado ${numero(metas.infinito.tokens)} ${metas.infinito.tokens === 1 ? 'vez' : 'veces'}` : 'Nunca tocado'],
  ].map(([titulo, valor]) => elemento(titulo, valor)));
}
// top 10 guardado en este teléfono; ☠ marca las partidas en que se tocó el Token Pirata
function filaRecord(r, i) {
  const detalle = [`${numero(r.metros)} m`, r.infinito && `infinito +${numero(r.infinito)} m`,
    r.tokens && `☠ Token Pirata${r.tokens > 1 ? ` ×${r.tokens}` : ''}`, r.fecha].filter(Boolean).join(' · ');
  const li = elemento(`${numero(r.puntos)} puntos`, detalle || 'De antes de la tabla');
  li.prepend(Object.assign(document.createElement('b'), { className: 'puesto', textContent: `#${i + 1}`, ariaLabel: `Puesto ${i + 1}` }));
  if (r.tokens) li.classList.add('pirata');
  return li;
}
function abrirRecords() {
  musica('menu');
  despejar();
  encuadrar(true);
  ponerAnim('reposo');
  const { metros, tokens } = metas.infinito;
  pantalla('records', 'Récords', [`Tus 10 mejores partidas en este teléfono. Infinito: +${numero(metros)} m · Token Pirata: ${tokens ? `☠ ×${numero(tokens)}` : 'nunca'}`]);
  $('lista').replaceChildren(...(metas.records.length ? metas.records.map(filaRecord) : [elemento('Todavía no hay récords', 'Juega una partida y aparece aquí')]));
}
// confirmar: texto del segundo toque que pide una compra cara (la Malta); sin tocar otra vez, se olvida
function botonCompra(texto, etiqueta, activo, comprarAlgo, confirmar) {
  const boton = Object.assign(document.createElement('button'), { type: 'button', textContent: texto, disabled: !activo });
  boton.setAttribute('aria-label', etiqueta);
  boton.addEventListener('click', () => {
    if (confirmar && !boton.classList.contains('seguro')) {
      boton.classList.add('seguro');
      boton.textContent = confirmar;
      boton.setAttribute('aria-label', `¿Seguro? Toca otra vez: ${etiqueta}`);
      setTimeout(() => { if (!boton.isConnected) return; boton.classList.remove('seguro'); boton.textContent = texto; boton.setAttribute('aria-label', etiqueta); }, 4000);
      return;
    }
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
  const botella = elemento(`Malta (tienes ${metas.maltas})`, 'Solo con Maltas se puede revivir',
    botonCompra(`${numero(PRECIO_MALTA)} chapas`, `Comprar una Malta por ${numero(PRECIO_MALTA)} chapas`, chapasTotal >= PRECIO_MALTA, () => {
      const nuevo = comprarMalta(metas, chapasTotal);
      if (nuevo === null) return false;
      chapasTotal = nuevo;
      return true;
    }), 'Sí, comprar');
  // apariencias: solo cambian cómo se ven. que: 'Tabla' o 'Empanada'
  const apariencia = (que, enUsoId, compradas, elegir) => ({ id, nombre, precio }) => {
    const tengo = compradas.includes(id), enUso = enUsoId === id, cual = `${que.toLowerCase()} ${nombre}`;
    return elemento(`${que} ${nombre}`, 'Solo cambia cómo se ve',
      botonCompra(enUso ? 'En uso' : tengo ? 'Usar' : `${numero(precio)} chapas`,
        enUso ? `La ${cual} está en uso` : tengo ? `Usar la ${cual}` : `Comprar la ${cual} por ${numero(precio)} chapas`,
        !enUso && (tengo || chapasTotal >= precio), () => {
          const nuevo = elegir(metas, chapasTotal, id);
          if (nuevo === null) return false;
          chapasTotal = nuevo;
          return true;
        }));
  };
  const conMuestra = (li, texto, estilo) => {
    const muestra = Object.assign(document.createElement('b'), { className: 'muestra', textContent: texto, ariaHidden: 'true' });
    Object.assign(muestra.style, estilo);
    li.prepend(muestra);
    return li;
  };
  const disenos = DISENOS.map(d => conMuestra(apariencia('Tabla', metas.diseno, metas.disenos, elegirDiseno)(d), '67', { background: d.fondo, borderColor: d.borde, color: d.tinta }));
  const empanadas = EMPANADAS.map(e => conMuestra(apariencia('Empanada', metas.empanada, metas.empanadas, elegirEmpanada)(e), '🥟',
    { background: e.tinte ?? '#e9a83c', borderColor: e.brillo ? '#fff' : '#000' }));
  $('lista').replaceChildren(seccion('Para revivir y salir'), botella, extra, ventaja, seccion('Poderes que duran más'), ...poderes,
    seccion('Empanada voladora'), ...empanadas, seccion('Tabla 67'), ...disenos);
}
function seccion(texto) {
  const li = Object.assign(document.createElement('li'), { className: 'seccion' });
  li.append(Object.assign(document.createElement('h2'), { textContent: texto }));
  return li;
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
  pintarMaltas();
}
function pintarMaltas() {
  escribir('maltas', String(metas.maltas));
  $('maltas').setAttribute('aria-label', cuantasMaltas(metas.maltas));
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
  festejar();
  hablar('Homer', 'monster', { prioridad: 2 });
  botonVentaja();
}
let introVista = false;
function empezar() {
  despejar();
  encuadrar(false);
  vestirTabla();
  vestirEmpanada();
  j = {
    puntos: 0, recorrido: 0, siguiente: CALMA, tramos: 0, chapas: 0, carril: 0, antes: 0, rebote: 0, esquive: 0,
    y: 0, vy: 0, enSuelo: true, aire: 0, pideSalto: 0, desliz: 0, poder: {}, gracia: 0, aplaste: 0, estira: 0, sacude: 0, deAlto: false, vapor: 0, montado: false, subir: 0, ola: 0, flex: 0, ladeo: 0, peso: 0, techo: 0, polvo: 0, rodar: 0, rueda: false, voltea: false, burla: 0,
    banaCarril: 0, banaQuieto: 0, banaPiso: 0, burlaEn: 8, atras: 0, panico: false, pesoPanico: 0, faseBana: 0, sudor: 0,
    intro: introVista || quietud.matches ? 0 : INTRO, salida: introVista || quietud.matches ? 0 : SALIDA, jefe: null, velocidad: 14, estela: 0, congela: 0, lento: 0, combo: 0, tiempoCombo: 0, racha: 0, tiempoRacha: 0, batido: false, marca: record, tropiezo: 0, cambio: 0, cuenta: 0, ultimo: '', duros: 0, alto: 0,
    frase: 5, ultimoCorte: -Infinity, nivel: 1, multiplicador: multiplicador(metas), revividas: 0, malta: MALTA_DESDE, tiro: 1.5,
    // Modo Infinito: infinito es el metro en que empezó (undefined: aún no); token, desde qué metro toca el siguiente
    festejo: 0, infinito: undefined, token: undefined, apariciones: 0, huidas: 0, tokens: 0, neon: 0,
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
    hablar('Bana', 'intro', { prioridad: 3 });
    aviso('Toca para saltar', 2.2);
    const partida = j;
    luego(2.1, partida, () => { if (partida.intro > 0) hablar('Homer', 'intro', { prioridad: 3 }); });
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
  anotarPartida(metas, { metros: j.recorrido, chapas: j.chapas });
  const extra = j.infinito !== undefined ? j.recorrido - j.infinito : 0;
  if (j.infinito !== undefined) anotarInfinito(metas, { metros: extra, puntos: j.puntos });
  const puesto = anotarRecord(metas, { puntos: j.puntos, metros: j.recorrido, infinito: extra, tokens: j.tokens, fecha: fechaDe() });
  j = null;
  $('infinito').hidden = $('caritas').hidden = true;
  tablaEmpanada.visible = false;
  guardar();
  $('bana').hidden = true;
  $('pausa').hidden = true;
  $('tabla').hidden = true;
  $('ventaja').hidden = true;
  pintarPoderes();
  return puesto;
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
// la partida acaba al chocar sin revivir. Si ya se había atrapado a Bana (Modo Infinito), la pantalla es la de victoria
function terminar() {
  const puntos = j.puntos, recogidas = j.chapas, marca = j.marca, metros = j.recorrido, nuevo = marca > 0 && puntos > marca;
  const gano = j.infinito !== undefined, extra = gano ? metros - j.infinito : 0, tokens = j.tokens;
  const puesto = cerrar();
  ganarLogro('partida');
  musica(null);
  camara.position.copy(CAMARA);
  efectos.limpiar();
  if (gano) celebrar();
  $('anuncio').className = 'capa'; // que no quede un letrero de la carrera encima
  if (gano || nuevo) confeti(90);
  pantalla(gano ? 'victoria' : 'fin', gano ? '¡Alcanzaste a Bana!' : '¡Chocaste!', [
    ...(gano ? ['Piks y Ganda ya están en casa.', `Modo infinito: +${numero(extra)} m`,
      tokens ? `☠ ¡Tocaste el Token Pirata${tokens > 1 ? ` ${tokens} veces` : ''}!` : 'El Token Pirata se te escapó (como a todos)',
      ...(nuevo ? ['🏆 ¡Nuevo récord!'] : [])] : loQueFalto(puntos, marca, metros)),
    `Puntos: ${numero(puntos)}`,
    `Récord: ${numero(record)}${puesto ? ` · Puesto #${puesto} de tus récords` : ''}`,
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
  tabla.visible = tablaEmpanada.visible = false;
  j.montado = false;
  j.peso = 0;
  banaBurla();
  animar('caer');
  posar('caer', 0);
  sonidos.choque();
  vibrar(220);
  efectos.soltar(0xffffff, homer.position.x, homer.position.y + 1, 0, { n: 24, fuerza: 2, tam: 0.16, vida: 0.7, luz: true });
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
  efectos.soltar(PODER.tabla.color, homer.position.x, homer.position.y + 0.5, 0, { n: 20, fuerza: 2, tam: 0.15, vida: 0.7, luz: true });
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
  if (metas.maltas < costoRevivir(j.revividas)) return terminar();
  j.esperando = true;
  j.plazo = PLAZO_REVIVIR;
  $('pausa').hidden = true;
  $('bana').hidden = true;
  pantalla('revivir', '¿Continuar?', [`Puntos: ${numero(j.puntos)}`, `Tienes ${cuantasMaltas(metas.maltas)}`, `${PLAZO_REVIVIR} segundos para revivir`]);
}
// la cuenta arcade avanza con el juego: sin temporizadores que puedan quedar colgados
function esperar(dt) {
  j.plazo = restoRevivir(j.plazo, dt, $('botones').inert || document.hidden);
  const n = String(Math.ceil(j.plazo));
  if ($('plazo').textContent !== n) { escribir('plazo', n); sonidos.chapa(); }
  if (j.plazo <= 0) terminar();
}
// la espuma se lleva lo que haya cerca
function espuma() {
  for (const o of aLimpiar(objetos, j.recorrido)) quitar(o);
  objetos = objetos.filter(o => !o.fuera);
  const e = estallidoDe(ahorro, quietud.matches);
  efectos.estallido(homer, e);
  if (e.destello) fogonazo();
  if (!quietud.matches) for (const z of [-3, -12, -24]) for (const [i, color] of [0xffffff, 0xffe9a8, 0xd98a1f].entries())
    efectos.soltar(color, (i - 1) * ANCHO, 0.8, z, { n: ahorro ? 2 : 6, fuerza: 2, tam: 0.22, vida: 1, crece: 1.5, sube: 1 });
  sonidos.poder();
}
function revivir() {
  if (!j?.esperando) return;
  const costo = costoRevivir(j.revividas);
  if (metas.maltas < costo) return;
  metas.maltas -= costo;
  guardar();
  Object.assign(j, { revividas: j.revividas + 1, muerto: undefined, esperando: false, montado: false, peso: 0, gracia: 2, aplaste: 0, estira: 0, sacude: 0, deAlto: false, alto: 0, y: 0, vy: 0, enSuelo: true, desliz: 0, pideSalto: 0, tropiezo: 0, cuenta: CUENTA });
  homer.position.set(j.carril * ANCHO, 0, 0);
  camara.position.set(homer.position.x * 0.5, CAMARA.y, CAMARA.z);
  mostrarJuego();
  ponerAnim('correr');
  callarVoz();
  hablar('Homer', 'revivir', { prioridad: 3 });
  banaCorre();
  homer.rotation.set(0, 0, 0);
  espuma();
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
  if (libreEn(objetos, j.carril, d, 14, j.recorrido))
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
  cartel.classList.toggle('combo', j.combo > 2); // racha de raspones: el cartel cambia de color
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
    if (j.enSuelo) efectos.soltar(0xfff3b0, homer.position.x, j.y + 0.15, 0.1, { n: 6, fuerza: 0.9, tam: 0.035, vida: 0.25, haciaAtras: 2, luz: true, estira: 0.08 });
  }
  if (j.poder.empanada > 0) return;
  if (dir === 'arriba') j.pideSalto = 0.18; // si falta un pelín para aterrizar, salta al tocar el piso
  if (dir === 'abajo') {
    if (!j.enSuelo) j.vy = BAJADA; // baja de golpe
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
    return $(modo === 'revivir' ? 'otra' : 'jugar').click(); // «Otra vez» repite sin gastar Maltas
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
// modo ahorro: menos píxeles, sin posprocesado, detalle más cerca, sin contorno ni sombras de chapas, vista hasta la niebla
function aplicarAhorro() {
  renderer.setPixelRatio(nitidez(devicePixelRatio, ahorro));
  camara.far = ahorro ? 100 : 120; // a 100 m la niebla ya lo tapa todo
  ajustar();
  detalle(escena, ahorro);
  escena.traverse(o => { if (o.userData.contorno) o.visible = !ahorro; });
  $('ahorro').setAttribute('aria-pressed', ahorro);
  $('ahorro').setAttribute('aria-label', ahorro ? 'Quitar modo ahorro' : 'Poner modo ahorro (más fluido en celulares lentos)');
}
function ponerAhorro(si) {
  ahorro = si;
  ahorroElegido = true;
  localStorage.setItem('homer.ahorro', si ? '1' : '0');
  // el ahorro apaga ✨ y al quitarlo vuelve; ✨ se puede seguir cambiando aparte
  if (post.activo() === si) { post.alternar(); pintarEfectos(); }
  aplicarAhorro();
}
$('ahorro').addEventListener('click', e => { e.currentTarget.blur(); ponerAhorro(!ahorro); });
// si el jugador nunca lo eligió y el juego va lento un buen rato, se pone solo (y se puede quitar con el botón)
const fluidez = { tiempo: 0, cuadros: 0, lentos: 0 };
function vigilar(dura) {
  if (ahorroElegido || !j || j.pausa || j.muerto !== undefined || !vigilarFluidez(fluidez, dura)) return;
  ponerAhorro(true);
  aviso('Iba lento: se puso el modo ahorro 🔋. Tócalo arriba para quitarlo', 4);
}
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
// Espacio nunca gasta Maltas, ni con «Revivir» enfocado (el navegador pulsa el botón con esa tecla)
for (const tipo of ['keydown', 'keyup']) $('jugar').addEventListener(tipo, e => { if (e.key === ' ' && j?.esperando) e.preventDefault(); });
// repetir desde la pantalla de revivir, sin pasar por la final
$('otra').addEventListener('click', () => { activar(); cerrar(); ganarLogro('partida'); empezar(); });
$('abrirTienda').addEventListener('click', abrirTienda);
$('abrirMisiones').addEventListener('click', abrirMisiones);
$('abrirPerfil').addEventListener('click', abrirPerfil);
$('abrirRecords').addEventListener('click', abrirRecords);
$('menu').addEventListener('click', () => {
  if (j?.esperando) return terminar();
  if (j) { cerrar(); callar(false); }
  irAlMenu();
});

// ---------- persecución final ----------
function iniciarJefe() {
  j.jefe = { faltan: FICHAS_JEFE, ficha: 1 };
  j.tiro = 1.5;
  anunciar('¡ATRAPA A BANA!', 'record');
  hablar('Bana', 'jefe', { prioridad: 3 });
  aviso(`Recoge ${FICHAS_JEFE} caritas Verity para alcanzarlo`, 4);
  sonidos.record();
  pintarCaritas();
}
// las 5 caritas de la persecución, arriba a la derecha: se encienden al recogerlas
$('caritas').append(...Array.from({ length: FICHAS_JEFE }, () => Object.assign(document.createElement('i'), { textContent: '🙂' })));
function pintarCaritas() {
  const el = $('caritas');
  el.hidden = !j?.jefe;
  if (el.hidden) return;
  const tengo = FICHAS_JEFE - j.jefe.faltan;
  [...el.children].forEach((c, i) => c.classList.toggle('lleva', i < tengo));
  el.setAttribute('aria-label', `Caritas Verity: ${tengo} de ${FICHAS_JEFE}`);
}
const libre = (carril, d, margen) => libreEn(objetos, carril, d, margen, j.recorrido);
// persecución final y Modo Infinito: Bana tira cosas; solo en la persecución salen las caritas
function pelear(dt) {
  j.tiro -= dt;
  // uno, un par o tres en diagonal (bana.js); si no caben, lo intenta en el cuadro siguiente
  // mientras un vehículo le está cortando el paso, Bana espera
  const tiros = j.tiro <= 0 && !objetos.some(o => o.corte && o.desde !== undefined) ? tanda(j.recorrido + 44, libre) : [];
  for (const t of tiros) crear({ clase: 'obstaculo', tipo: 'bajo', largo: 0, ...t });
  if (tiros.length) j.tiro = esperaTiro(tiros.length);
  const jefe = j.jefe;
  if (!jefe) return;
  jefe.ficha -= dt;
  const carril = azar([-1, 0, 1]);
  if (jefe.ficha <= 0 && !objetos.some(o => o.clase === 'ficha') && libre(carril, j.recorrido + 40, 5)) {
    crear({ clase: 'ficha', tipo: 'ficha', carril, d: j.recorrido + 40 });
    jefe.ficha = 2.5;
  }
}
// ---------- Modo Infinito ----------
// atrapar a Bana: el logro y la celebración de siempre (se rinde, Homer festeja con los perros) y la carrera sigue
function ganar() {
  ganarLogro('bana');
  j.jefe = null;
  pintarCaritas();
  j.festejo = FESTEJO;
  j.montado = false;
  j.velocidad = j.estela = 0; // quieto mientras celebra: sin líneas de viento ni desenfoque
  tablaEmpanada.visible = false;
  musica(null);
  efectos.limpiar();
  celebrar();
  callarVoz();
  hablar('Bana', 'atrapado', { prioridad: 4 }); // primero se rinde Bana, luego celebra Homer
  luego(3.3, j, () => decir(VOCES.Homer.victoria[0][0], 5));
  confeti(90);
  anunciar('¡Alcanzaste a Bana!', 'record');
  pintarPoderes();
  $('tabla').hidden = $('ventaja').hidden = true;
}
// destello, cielo y luz moradas, alerta y vuelta a correr desde el Puente: Bana se suelta con el Token Pirata
function entrarInfinito() {
  Object.assign(j, {
    festejo: 0, infinito: j.recorrido, token: proximoToken(j.recorrido), nivel: 1, siguiente: j.recorrido + 40, reservado: undefined, duros: 0, ultimo: '',
    carril: 0, antes: 0, y: 0, vy: 0, enSuelo: true, aire: 0, desliz: 0, pideSalto: 0, esquive: 0, cambio: 0, rodar: 0, peso: 0, alto: 0, rebote: 0,
    tiro: 2.5, gracia: 2, cuenta: CUENTA, banaCarril: 0, banaQuieto: 0, banaPiso: 0, burla: 0,
  });
  homer.position.set(0, 0, 0);
  encuadrar(false);
  ponerAnim('correr');
  bana.visible = true;
  bana.position.set(0, 0, MANO_Z);
  banaCorre();
  perrosHacen('correr');
  for (const p of perros) { p.grupo.rotation.set(0, 0, 0); p.grupo.position.set(p.lado * 1.05, 0, 1); }
  mundo.mostrar(1);
  destelloInfinito();
  anunciar('¡MODO INFINITO!', 'infinito');
  sonidos.record();
  mostrarJuego();
  $('infinito').hidden = false;
  contar(0);
}
// al acercarse: casi siempre se teletransporta más lejos con un audio meme, y sube multiplicador y velocidad
const MEME = [VOCES.Bana.choque[1][0], VOCES.Bana.intro[0][0]]; // «Seguí participando, campeón.» y «¡Ni ahí me alcanzás, pibe!»
function teletransportar(o) {
  const { x, y, z } = o.m.position;
  quitar(o);
  j.huidas++;
  j.multiplicador++;
  j.token = proximoToken(j.recorrido);
  for (const color of [0xff3fb4, 0x3dfcff]) efectos.soltar(color, x, y, z, { n: ahorro ? 8 : 20, fuerza: 2.4, tam: 0.14, vida: 0.6, luz: true });
  sonidos.teletransporte();
  callarVoz();
  decir(azar(MEME), 3);
  aviso(`☠ ¡El Token Pirata se teletransportó! x${j.multiplicador} y más velocidad`, 3);
  saltar('multi');
  if (!quietud.matches) fogonazo();
}
// pasó de largo sin tocarlo: el siguiente, más adelante
function tokenAtras() {
  j.token = proximoToken(j.recorrido);
  aviso('Se te pasó el Token Pirata', 2);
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
    if (!objetos.some(o => SOLIDOS.includes(o.tipo) && o.carril === carril && c.d > o.d - 1 && c.d < o.d + o.largo + 1) && !estorba(objetos, { ...c, nace: j.recorrido })) crear(c);
}
function preparar(velocidad) {
  while (j.siguiente - j.recorrido < VISTA) {
    const t = siguienteTramo(j);
    const inicio = j.siguiente;
    for (const o of t.objetos) crear({ ...o, d: inicio + o.d });
    // charcos de adorno, más con lluvia; en ahorro no hay
    if (!ahorro && Math.random() < 0.3 + 0.5 * climaInfinito(inicio, j.infinito).lluvia) crear({ clase: 'charco', tipo: 'charco', carril: azar([-1, 0, 1]), d: inicio + Math.random() * t.largo, y: 0.015 });
    const hueco = huecoDe(j.infinito !== undefined ? NIVELES.length : j.nivel, velocidad); // el infinito, siempre con el de URBE
    const enHueco = inicio + t.largo + hueco / 2;
    j.tramos++;
    // en el espacio entre tramos aparecen poderes y las letras del reto, nunca donde pasará un vehículo en marcha
    const libres = [-1, 0, 1].filter(c => !estorba(objetos, { clase: 'poder', carril: c, d: enHueco, nace: j.recorrido }));
    if (libres.length) {
      if (j.tramos % 3 === 1) crear({ clase: 'poder', tipo: azar(SORTEO), carril: azar(libres), d: enHueco });
      const palabra = palabraDe(metas.reto.fecha);
      if (j.tramos % 2 === 0 && metas.reto.letras < palabra.length) crear({ clase: 'letra', tipo: palabra[metas.reto.letras], carril: azar(libres), d: enHueco });
      if (j.tramos % 6 === 5) crear({ clase: 'poder', tipo: 'caja', carril: azar(libres), d: enHueco });
    }
    // mientras duren los zapatos, un arco en cada espacio invita a saltar
    if ((j.poder.zapatos ?? 0) * velocidad > enHueco - j.recorrido) chapasEnArco(azar([-1, 0, 1]), enHueco - velocidad / 2, velocidad);
    j.siguiente = inicio + t.largo + hueco;
  }
}
const punto = new THREE.Vector3(), atraer = new THREE.Vector3(); // de uso pasajero, para no crear vectores en cada cuadro
// al agarrar o activar un poder: todo el juego espera un instante; esa pausa no se suma a la de un golpe
function festejar() {
  const e = estallidoDe(ahorro, quietud.matches);
  efectos.estallido(homer, e);
  rayos();
  if (e.destello) fogonazo();
  j.congela = Math.max(j.congela, e.pausa);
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
    const enPantalla = punto.copy(o.m.position).project(camara);
    volarChapa((enPantalla.x + 1) / 2 * innerWidth, (1 - enPantalla.y) / 2 * innerHeight);
    if (quietud.matches) efectos.soltar(0x9cff5c, x, y, z, { n: 4, tam: 0.07, vida: 0.3, luz: true });
    else efectos.estrella(x, y, z);
    return sumar('chapas', 1);
  }
  if (o.clase === 'malta') {
    metas.maltas++;
    guardar(); // es rara: se guarda al momento
    pintarMaltas();
    saltar('maltas');
    sonidos.mision();
    efectos.soltar(0xffb300, x, y, z, { n: 18, fuerza: 1.6, tam: 0.14, vida: 0.7, luz: true });
    return aviso('¡Una Malta! Sirve para revivir', 2.5);
  }
  if (o.clase === 'ficha') {
    sonidos.poder();
    saltar('puntos');
    if (--j.jefe.faltan <= 0) { ganar(); return true; }
    pintarCaritas();
    festejar();
    aviso(`¡Verity ${FICHAS_JEFE - j.jefe.faltan} de ${FICHAS_JEFE}! Faltan ${j.jefe.faltan}`, 2);
    return;
  }
  if (o.clase === 'token') { // rarísimo: se guarda al momento
    j.tokens++;
    metas.infinito.tokens++;
    j.token = proximoToken(j.recorrido);
    guardar();
    festejar();
    efectos.soltar(0xff3fb4, x, y, z, { n: ahorro ? 12 : 30, fuerza: 2.5, tam: 0.15, vida: 0.8, luz: true });
    confeti(120);
    anunciar('☠ ¡TOKEN PIRATA!', 'infinito');
    sonidos.record();
    callarVoz();
    decir(VOCES.Homer.victoria[0][0], 5);
    aviso('☠ ¡Tocaste el Token Pirata! Queda en tu perfil', 3);
    ganarLogro('token'); // la primera vez el logro se escribe encima
    return;
  }
  if (o.clase === 'letra') {
    // una letra que quedó atrás en el camino ya no cuenta
    if (o.tipo !== palabraDe(metas.reto.fecha)[metas.reto.letras]) return;
    efectos.soltar(0xe0392f, x, y, z, { n: 14, fuerza: 1.5, tam: 0.12, vida: 0.6, luz: true });
    if (recogerLetra(metas)) return premiar('¡Reto del día completado!');
    guardar(); sonidos.mision();
    return aviso(`Letra ${o.tipo}: ${metas.reto.letras} de ${palabraDe(metas.reto.fecha).length}`, 2);
  }
  sonidos.poder();
  festejar();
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
const listaFichas = Object.entries(fichas);
function pintarPoderes(p = {}) {
  for (const [id, { ficha, barra }] of listaFichas) {
    ficha.hidden = !(p[id] > 0);
    ficha.classList.toggle('acaba', p[id] < 2.5); // parpadea cuando está por terminar
    if (ficha.hidden) continue;
    // se pinta cada cuadro: solo se toca la página cuando la barra cambia de verdad
    const largo = Math.round(Math.min(1, p[id] / (id === 'tabla' ? DURA_TABLA : duracionDe(id, mejoras))) * 100) / 100;
    if (barra.largo !== largo) { barra.largo = largo; barra.style.transform = `scaleX(${largo})`; }
  }
}
// el marcador se pinta cada cuadro: solo se escribe lo que cambió
function escribir(id, texto) { const el = $(id); if (el.textContent !== texto) el.textContent = texto; }

function paso(dt) {
  if (!j) return;
  if (j.esperando) return esperar(dt);
  if (j.muerto !== undefined) return caer(dt);
  if (j.cuenta > 0) return contar(dt);
  if (j.festejo > 0) { if ((j.festejo -= dt) <= 0) entrarInfinito(); return; }
  if (j.intro > 0) return presentar(dt);
  if (j.salida > 0) return salir(dt);
  const p = j.poder;
  for (const k in p) p[k] = Math.max(0, p[k] - dt);
  const turbo = p.monster > 0 ? 1.5 : 1;
  const infinito = j.infinito !== undefined; // en el infinito los escenarios se repiten y los perros ya están rescatados
  const nivel = Math.min(NIVELES.length, nivelDe(enVuelta(j.recorrido, j.infinito)));
  if (nivel !== j.nivel) {
    j.nivel = nivel;
    anunciar(NIVELES[nivel - 1], 'lugar');
    if (!infinito) for (const [id, desde] of LLEGADAS) if (nivel >= desde) ganarLogro(id);
    for (const perro of perros) if (!infinito && perro.desdeNivel === nivel) {
      aviso(`¡Rescataste a ${perro.nombre}!`);
      sonidos.ladrido();
      hablar('Homer', perro.nombre, { prioridad: 3 });
    }
  }
  for (const perro of perros) perro.grupo.visible = infinito || nivel >= perro.desdeNivel;
  const velocidad = infinito ? velocidadInfinito(j.recorrido - j.infinito, j.huidas, turbo) : velocidadReal(j.recorrido, turbo);
  if (infinito) j.neon = Math.min(1, j.neon + dt * 0.5);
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
  if (!j.jefe && !infinito && nivelDe(j.recorrido) > NIVELES.length) iniciarJefe();
  j.velocidad = velocidad;
  const avance = velocidad * dt;
  // cuánto se nota la velocidad en la imagen
  j.estela = Math.min(1, Math.max(0, (velocidad - 17) / 22) + (p.monster > 0 ? 0.55 : 0));
  j.recorrido += avance;
  preparar(velocidad);
  if (j.jefe || infinito) pelear(dt);
  sumar('puntos', j.puntos);

  homer.position.x += (j.carril * ANCHO - homer.position.x) * Math.min(1, dt * SEGUIR);
  const volando = p.empanada > 0;
  // al agarrar la empanada salta sobre ella; va montado hasta tocar el piso
  if (volando && !j.montado) { j.montado = true; j.subir = MONTAR; }
  j.subir = Math.max(0, j.subir - dt);
  if (volando) j.gracia = 1;
  else j.gracia = Math.max(0, j.gracia - dt);
  j.rebote = Math.max(0, j.rebote - dt);
  let inmune = p.verity > 0 || j.gracia > 0;

  // cortes de carril: nunca en las pistas, volando, intocable ni recién tropezado
  const corte = buscarCorte(objetos, { recorrido: j.recorrido, velocidad, carril: j.carril, nivel: infinito ? NIVELES.length : j.nivel,
    ultimo: j.ultimoCorte, puede: j.pista >= PISTAS.length && !inmune && !j.montado && !(j.tropiezo > 0) });
  if (corte) { j.ultimoCorte = j.recorrido; avisarCorte(corte); }

  // mover todo; las rampas van primero porque sostienen a Homer al entrar al vehículo
  let suelo = 0;
  for (const o of objetos) {
    o.antes = o.m.position.z;
    if (!o.atraida) o.m.position.z = (j.recorrido - o.d) * factorDe(o);
    if (o.desde !== undefined) (o.corte ? cortar : cruzar)(o, dt);
    if (o.m.userData.ejes) rodar(o);
  }
  for (let vuelta = 0; vuelta < 2; vuelta++) for (const o of objetos) { // primera vuelta, las rampas; luego lo demás
    if ((o.tipo === 'rampa') !== (vuelta === 0)) continue;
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
    } else suelo = techoDe(o); // se acabó la inmunidad estando dentro: queda arriba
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
        if (j.vy < CAIDA_ALTA && !j.montado) j.rodar = RODAR; // caída desde lo alto
        sonidos.aterrizar();
        efectos.soltar(0xfff3b0, homer.position.x, suelo + 0.15, 0.1, { n: 8, fuerza: 1.2, tam: 0.04, vida: 0.3, luz: true, estira: 0.08 });
      }
      if (j.montado) { // aterriza agachado y la empanada se deshace en migas
        j.montado = false;
        efectos.soltar(MIGA, homer.position.x, suelo + 0.2, 0, { n: ahorro ? 8 : 16, fuerza: 1.4, tam: 0.09, vida: 0.6, sube: 1 });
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
  if (j.montado) animar('reposo'); // la pose de surf va encima (surfear)
  else if (j.desliz > 0) {
    const gesto = j.rueda && !enTabla ? 'rodar' : 'deslizar';
    animar(gesto);
    posar(gesto, 1 - j.desliz / DESLIZ);
  } else if (!j.enSuelo) {
    const gesto = j.voltea && !enTabla ? 'voltereta' : 'saltar';
    animar(gesto);
    posar(gesto, Math.min(gesto === 'saltar' ? 0.8 : 1, vuelo));
  } else if (j.rodar > 0 && !enTabla) { animar('rodar'); posar('rodar', 1 - j.rodar / RODAR); }
  else if (j.esquive > 0 && !enTabla) {
    const gesto = j.carril < j.antes ? 'esquiveIzq' : 'esquiveDer';
    animar(gesto);
    posar(gesto, 1 - j.esquive / ESQUIVE);
  } else animar(enTabla ? 'reposo' : 'correr');
  anim.correr.timeScale = Math.min(1.7, 0.4 + velocidad / 23); // las piernas siguen la velocidad
  // un paso en cada apoyo, solo con la animación de correr sobre la calle o un techo
  const corre = j.enSuelo && !volando && actual === anim.correr;
  if (corre && j.zancada !== undefined && pisada(j.zancada, anim.correr.time)) sonidos.paso();
  j.zancada = corre ? anim.correr.time : undefined;
  // sobre la empanada: la ola, el salto para subirse, la curva y cuánto pesa la pose de surf
  const calma = quietud.matches;
  ola(j.ola += dt, calma || !volando, olaAhora);
  montar(j.subir, calma, subida);
  j.ladeo = j.montado && j.esquive > 0 ? ladeoEmpanada(1 - j.esquive / ESQUIVE, Math.sign(j.carril - j.antes), calma) : 0;
  j.flex = olaAhora.flex + subida.flex + (j.montado && !volando ? -0.3 : 0); // al bajar estira las piernas
  j.peso += ((j.montado ? 1 : 0) - j.peso) * Math.min(1, dt * 10);
  if (j.peso < 0.01) j.peso = 0;
  homer.position.y = j.pie = j.y + (j.montado ? GROSOR + olaAhora.sube + subida.alto : enTabla ? 0.18 : 0); // altura de los pies
  gesticular(dt, enTabla, j.carril * ANCHO);
  tablaEmpanada.visible = j.montado;
  tablaEmpanada.scale.setScalar(subida.tam);
  tabla.visible = enTabla && !j.montado;
  tabla.position.set(homer.position.x, homer.position.y - 0.08, 0);
  tabla.rotation.set(0, 0, homer.rotation.z);
  if (enTabla && !j.enSuelo && !j.montado && vuelo < 1) { // truco: giro completo de Homer y la tabla
    const giro = THREE.MathUtils.smoothstep(vuelo, 0, 0.9) * Math.PI * 2;
    homer.rotation.y = 0.8 + giro;
    tabla.rotation.y = giro;
  }
  seguir(dt);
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

  // la empanada suelta vapor que sube y migas que caen
  j.vapor -= dt;
  if (j.montado && j.vapor <= 0) {
    // por debajo de la tabla y pequeño: entre la cámara y Homer lo tapaba entero
    efectos.soltar(0xfff6e6, homer.position.x, j.y - 0.15, 0.9, { tam: 0.055, fuerza: 0.35, vida: 0.4, crece: 0.8, haciaAtras: 3, sube: -0.3 });
    efectos.soltar(MIGA, homer.position.x, j.y + 0.1, 0.5, { tam: 0.05, fuerza: 0.5, vida: 0.5, haciaAtras: 2, sube: -2.5 });
    j.vapor = ahorro ? 0.16 : 0.09;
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
    // si no hay un aviso en pantalla, Bana suelta una de sus frases; si lo hay, se quita
    if ($('bana').hidden && j.pista === PISTAS.length) hablar('Bana', 'azar', { prioridad: 1 });
    $('bana').hidden = true;
    j.frase = 6 + Math.random() * 6;
  }

  // obstáculos sueltos y cosas que se recogen
  for (const o of objetos) {
    if (o.fuera) continue;
    const pos = o.m.position;
    if (o.tipo === 'bajo' && o.clase === 'obstaculo') lanzar(o.m);
    if (o.clase === 'malta') {
      o.m.userData.halo.visible = !ahorro;
      if (!quietud.matches) o.m.userData.gira.rotation.y += dt * 3;
    } else if (o.clase === 'token') {
      animarToken(o.m, dt, quietud.matches, ahorro);
      if (!o.decidido && pos.z > -CERCA_TOKEN) { // al acercarse decide si huye (infinito.js)
        o.decidido = true;
        if (seEscapa(j.apariciones++)) { teletransportar(o); continue; }
        aviso('☠ ¡Esta vez el Token Pirata no huye! Salta desde el techo', 2.5);
      }
    } else if (o.clase === 'charco') { // adorno: salpica si Homer lo pisa corriendo
      if (!o.mojo && j.enSuelo && j.y < 0.1 && pos.z > -0.8 && pos.z < 0.8 && Math.abs(pos.x - homer.position.x) < 0.9) {
        o.mojo = true;
        efectos.soltar(0xa9cdf0, homer.position.x, 0.1, 0.2, { n: ahorro ? 5 : 12, fuerza: 1.6, tam: 0.07, vida: 0.4, sube: 1 });
      }
      if (pos.z > 7) quitar(o);
      continue;
    } else if (o.clase !== 'obstaculo' && o.clase !== 'trampolin') o.m.rotation.y += dt * 3;
    if (o.clase === 'chapa' && p.iman > 0 && pos.z > -16 && pos.z < 1) o.atraida = true;
    if (o.atraida) { // el desodorante las trae hasta Homer
      const meta = atraer.set(homer.position.x, j.y + 0.9, 0);
      pos.lerp(meta, Math.min(1, dt * 12));
      if (pos.distanceTo(meta) < 0.9 && recoger(o)) return;
      continue;
    }
    if (pos.z - (o.largo || 0) > 7) { if (o.clase === 'token') tokenAtras(); quitar(o); continue; }
    if (o.clase === 'obstaculo' && j.cambio > 0 && !inmune && o.antes < 0 && pos.z >= 0 && o.carril === j.antes && j.carril !== j.antes) raspar();
    if (SOLIDOS.includes(o.tipo)) continue;
    if (!cruza(o.antes, pos.z, o.largo) || Math.abs(pos.x - homer.position.x) > 1.1) continue;
    if (o.clase === 'trampolin') {
      if (!volando && j.y < 0.7) rebotar();
    } else if (o.clase === 'obstaculo') {
      if (inmune || !choca(o.tipo, j.y, j.desliz > 0)) continue;
      if (golpe(o)) return;
    } else if ((o.clase === 'malta' || o.clase === 'token') && volando) continue; // hay que ganárselos corriendo, no volando
    else if (Math.abs(pos.y - (j.y + 0.9)) < 1.4 && recoger(o)) return;
  }
  let quedan = 0; // se compacta en el sitio en vez de crear otra lista cada cuadro
  for (const o of objetos) if (!o.fuera) objetos[quedan++] = o;
  objetos.length = quedan;

  escribir('puntos', numero(j.puntos));
  $('puntos').classList.toggle('largo', j.puntos >= 1e6); // con millones, más chico para no pisar los recuadros
  escribir('multi', `x${j.multiplicador * (p.doble > 0 ? 2 : 1)}`);
  escribir('nivel', NIVELES[j.nivel - 1]);
  if (infinito) escribir('extra', `+${numero(j.recorrido - j.infinito)} m`);
  if ($('chapas').textContent !== String(j.chapas)) {
    $('chapas').textContent = j.chapas;
    $('chapas').setAttribute('aria-label', `${j.chapas} chapas`);
  }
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
  // sobre la empanada, la sombra tiene su tamaño y no se achica con la altura: marca bien dónde va a caer
  s.scale.setScalar(guia && j?.montado ? 1.25 : Math.max(guia ? 0.6 : 0.35, 1 - Math.max(0, y - piso) * (guia ? 0.1 : 0.18)));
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
    desposar();
    mezclador?.update(dt);
    if (j?.peso > 0) surfear();
    quitarPoseBana();
    mezcladorBana?.update(j ? dt : dt * 0.3);
    if (mezcladorBana) posarBana();
    for (const m of mezcladoresPerros) m.update(dt);
    mundo?.animar(dt);
    const tiempo = j ? climaInfinito(j.recorrido, j.infinito) : { noche: 0, lluvia: 0 }; // fuera del infinito es climaEn
    if (j) tiempo.neon = j.neon;
    clima(tiempo, dt);
    const vivo = j && j.muerto === undefined;
    efectos.actualizar(dt, homer, vivo ? j.poder : undefined, vivo ? j.velocidad : 0, ahorro || quietud.matches, quietud.matches);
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
function medir(dura) {
  if (dura > 1000) return void (muestras = []); // carga o pestaña en segundo plano: no es un tirón del juego
  muestras.push(dura);
  const resumen = resumenCuadros(muestras);
  if (!resumen) return;
  muestras = [];
  const { render: { triangles, calls }, memory: { geometries, textures }, programs } = renderer.info;
  // si mallas, texturas o sombreadores suben en plena carrera, algo se está creando o subiendo a la GPU
  medidor.textContent = `${resumen.fps} fps (peor ${resumen.peor} ms)\n${Math.round(triangles / 1000)} mil triángulos\n${calls} piezas\n`
    + `GPU: ${geometries} mallas · ${textures} texturas · ${programs.length} sombreadores\n`
    + `nitidez ${renderer.getPixelRatio()} · ✨ ${post.activo() ? 'sí' : 'no'} · ahorro ${ahorro ? 'sí' : 'no'}\n${j ? NIVELES[j.nivel - 1] : 'menú'}`;
}
renderer.setAnimationLoop(() => {
  const ahora = performance.now(), dura = ahora - antes;
  antes = ahora;
  if (medidor) renderer.info.reset();
  cuadro(Math.min(reloj.getDelta(), 0.05));
  if (medidor) medir(dura);
  vigilar(dura);
});

// Al cargar se compila cada sombreador y se sube a la GPU todo lo que la partida puede mostrar
// (los cuatro escenarios, cada objeto, las dos versiones de cada modelo); si no, se haría la primera
// vez que algo aparece, a media carrera, y eso es un tirón
async function calentar() {
  const prueba = new THREE.Group();
  prueba.add(...TIRADOS.map(f => f()), valla(), hueco(), callejero(), marca(), rampa(), trampolin(), chapa(), tablaSuelta(), malta(),
    ...Array.from({ length: BUSETAS }, (_, i) => buseta(i)), busCruza(1), carro(), charco(),
    ...vehiculos().flatMap(([tipo, largo, alto]) => tipo === 'movil' ? [larga(1, largo, true)] : alto ? [cava(largo)] : [0, 1, 2].map(i => larga(i, largo))),
    ...Object.values(PODERES).map(f => f()), ...[...palabraDe(metas.reto.fecha)].map(letraSuelta), tokenPirata(),
    sombra(2.5, 1, true));
  prueba.traverse(o => { o.visible = true; }); // la luz de cruce nace apagada y también hay que prepararla
  prueba.visible = false;
  escena.add(prueba);
  tablaEmpanada.visible = true; // va dentro de Homer: se sube con él
  // las dos variantes de cada sombreador: dibujando en el posprocesado y directo en pantalla (sin ✨ o en ahorro),
  // con cada escenario a la vista (con su niebla y su cielo: se compilan tal como se usarán)
  const destino = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType });
  for (const nivel of NIVELES.keys()) {
    mundo.mostrar(nivel + 1);
    renderer.setRenderTarget(destino);
    const conPost = renderer.compileAsync(escena, camara);
    renderer.setRenderTarget(null);
    await Promise.all([conPost, renderer.compileAsync(escena, camara)]);
  }
  mundo.mostrar(1);
  // subir mallas y texturas: se dibuja todo una vez en un cuadro pequeño, sin recortar lo que queda fuera de cámara
  // y con las dos versiones de cada modelo a la vez (sin await en medio: el juego no llega a mostrarlo)
  const recortados = [], lods = [];
  prueba.visible = true;
  escena.traverse(o => {
    if (o.frustumCulled) { o.frustumCulled = false; recortados.push(o); }
    if (o.isLOD && o.autoUpdate) { o.autoUpdate = false; lods.push(o); for (const l of o.levels) l.object.visible = true; }
  });
  efectos.ensayo(true);
  renderer.setRenderTarget(destino);
  for (const nivel of NIVELES.keys()) { mundo.mostrar(nivel + 1); renderer.render(escena, camara); }
  efectos.ensayo(false);
  renderer.setRenderTarget(null);
  mundo.mostrar(1);
  for (const o of recortados) o.frustumCulled = true;
  for (const o of lods) o.autoUpdate = true;
  escena.remove(prueba);
  tablaEmpanada.visible = false;
  destino.dispose();
}

cargar().then(calentar).then(() => {
  aplicarAhorro();
  for (const id of ['jugar', 'abrirTienda', 'abrirMisiones', 'abrirPerfil', 'abrirRecords']) $(id).disabled = false;
  irAlMenu();
})
  .catch(e => { console.error(e); $('jugar').textContent = 'No cargaron los modelos'; });

if (location.hostname === 'localhost') window.depurar = { empezar, ganar, pausar, irAlMenu, abrirTienda, abrirMisiones, abrirPerfil, abrirRecords, mover, usarTabla, usarVentaja, revivir, paso, crear, cortar: forzarCorte, estado: () => j, objetos: () => objetos,
  cuadro: (segundos = 1 / 60) => cuadro(segundos), camara, homer, sombra: sombraHomer, sfx: sfxCargados }; // cuadro: avanza juego y animaciones a mano
