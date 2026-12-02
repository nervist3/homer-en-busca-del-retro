import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { PUNTOS_POR_SEGUNDO, NIVELES, MEJORAS, PRECIOS, PRECIO_TABLA, PRECIO_VENTAJA, VENTAJA, velocidadMundo, MINIMA_LENTA, ALTURA_TRAMPOLIN, DURA_TABLA, duracionDe, leerMejoras, comprar, nivelDe, loQueFalto, faltaMarca, AVISO_MARCA, choca, COMBO, premioRaspando, premioCaja, FICHAS_JEFE, ladeoCamara, aperturaDe, sacudida, DEFORMA, deformacion, pisoBajo, RACHA, siguienteRacha, graciaAlAterrizar, reintentaConEspacio, alturaCamara, DESLIZ, restoDesliz, pisada, CAIDA_ALTA, caidaRapida, resumenCuadros, nitidez, vigilarFluidez, estallidoDe, PLAZO_REVIVIR, restoRevivir, velocidadReal, cruza, ANCHO, SEGUIR, SALTO, GRAVEDAD, IMPULSO, BAJADA, velocidadDe, volar, duracionSalto, zancadaDe, SPRINT, ladeoCuerpo, seguirCamara, zDeChoque, seApoya, VUELO, vueloChoque, COYOTE, puedeSaltar, premioRacha, RACHA_LARGA, hayFuegos, gestoNuevo, pasarGesto, porUnPelo, trotePerro, brincoPerro, caidaChapa } from './logica.js';
import { TECHO, techoDe, FACTOR_MOVIL, CALMA, calentamiento, contacto, siguienteTramo, arcoZapatos, vehiculos, MALTA_DESDE, aLimpiar, RADIO_TABLA, huecoDe, PRIMER_EVENTO } from './tramos.js';
import { conjunto, multiplicador, palabraDe, leerMetas, avanzar, recogerLetra, abrirCaja, costoRevivir, PRECIO_MALTA, comprarMalta, cobrarDiario, lograr, LOGROS, DIARIO, DISENOS, eventoDe, elegirDiseno, ESTELAS, elegirEstela, avanzarEvento, cobrarEvento, LOGRO_RACHA, LOGRO_PELOS, anotarPartida, anotarInfinito, infinitoAbierto, EMPANADAS, elegirEmpanada, anotarRecord, fechaDe, CAJAS, PRIMERA_CAJA, CAJA_CADA, sorteoCaja, abrirPendiente } from './metas.js';
import { TABLAS_NUEVAS, tablaDiseno, TIRADOS, valla, buseta, larga, rampa, marca, chapa, hueco, callejero, trampolin, PODERES, busCruza, malta, cofre, letraModelo, BUSETAS, carro, cava, charco, luzCruce } from './piezas.js';
import { giroDe, maniobra, destella, LUZ } from './ruedas.js';
import { factorDe, estorba, conModelo, BUS_RUEDAS, MOTO, ACERCA, LARGO_SUELTO, FRENTE_SUELTO, techoSuelto } from './marcha.js';
import { buscarCorte, iniciar, avanzarCorte, ventana } from './cortes.js';
import { crearClima } from './clima.js';
import { crearEscenarios, letrero } from './escenarios.js';
import { cargarModelos, modelo, detalle } from './modelos3d.js';
import { volarChapa, anunciar, confeti, saltar, rayos, fogonazo, destelloInfinito } from './hud.js';
import { crearPost } from './post.js';
import { crearEfectos } from './efectos.js';
import { crearDistintivos } from './poderes.js';
import { sombra, sombraGuia, contorno, curvaLado, luzNoche, CURVA } from './graficos.js';
import { modoCurva, hayCurva, nuevaCurva, avanzarCurva } from './curva.js';
import { sonidos, activar, callar, estaMudo, alternarMudo, sfxCargados, motor } from './sonido.js';
import { musica, decir, callarVoz, precargarAudio, estadoMusica } from './musica.js';
import { VOCES } from './voces.js';
import { VINETAS, CAPITULOS, FINAL, imagenDe, ALBUM, estampaAbierta, estampas } from './historia.js';
import { PLANOS, encuadreMenu, posePerro } from './menu.js';
import { quietos } from './perros.js';
import { crearApertura } from './apertura.js';
import { crearVitrina } from './tienda3d.js';
import { TRUCO_PUNTOS, atributoDe, radioExplosion, radioImanTabla, radioImanLetras, factorMundoTabla, factorTruco, valorChapa, factorGiro, aguantaRoce, chapasPorSalto, vidasTabla, factorSalto, factorCajas } from './atributos.js';
import { COSTADO, MONTAR, LADEO, GROSOR, PLANTA, OLA, GIRO, ola, montar, ladeoEmpanada } from './empanada.js';
import { peligros, elegirCarril, acrobacia, MIRA_PASEO, tiroDe, SUELTA, FIN, panicoDe, ZANCADA, CAMBIO_DURA, FUNDIDO, FASE_CAMBIO, acercar, pesosBana, tanda, esperaTiro, libreEn, TIRA_DESDE, patronCarita, zigzag, CARITA_ALTA, enEvento } from './bana.js';
import { sortearTruco, inclinacionTabla, trucoTabla, culebra, CULEBREA } from './tablas.js';
import { FESTEJO, velocidadInfinito, velocidadSolo, enVuelta, climaInfinito, proximoToken, CERCA_TOKEN, seEscapa, INTRO_TOKEN, introToken } from './infinito.js';
import { tokenPirata, animarToken, tokenEsperanza } from './token.js';

const VERSION = 130;//se ve en el menú: sirve para saber si el celular ya cargó los cambios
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
const TRASTABILLA = 0.5;     // lo que se ve tropezar (lo mismo que la viñeta del golpe); TROPIEZO es la jugabilidad
const ATERRIZA = 0.4;        // lo que tarda en absorber la caída y volver a correr (Caida_A_Carrera)
const LEVANTA = 0.34, BAJA_EMPANADA = 0.47, SUBE_TABLA = 0.37, BAJA_TABLA = 0.34; // lo que duran esas transiciones
const RODAR = 0.55;          // voltereta al caer de un techo
const CAPITULO = 3.8;        // segundos de la tarjeta al llegar a un escenario
const BURLA = 2.2;           // segundos de burla de Bana
const INTRO = 4.2;           // el robo de los perros, una vez por sesión
const SALIDA = 3.4;         // la escena de arranque desde el menú (un toque la salta)
const ESPERA = 500;          // ms sin botones al perder, para que no cuente un toque de la carrera
const PISTAS = [[3, 'Desliza a los lados: las busetas no se saltan, se esquivan'], [45, 'Desliza hacia arriba para saltar'], [90, 'Desliza hacia abajo para deslizarte'],
  [135, 'Sube por las rampas amarillas y corre por los techos'], [185, 'Toca dos veces para usar tu tabla: aguanta un choque']];
const PODER = {
  monster: { nombre: 'Monster', icono: '⚡', color: 0x6dff3b }, empanada: { nombre: 'Empanada voladora', icono: '🥟', color: 0xe9a83c }, verity: { nombre: 'VERITY', icono: '🙂', color: 0xffd500 },
  iman: { nombre: 'Desodorante', icono: '🧲', color: 0x1fa7e0 }, zapatos: { nombre: 'Súper zapatos', icono: '👟', color: 0xe0392f },
  doble: { nombre: 'Puntos x2', icono: '✖2', color: 0x8d3fd1 }, tabla: { nombre: 'Tabla', icono: '🛹', color: 0x2f9d62 },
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
const MIRA_Y = 1.1; // a qué altura mira la cámara, 6 m por delante de Homer
camara.position.set(0, 4.8, 6.2); // alta: los obstáculos se ven llegar por encima de Homer
camara.lookAt(0, MIRA_Y, -6);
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
let distintivos; // cómo se ve cada poder en Homer (necesita su modelo)
const CAMARA = camara.position.clone();
const CAIDA = 1.2;           // segundos entre el choque y la pantalla final
const RETIRO = 3;            // metros que la cámara se echa atrás al salir Homer despedido: se ve entero y no pegado abajo
const arco = {};             // trayectoria del choque (logica.js)

// ---------- la tabla 67 y las letras del reto ----------
function crearDiseno(id) {
  // el globo azul con el 67, acostado bajo los pies
  if (TABLAS_NUEVAS.includes(id)) return tablaDiseno(id);
  if (id === 'clasica') return modelo('globo67', { ancho: 1.7, alto: 0.12, largo: 0.95, giro: [-Math.PI / 2, 0, 0], centrado: true });
  const { fondo, borde, tinta, franjas = [] } = DISENOS.find(d => d.id === id);
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 0.95), new THREE.MeshLambertMaterial({ color: borde }));
  const cara = letrero('67', 1.54, 0.79, { fondo, color: tinta, tam: 0.8 });
  cara.rotation.x = -Math.PI / 2;
  cara.position.y = 0.056;
  // franjas a los dos lados del 67
  const rayas = franjas.flatMap((color, i) => [-1, 1].map(lado => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 0.8), new THREE.MeshBasicMaterial({ color }));
    m.position.set(lado * (0.72 - i * 0.11), 0.062, 0);
    return m;
  }));
  return new THREE.Group().add(base, cara, ...rayas);
}
const disenosHechos = {};
const vestirTabla = (id = metas.diseno) => tabla.clear().add(disenosHechos[id] ??= crearDiseno(id));
// la empanada voladora con la apariencia elegida: el mismo modelo con su material teñido (los de la calle no cambian)
const pieles = {};
function vestirEmpanada(id = metas.empanada) {
  const piel = EMPANADAS.find(e => e.id === id) ?? EMPANADAS[0];
  tablaEmpanada.traverse(o => {
    if (!o.isMesh || o.userData.contorno) return;
    const base = o.userData.piel ??= o.material;
    o.material = !piel.tinte ? base : pieles[`${piel.id} ${base.uuid}`] ??= Object.assign(base.clone(), {
      color: new THREE.Color(piel.tinte), emissive: new THREE.Color(piel.brillo ?? 0x000000) });
  });
}
const tablaSuelta = () => modelo('globo67', { ancho: 1.4, alto: 0.7, largo: 0.12, centrado: true });
const letraSuelta = ch => { const g = new THREE.Group(); g.add(letraModelo(ch)); g.scale.setScalar(1.15); return g; };
let tabla;

// ---------- tu carrera más larga, pintada en la pista ----------
const marcaPista = new THREE.Group();
{
  const franja = letrero('TU RÉCORD', 7.2, 2, { fondo: '#ffd21e', color: '#111', tam: 0.7 });
  franja.rotation.x = -Math.PI / 2;
  franja.position.y = 0.04;
  const palo = new THREE.BoxGeometry(0.14, 2.2, 0.14), oro = new THREE.MeshBasicMaterial({ color: 0xffd21e });
  marcaPista.add(franja, ...[-3.75, 3.75].map(x => { const m = new THREE.Mesh(palo, oro); m.position.set(x, 1.1, 0); return m; }));
}
marcaPista.visible = false;

// ---------- sombras de los personajes ----------
const sombraDe = (ancho, largo) => { const s = sombra(ancho, largo); escena.add(s); return s; };
const sombraHomer = sombraGuia(1.6, 1.3), sombraBana = sombraDe(1.8, 1.5);
escena.add(sombraHomer, marcaPista);
const sombraPerros = [sombraDe(1, 1.4), sombraDe(1, 1.4)];

// ---------- Bana ----------
const bana = new THREE.Group();
bana.position.set(0, 0, -20);
bana.scale.setScalar(1.2);
escena.add(bana);

// ---------- objetos ----------
const MANO_Z = -20;          // desde donde tira Bana
const EN_MANOS = -0.12;      // base de lo que sostiene respecto a las muñecas: la agarra, no le flota encima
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
  // en el Modo Infinito no está Bana: cae directo sobre su marca con la misma anticipación
  if (j?.infinito !== undefined) {
    if (!u.visto) { u.visto = true; if (u.cafetera) sonidos.avisoCafetera(); }
    if (t === 1 && u.cafetera && !u.cayo) { u.cayo = true; sonidos.golpeCafetera(); }
    const falta = 1 - t;
    cosa.position.set(0, quietud.matches ? 0 : 6.5 * falta * falta, 0);
    cosa.rotation.x = quietud.matches ? 0 : falta * 6;
    return;
  }
  if (!u.visto) {
    u.visto = true;
    if (u.cafetera) sonidos.avisoCafetera();
    if (Math.random() < 0.12) hablar('Bana', u.cafetera ? 'cafetera' : 'lanzar', { prioridad: 0 });
  }
  if (t < FIN) tiroT = Math.min(tiroT, t);
  if (t < SUELTA) {
    cosa.position.set(manoBana.x - m.position.x, manoBana.y + EN_MANOS, manoBana.z - m.position.z);
    cosa.rotation.x = 0;
    return;
  }
  if (u.sx === undefined) { // se suelta aquí: desde ahí vuela aunque Bana se cambie de carril
    u.sx = manoBana.x; u.sy = manoBana.y + EN_MANOS; u.sz = manoBana.z;
    if (!u.cafetera) sonidos.lanzar();
  }
  if (t === 1 && u.cafetera && !u.cayo) { u.cayo = true; sonidos.golpeCafetera(); }
  const v = (t - SUELTA) / (1 - SUELTA), falta = 1 - v;
  cosa.position.set((u.sx - m.position.x) * falta, u.sy * falta + Math.sin(Math.PI * v) * 2.5, (u.sz - m.position.z) * falta);
  cosa.rotation.x = falta * 12;
}
let objetos = [];
const CRUCE_PERRO = [-31, -13]; // [empieza a moverse, termina], en z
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
  luz.position.set(Math.sign(o.carril - o.desde) * (o.modelo === MOTO ? 0.4 : 0.72), bajo ? 0.65 : 1, bajo ? 0.1 : 0.9);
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
  crear(conModelo({ clase: 'obstaculo', tipo: 'bloque', f, carril: j.carril === 0 ? 1 : 0, d: j.recorrido + (min + 2) / f }, 0));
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
    : o.clase === 'cofre' ? cofre(o.tipo)
    : o.clase === 'token' ? tokenPirata()
    : o.clase === 'ficha' ? PODERES.verity()
    : o.clase === 'trampolin' ? trampolin()
    : o.clase === 'charco' ? charco()
    : o.tipo === 'tabla' ? tablaSuelta() : PODERES[o.tipo]();
  const z = (j.recorrido - o.d) * factorDe(o);
  if (o.clase === 'chapa' && !quietud.matches) m.rotation.y = o.d * 0.28; // la fila gira en ola, no todas a la vez
  m.position.set(o.carril * ANCHO, (o.y ?? (o.clase === 'obstaculo' ? 0 : 1.1)) + (o.cae ? caidaChapa(z, quietud.matches) : 0), z);
  if (SOLIDOS.includes(o.tipo) || o.tipo === 'carro') {
    const s = sombra(2.5, o.largo + 0.9, true);
    s.position.set(0, 0.05, -o.largo / 2);
    m.add(s);
  } else if (o.tipo !== 'bajo' && o.tipo !== 'hueco' && o.clase !== 'token' && o.clase !== 'charco') { // lo que se recoge y las vallas; si está sobre un techo la sombra cae en él (el token es uno solo y flota sobre un hueco)
    const suelto = o.tipo === 'bloque' ? LARGO_SUELTO[o.modelo] : undefined; // su sombra va de la trompa a la cola
    const s = sombra(...(suelto ? [o.modelo === MOTO ? 1.2 : 2.4, suelto + 0.4] : o.tipo === 'alto' ? [2.4, 0.9] : o.clase === 'chapa' ? [0.7, 0.5] : o.clase === 'obstaculo' ? [2.4, 1.8] : [1.1, 0.8]));
    if (suelto) s.position.z = FRENTE_SUELTO - suelto / 2;
    const piso = o.piso ?? (o.clase !== 'obstaculo' && o.y > TECHO ? TECHO : 0); // `piso`: sobre qué techo va (tramos.js)
    // una chapa a más de 1,2 m de su piso (arcos, vuelos) va sin sombra, igual que las de rampas; en ahorro, ninguna
    if (!(o.clase === 'chapa' && (ahorro || o.cae || o.rampa || o.y - (o.piso ?? 0) > 1.2))) {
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
  // las poses (salto, deslizamiento, aterrizaje, caída por choque...) no corren solas: posar() les pone el instante exacto
  a.timeScale = nombre in POSES ? 0 : 1;
  a.play();
  if (actual) actual.crossFadeTo(a, nombre.startsWith('esquive') ? 0.06 : nombre.startsWith('carril') ? 0.1 : nombre === 'correr' && (actual === anim.deslizar || actual === anim.rodar) ? 0.24 : nombre === 'deslizar' ? 0.06 : nombre === 'aterrizar' || nombre === 'tropezon' ? 0.1 : 0.12, false); // el esquive es corto: entra rápido
  actual = a;
}
// empieza la animación sin mezclarla con la anterior
function ponerAnim(nombre) { actual = null; mezclador.stopAllAction(); animar(nombre); }
// [avance del movimiento 0..1, segundo de la animación]
// clave: [nombre del clip, segundos]
const TRANSICIONES = {
  empanadaSubir: 'Empanada_Subir', empanadaBajar: 'Empanada_Bajar', carrilIzq: 'Carril_Izq', carrilDer: 'Carril_Der',
  caidaCarrera: 'Caida_A_Carrera', tablaSubir: 'Tabla_Subir', tablaBajar: 'Tabla_Bajar', tablaAgacharse: 'Tabla_Agacharse',
  deslizarCarrera: 'Deslizar_A_Carrera', arranque: 'Arranque_Sprint', revivirLevantar: 'Revivir_Levantarse', // los tres son nuevos (v2)
};
const POSES = {
  empanadaSubir: [[0, 0], [1, 0.6]], empanadaBajar: [[0, 0], [1, 14 / 30]], carrilIzq: [[0, 0], [1, 0.3]], carrilDer: [[0, 0], [1, 0.3]],
  caidaCarrera: [[0, 0], [1, 10 / 30]], tablaSubir: [[0, 0], [1, 11 / 30]], tablaBajar: [[0, 0], [1, 10 / 30]], tablaAgacharse: [[0, 0], [1, 0.6]],
  deslizarCarrera: [[0, 0], [1, 10 / 30]], arranque: [[0, 0], [1, 16 / 30]],
  saltoCompleto: [[0, 0], [1, 22 / 30]], saltoLargo: [[0, 0], [1, 18 / 30]], saltoAterrizaje: [[0, 0], [1, 12 / 30]],
  tablaSalto: [[0, 0], [1, 1]],                                          // un segundo de clip = el salto entero
  saltar: [[0, 0], [0.2, 2 / 30], [0.5, 4 / 30], [1, 4 / 30]],             // despega y recoge las rodillas (Cascadeur)
  deslizar: [[0, 0], [0.1, 4 / 30], [0.87, 8 / 30], [1, 12 / 30]],          // baja rápido, pasa tendido bajo la valla y se levanta
  aterrizar: [[0, 0], [0.45, 2 / 30], [1, 6 / 30]],                         // el fondo de las rodillas, ya terminado el fundido
  empanada: [[0, 0], [1, 40 / 30]],                                          // sigue a la ola: estirado arriba, agachado abajo
  caer: [[0, 0], [1, 36 / 30]],                                             // choque: sale volando, rebota y queda tendido (dura CAIDA)
  caerQuieto: [[0, 0], [0.75, 26 / 30], [1, 26 / 30]],                      // «reducir movimiento»: cae sentado y se tiende
  tropezon: [[0, 0], [1, 14 / 30]],                                         // se va de boca, aguanta y sigue corriendo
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
  const costado = j.montado ? COSTADO : 0;
  const ladeo = j.esquive > 0 && !enTabla && !j.montado ? 0.35 : 1; // la animación de esquive ya se inclina sola
  // sobre la empanada se inclina mucho más, hacia la curva
  const lado = j.montado ? -j.ladeo * LADEO
    : j.esquive > 0 && !quietud.matches ? ladeoCuerpo(1 - j.esquive / ESQUIVE, j.carril - j.antes, actual === anim.esquiveIzq || actual === anim.esquiveDer || actual === anim.carrilIzq || actual === anim.carrilDer)
    : THREE.MathUtils.clamp(-falta * 0.22, -0.35, 0.35) * ladeo;
  homer.rotation.z += (lado - homer.rotation.z) * suave;
  homer.rotation.y += (costado + THREE.MathUtils.clamp(-falta * 0.25, -0.45, 0.45) * ladeo - homer.rotation.y) * suave;
  // al saltar se estira y al caer se aplasta un instante
  j.aplaste = Math.max(0, j.aplaste - dt);
  j.estira = Math.max(0, j.estira - dt);
  const [ancho, alto] = deformacion(j.aplaste, j.estira, quietud.matches);
  homer.scale.set(ancho, alto, ancho);
}
// ---------- la empanada voladora ----------
let tablaEmpanada; // la tabla: va dentro de Homer, así se inclina y gira con él
let modeloHomer; // el dibujo de Homer dentro de «homer»
let curvaBrazos; // giros de brazos y cabeza al cambiar de carril
let dedos; // las puntas de los pies, al cargar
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
// deja los pies justo sobre la empanada, también al ladearse en las curvas (la empanada va dentro de Homer)
function surfear() {
  pies.set(0, Infinity, 0);
  for (const d of dedos) {
    d.updateWorldMatrix(true, false);
    homer.worldToLocal(dedo.setFromMatrixPosition(d.matrixWorld));
    pies.x += dedo.x / 2; pies.z += dedo.z / 2;
    pies.y = Math.min(pies.y, dedo.y); // el pie más bajo: al bajarse ya corre y el otro va en el aire
  }
  // los pies quedan en la empanada (o en el piso) aunque la animación los suba
  const planta = pies.y - PLANTA;
  homer.position.y = j.pie - planta * homer.scale.y;
  tablaEmpanada.position.set(pies.x, planta - subida.alto / homer.scale.y - GROSOR * subida.tam + 0.018, pies.z); // 0.018: el lomo es curvo y los pies quedaban flotando
}
// la tabla va justo bajo los pies: Homer se asienta sobre ella aunque la postura suba o baje
function surfTabla() {
  pies.set(0, Infinity, 0);
  for (const d of dedos) for (const h of [d, d.parent]) { // el centro de la tabla, entre tobillos y puntas
    h.updateWorldMatrix(true, false);
    homer.worldToLocal(dedo.setFromMatrixPosition(h.matrixWorld));
    pies.x += dedo.x / 4; pies.z += dedo.z / 4;
    if (h === d) pies.y = Math.min(pies.y, dedo.y);
  }
  const planta = pies.y - PLANTA;
  homer.position.y = j.pie - planta * homer.scale.y;
  homer.updateMatrixWorld(true);
  homer.localToWorld(dedo.set(pies.x, planta, pies.z));
  tabla.position.set(dedo.x, j.pie - 0.07 - j.caeTabla, dedo.z);
}
// en el fundido de correr a deslizarse (y de vuelta) los pies pasan unos centímetros bajo el piso: Homer sube lo que falte
function pisar() {
  let falta = 0;
  for (const d of dedos) {
    d.updateWorldMatrix(true, false);
    falta = Math.max(falta, PLANTA - homer.worldToLocal(dedo.setFromMatrixPosition(d.matrixWorld)).y);
  }
  homer.position.y = j.pie + falta * homer.scale.y;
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
// sus clips de Cascadeur. Los de BANA_PARTES van en dos acciones (piernas y torso): al lanzar, el torso lo toma el tiro
const BANA_PARTES = { correr: 'Run_Base', burla: 'Run_Taunt', panico: 'Panic_Run', izq: 'Lane_Switch_L', der: 'Lane_Switch_R' };
const QUIETA = { burla: 5 / 30, panico: 14 / 30 }; // «reducir movimiento»: el torso se queda en esta pose, sin saludar ni aletear
const cambio = { lado: '', izq: 0, der: 0 }, pesos = {}; // el cambio de carril en curso y el reparto de cada cuadro
let mezcladorBana, animBana, manosBana, banaSuelta = false; // banaSuelta: corriendo (si no, burlándose parada o atrapada)
// de entre sus manos sale lo que tira
function seguirManos() {
  manosBana[0].getWorldPosition(manoBana);
  manoBana.add(manosBana[1].getWorldPosition(otraMano)).multiplyScalar(0.5);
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
  const [correr, cascadeur, extra, trucos, esquives, nuevas, deTabla, transiciones, transicionesV2, saltosV2, villano, banaClips, burla, piks, ganda, banaV2] = await Promise.all(['homer/homer_correr', 'homer/homer_cascadeur', 'homer/homer_extra', 'homer/homer_trucos', 'homer/homer_esquive', 'homer/homer_anim2', 'homer/homer_tabla', 'homer/homer_transiciones', 'homer/homer_transiciones_v2', 'homer/homer_salto_v2', 'bana/bana_correr', 'bana/bana_cascadeur', 'bana/bana_burla', 'piks/piks_correr', 'ganda/ganda_correr', 'bana/bana_transiciones_v2']
    .map(n => loader.loadAsync(`modelos/${n}.glb`)));
  [piks, ganda].forEach((gltf, i) => {
    const m = vestir(perros[i].grupo, gltf);
    const clips = quietos(m, gltf.scene, gltf.animations[0]);
    perros[i].acciones = { correr: m.clipAction(gltf.animations[0]), ...Object.fromEntries(Object.entries(clips).map(([id, c]) => [id, m.clipAction(c)])) };
    perros[i].acciones.reposo.time = i * 1.3; // que no se muevan a la vez
    perros[i].acciones.correr.play();
    perros[i].modelo = gltf.scene;
    mezcladoresPerros.push(m);
  });
  mezcladorBana = vestir(bana, villano);
  const suya = caderas(villano.animations[0]).values, baseBana = [suya[0], suya[2]];
  const deBana = nombre => enSitio(banaClips.animations.find(c => c.name === nombre), baseBana);
  const unaVez = a => { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; return a; };
  animBana = {
    ...Object.fromEntries(Object.entries(BANA_PARTES).map(([id, nombre]) => {
      const clip = deBana(nombre);
      return [id, [false, true].map(torso => mezcladorBana.clipAction(parte(clip, torso)))];
    })),
    lanzar: mezcladorBana.clipAction(parte(deBana('Throw_Cafetera'), true)),
    atrapado: unaVez(mezcladorBana.clipAction(deBana('Caught_Defeat'))),
    parado: mezcladorBana.clipAction(enSitio(burla.animations[0])), // burlándose, de frente
    // salto y deslizamiento hechos en Cascadeur: mandan sobre la carrera mientras pasa por encima o por debajo de una valla
    saltar: mezcladorBana.clipAction(enSitio(banaV2.animations.find(c => c.name === 'Bana_Salto'), baseBana)),
    deslizar: mezcladorBana.clipAction(enSitio(banaV2.animations.find(c => c.name === 'Bana_Deslizar'), baseBana)),
  };
  for (const a of Object.values(animBana).flat()) a.play();
  for (const a of [...animBana.izq, ...animBana.der]) unaVez(a);
  animBana.lanzar.timeScale = 0;
  manosBana = ['LeftHand', 'RightHand'].map(n => villano.scene.getObjectByName(n));
  banaCorre();
  mezclador = vestir(homer, correr);
  modeloHomer = correr.scene;
  distintivos = crearDistintivos(escena, homer, correr.scene, efectos); // antes de animar: los zapatos se calzan en reposo
  dedos = ['LeftToeBase', 'RightToeBase'].map(n => correr.scene.getObjectByName(n));
  curvaBrazos = posador(correr.scene, GIRO);
  tablaEmpanada = modelo('empanada', { ancho: 2, alto: GROSOR });
  tablaEmpanada.visible = false;
  homer.add(tablaEmpanada);
  const { values } = caderas(correr.animations[0]);
  const base = [values[0], values[2]]; // todas parten del mismo punto que la carrera
  const clip = (lista, patron) => mezclador.clipAction(enSitio(lista.find(c => patron.test(c.name)), base));
  // retocadas en Blender (homer_anim2, mismos tiempos); para volver a las de Meshy, pon RETOCADAS en false
  const RETOCADAS = true;
  const de = (lista, patron, nombre) => RETOCADAS ? clip(nuevas.animations, new RegExp(`^h2_${nombre}$`, 'i')) : clip(lista, patron);
  const hecho = nombre => clip(cascadeur.animations, new RegExp(`^${nombre}$`)); // hechos en Cascadeur (modelos/v2/sprint_homer.py)
  anim = {
    empanada: hecho('Empanada_Surf'), correr: hecho('Run_Sprint'), saltar: hecho('Jump_Rise'), caida: hecho('Fall_Loop'), aterrizar: hecho('Land_Impact'), deslizar: hecho('Roll_Fast'),
    caer: hecho('Crash_Knockback'), caerQuieto: hecho('Crash_Calm'), tropezon: hecho('Stumble'), reposo: clip(extra.animations, /idle/i), celebrar: de(extra.animations, /victory/i, 'celebrar'),
    rodar: de(trucos.animations, /roll/i, 'rodar'), voltereta: de(trucos.animations, /backflip/i, 'voltereta'),
    esquiveIzq: clip(esquives.animations, /esquive_izq/i), esquiveDer: clip(esquives.animations, /esquive_der/i),
  };
  // sobre la tabla tiene las suyas (modelos/v2/tabla_homer.py), con los pies ya en su sitio
  for (const [clave, nombre] of [['tablaSurf', /^Tabla_Surf/], ['tablaSalto', /^Tabla_Salto/]]) anim[clave] = clip(deTabla.animations, nombre);
  // los pasos de una animación a otra (modelos/homer/homer_transiciones.glb): empiezan y acaban exactamente en la pose vecina
  // (homer_transiciones_v2.glb, hechos en Cascadeur, tiene prioridad; Carril_Izq/Der y Tabla_Agacharse siguen en el primero)
  for (const [clave, nombre] of Object.entries(TRANSICIONES)) anim[clave] = clip(transicionesV2.animations.some(c => c.name === nombre) ? transicionesV2.animations : transiciones.animations, new RegExp(`^${nombre}$`));
  // el salto completo, en Cascadeur (homer_salto_v2.glb): despega, recoge, cae y se queda listo para aterrizar
  for (const [clave, nombre] of [['saltoCompleto', 'Salto_Completo'], ['saltoLargo', 'Salto_Largo'], ['saltoAterrizaje', 'Salto_Aterrizaje']]) anim[clave] = clip(saltosV2.animations, new RegExp(`^${nombre}$`));
  anim.celebrar = clip(transicionesV2.animations, /^Victoria_Homer$/); // festejo nuevo en Cascadeur (bucle)
  anim.revivirLevantar.setLoop(THREE.LoopOnce, 1); // se levanta y se queda en la pose de carrera hasta que acabe la cuenta
  anim.revivirLevantar.clampWhenFinished = true;
  animar('reposo');
}

// ---------- Bana en carrera ----------
// altura de lo que haya bajo un punto de la pista
function techoEn(x, z, sueltos) {
  let alto = 0;
  for (const o of objetos) {
    if (Math.abs(o.m.position.x - x) > 1.1) continue;
    const frente = o.m.position.z - z;
    if (sueltos && !o.fuera && techoSuelto(o) && cruza(frente, frente, o.largo)) alto = Math.max(alto, techoSuelto(o));
    if (!SOLIDOS.includes(o.tipo)) continue;
    if (frente < -0.5 || frente - o.largo > 0.5) continue;
    alto = Math.max(alto, techoDe(o) * (o.tipo === 'rampa' ? Math.min(1, Math.max(0, frente / o.largo)) : 1));
  }
  return alto;
}
const peligro = [Infinity, Infinity, Infinity], tiro = {}, acro = {}; // se reescriben en cada cuadro
const BRINCO_BANA = 1.7; // metros que sube Bana al saltar
const ECHADO = 1.55, LOMO = 0.4, APLASTE = 0.35; // deslizando: se echa atrás (radianes), sube para no hundir la espalda y se aplana para caber
const SUDOR = { n: 1, fuerza: 0.8, tam: 0.16, vida: 0.45, sube: 1.5 };
const PANICO = VOCES.Bana.azar[0][0]; // «¡No disparen, soy estúpido!»
function moverBana(dt) {
  const calma = quietud.matches;
  // lanzamiento: anticipación con el objeto en alto y latigazo al soltar (bana.js)
  tiroDe(tiroT, tiro);
  tiroT = Infinity;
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
  bana.rotation.y = -0.25 * j.atras * (1 - tiro.peso); // un poco de medio lado: se le ve más la cara
  // carril: mira por delante y se va a uno libre en vez de atravesar los vehículos (bana.js)
  j.banaQuieto += dt;
  const vista = Math.max(14, j.velocidad * 0.9);
  const carril = elegirCarril(peligros(objetos, j.recorrido, bana.position.z, vista + MIRA_PASEO, peligro), j.banaCarril, j.banaQuieto, Math.random, vista);
  if (carril !== j.banaCarril) {
    if (!calma) esquivar(carril < j.banaCarril ? 'izq' : 'der');
    j.banaCarril = carril;
    j.banaQuieto = 0;
  }
  const falta = carril * ANCHO - bana.position.x;
  bana.position.x += falta * Math.min(1, dt * 6);
  bana.rotation.z = THREE.MathUtils.clamp(-falta * 0.12, -0.15, 0.15); // se ladea un poco hacia donde va (el clip hace el resto)
  const cerca = MANO_Z + (j.jefe ? (FICHAS_JEFE - j.jefe.faltan) * 2.3 : 0); // cada carita lo acerca
  bana.position.z += (cerca - bana.position.z) * Math.min(1, dt * 3);
  const suelo = techoEn(bana.position.x, bana.position.z);
  // sube casi al instante (si no, se le hunden las piernas en la rampa) y baja suave
  j.banaPiso += (suelo - j.banaPiso) * Math.min(1, dt * (suelo > j.banaPiso ? 40 : 9));
  // vallas, huecos y demás: salta o pasa deslizando en vez de atravesarlos (en un techo no le estorban)
  acrobacia(j.banaPiso < 0.5 ? objetos : [], bana.position.z, bana.position.x, carril * ANCHO, j.velocidad, acro);
  j.banaSalto += (acro.salto - j.banaSalto) * Math.min(1, dt * 18);
  j.banaDesliz += (acro.desliz - j.banaDesliz) * Math.min(1, dt * 16);
  // los clips de Cascadeur (mezclarBana) ya levantan, inclinan y aplastan por sí solos: lo que ellos hacen, no se repite aquí
  const [ws, wd] = [j.pesoSaltoBana ?? 0, j.pesoDeslizBana ?? 0];
  bana.position.y = j.banaPiso + j.banaSalto * BRINCO_BANA * (1 - ws) + j.banaDesliz * LOMO * (1 - wd);
  bana.rotation.x = j.banaDesliz * ECHADO * (1 - wd) - j.banaSalto * 0.15 * (1 - ws);
  bana.scale.z = bana.scale.x * (1 - APLASTE * j.banaDesliz * (1 - wd));
  // gotas de sudor
  j.sudor -= dt;
  if (j.pesoPanico > 0.5 && !calma && j.sudor <= 0) {
    efectos.soltar(0xbfe9ff, bana.position.x + (Math.random() - 0.5) * 0.6, bana.position.y + 2.5, bana.position.z, SUDOR);
    j.sudor = ahorro ? 0.3 : 0.12;
  }
}
function esquivar(lado) {
  if (cambio.lado === lado && animBana[lado][0].time < CAMBIO_DURA - FUNDIDO) return; // ya va saltando hacia ahí
  cambio.lado = lado;
  for (const a of animBana[lado]) a.reset().play();
}
const ZANCADA_HOMER = 0.533; // segundos del ciclo de Run_Sprint
// antes de su mezclador, en cada cuadro en que corre: cuánto pesa cada clip y a qué ritmo va
function mezclarBana(dt) {
  // sus piernas van a la misma cadencia que las de Homer (su ciclo es más largo); en pánico, un poco más
  const calma = quietud.matches, paso = Math.min(2.7, zancadaDe(j.ritmo ?? j.velocidad) * SPRINT.ritmo * ZANCADA / ZANCADA_HOMER) * (1 + 0.15 * j.pesoPanico);
  for (const lado of ['izq', 'der']) cambio[lado] = acercar(cambio[lado], cambio.lado === lado && animBana[lado][0].time < CAMBIO_DURA - FUNDIDO ? 1 : 0, dt);
  pesosBana(j.atras, j.pesoPanico, cambio.izq, cambio.der, pesos);
  // salto y deslizamiento: el clip corre mientras dura y tapa a la carrera según cuánto lleva encima de la valla
  const gestos = [['saltar', j.banaSalto, 0.6, 'pesoSaltoBana'], ['deslizar', j.banaDesliz, 16 / 30, 'pesoDeslizBana']];
  const tapa = gestos.reduce((m, [, e]) => Math.max(m, Math.min(1, e * 4)), 0) * (calma ? 0 : 1);
  for (const [id, envuelto, dura, clave] of gestos) {
    const a = animBana[id], activa = envuelto > 0.05 && !calma;
    j[id + 'T'] = activa ? Math.min(dura, (j[id + 'T'] ?? 0) + dt) : 0;
    a.timeScale = 0; a.time = j[id + 'T'];
    a.weight = j[clave] = activa ? Math.min(1, envuelto * 4) : 0;
  }
  for (const id in BANA_PARTES) {
    animBana[id][0].weight = pesos[id] * (1 - tapa);
    animBana[id][1].weight = pesos[id] * (1 - tapa) * (1 - tiro.peso);
  }
  animBana.lanzar.time = tiro.reloj;
  animBana.lanzar.weight = tiro.peso;
  // Panic_Run tiene la zancada más corta: a 0,8 de ritmo va en fase con las otras dos
  for (const [id, ritmo] of [['correr', paso], ['burla', paso], ['panico', paso * 0.8]]) {
    const [piernas, torso] = animBana[id];
    piernas.timeScale = torso.timeScale = ritmo;
    if (calma && id in QUIETA) { torso.timeScale = 0; torso.time = QUIETA[id]; }
  }
  // mientras el cambio de carril tapa la carrera, la zancada de debajo se pone en su fase: al salir no da un salto
  if (cambio.lado && cambio.izq + cambio.der >= 1) {
    const fase = FASE_CAMBIO[cambio.lado] + animBana[cambio.lado][0].time / ZANCADA;
    for (const a of animBana.correr) a.time = (fase % 1) * ZANCADA;
    for (const id of ['burla', 'panico']) animBana[id].forEach((a, torso) => {
      if (!(calma && torso)) a.time = (fase % 2) / 2 * a.getClip().duration;
    });
  }
}

// todos sus clips a cero: quien lo llama enciende los suyos
function apagarBana() {
  bana.scale.z = bana.scale.x; // por si lo dejó aplanado un deslizamiento
  banaSuelta = false;
  cambio.lado = '';
  cambio.izq = cambio.der = tiro.peso = 0;
  for (const a of Object.values(animBana).flat()) a.weight = 0;
}
// parado y burlándose de frente
function banaBurla() {
  apagarBana();
  animBana.parado.weight = 1;
  animBana.parado.time = 1;
  bana.rotation.set(0, Math.PI, 0);
}
// se rinde junto a Homer, de frente a la cámara
function banaAtrapado() {
  apagarBana();
  const a = animBana.atrapado.reset().play();
  a.weight = 1;
  if (quietud.matches) a.time = a.getClip().duration; // «reducir movimiento»: ya derrotado
  bana.position.set(1.4, 0, -2.4); // detrás y a un lado: cabe en un celular vertical sin que lo tapen Homer ni Ganda
  bana.rotation.set(0, Math.PI - 0.5, 0);
  bana.visible = true;
}
function banaCorre() {
  apagarBana();
  banaSuelta = true;
  for (const id of ['correr', 'burla', 'panico']) for (const a of animBana[id]) { a.reset().play(); a.timeScale = 1; } // las tres en fase
  for (const a of animBana.correr) a.weight = 1;
  bana.rotation.set(0, 0, 0);
}
function perrosHacen(nombre) {
  for (const { acciones, modelo: cuerpo } of perros) {
    cuerpo.rotation.y = Math.PI;
    const nueva = acciones[nombre], viejas = Object.values(acciones).filter(a => a !== nueva && a.isRunning());
    for (const a of Object.values(acciones)) if (a !== nueva && !viejas.includes(a)) a.stop();
    if (!nueva.isRunning()) {
      nueva.reset().play();
      if (nombre !== 'correr') nueva.time = cuerpo.id % 7 * 0.45; // cada uno a su compás
      for (const a of viejas) a.crossFadeTo(nueva, 0.3, false);
    }
  }
}

// ---------- presentación ----------
// Bana se burla, se lleva a los perros y huye
function presentar(dt) {
  j.intro -= dt;
  const t = INTRO - j.intro;
  const huida = THREE.MathUtils.clamp((t - 1.9) / 1.9, 0, 1);
  if (huida > 0 && animBana.parado.weight > 0) { banaCorre(); perrosHacen('correr'); sonidos.ladrido(); }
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
// la cámara pasa por estos puntos: [cámara], [adónde mira]. El primero es donde estaba; el último, la de carrera
const RUTA_SALIDA = [[[0.7, 0.5, 3.1], [0, 1.15, 0]], [[3.4, 1.2, 1], [0, 1.2, -0.2]], [[0.6, 2.8, 4.5], [0, 1, -2.5]]]; // plano bajo de héroe, vuelta de lado mientras salta y subida por detrás
const tramoSuave = THREE.MathUtils.smoothstep;
// escena de arranque: Bana pasa corriendo con los pugs, Homer brinca, se voltea en el aire, cae y sale disparado
function salir(dt) {
  if (!j.ruta) {
    const desde = j.desde ?? { camara: camara.position.clone(), mira: camara.getWorldDirection(new THREE.Vector3()).multiplyScalar(5).add(camara.position) };
    const puntos = k => new THREE.CatmullRomCurve3([desde[k ? 'mira' : 'camara'], ...RUTA_SALIDA.map(p => new THREE.Vector3(...p[k])),
      k ? new THREE.Vector3(0, MIRA_Y, -6) : CAMARA.clone()], false, 'centripetal');
    j.ruta = { camara: puntos(0), mira: puntos(1), grito: false };
    if (j.robo) { sonidos.ladrido(); if (bana.visible) banaCorre(); }
  }
  j.salida = Math.max(0, j.salida - dt);
  const v = 1 - j.salida / SALIDA, u = tramoSuave(v, 0, 1);
  camara.position.copy(j.ruta.camara.getPoint(u));
  camara.lookAt(j.ruta.mira.getPoint(u));
  camara.fov = THREE.MathUtils.lerp(50, 60, tramoSuave(v, 0.05, 0.32)) + Math.sin(Math.PI * tramoSuave(v, 0.66, 1)) * 20; // lente cerrado al inicio y tirón al arrancar
  camara.updateProjectionMatrix();
  // golpes de la escena (cada uno una sola vez): despegue, caída y arranque, con sonido, humo, onda en el piso y sacudida
  const ruta = j.ruta;
  if (v >= 0.3 && !ruta.despegue) { ruta.despegue = true; sonidos.salto(); vibrar(20); efectos.soltar(0xe8d9c0, 0, 0.12, 0, { n: ahorro ? 8 : 18, fuerza: 2, tam: 0.1, vida: 0.45, crece: 1.3, haciaLado: 2 }); ruta.sacude = 0.2; }
  if (v >= 0.64 && !ruta.cae) { ruta.cae = true; sonidos.aterrizar(); efectos.soltar(0xe8d9c0, 0, 0.12, 0.3, { n: ahorro ? 10 : 26, fuerza: 2.4, tam: 0.12, vida: 0.5, crece: 1.4, haciaLado: 2 }); ruta.sacude = 0.3; }
  if (v >= 0.7 && !ruta.lanza) {
    ruta.lanza = true; sonidos.lanzar();
    efectos.explosion(0xff4a2e, 0, 0, 0, 8, { ahorro });
    efectos.soltar(0xfff1a8, 0, 0.5, 0.4, { n: ahorro ? 10 : 30, fuerza: 3.5, tam: 0.1, vida: 0.5, luz: true, haciaAtras: 4, estira: 0.05 });
    ruta.sacude = 0.4;
  }
  if (ruta.sacude > 0) {
    ruta.sacude = Math.max(0, ruta.sacude - dt);
    camara.position.x += Math.sin(ruta.sacude * 90) * ruta.sacude * 0.25;
    camara.position.y += Math.cos(ruta.sacude * 70) * ruta.sacude * 0.2;
  }
  $('lineas').style.opacity = ahorro ? 0 : 0.55 * tramoSuave(v, 0.7, 0.78) * (1 - tramoSuave(v, 0.78, 1)); // líneas de velocidad al salir disparado
  // Homer: mira de frente, brinca girando hasta dar la espalda, cae y corre
  const salto = THREE.MathUtils.clamp((v - 0.3) / 0.34, 0, 1);
  homer.rotation.set(0, Math.PI * (1 - tramoSuave(salto, 0, 0.3)), 0); // se voltea al agacharse, antes del giro
  homer.position.set(0, j.pie = Math.sin(Math.PI * salto) * 0.45, 0); // pisar() apoya los pies en «pie»: sin él, desaparecía
  if (v < 0.3) animar('reposo');
  else if (salto < 1) { animar('voltereta'); posar('voltereta', salto); } // mortal hacia atrás (antes era la pose de salto girando, que se veía como gatear en el aire)
  else if (v < 0.72) { animar('aterrizar'); posar('aterrizar', (v - 0.64) / 0.08); }
  else if (v < 0.88) { animar('arranque'); posar('arranque', (v - 0.72) / 0.16); } // salida baja hecha en Cascadeur
  else animar('correr');
  if (v > 0.66 && !j.ruta.grito) { j.ruta.grito = true; anunciar('¡A POR BANA!', 'record'); vibrar(40); }
  if (j.robo) { // pasa de largo con los perros y se pierde adelante
    const huye = tramoSuave(v, 0.02, 0.92);
    bana.position.set(THREE.MathUtils.lerp(-1.9, 0, huye), 0, THREE.MathUtils.lerp(1.8, MANO_Z, huye));
    for (const p of perros) {
      p.grupo.visible = v < 0.8;
      p.grupo.position.set(THREE.MathUtils.lerp(-1.9, 0, huye) + p.lado * 0.65, Math.abs(Math.sin(v * 22 + p.lado)) * 0.16, bana.position.z + 1.7);
      p.grupo.rotation.set(0, 0, 0);
    }
  }
  if (j.salida > 0) return;
  j.lineas = -1; // que el bucle de carrera tome las líneas de velocidad desde cero
  encuadrar(false);
  if (j.robo) for (const p of perros) { p.grupo.visible = false; p.grupo.position.set(p.lado * 1.05, 0, 1); }
  bana.position.set(0, 0, MANO_Z);
  ponerAnim('correr');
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
  for (const [i, { grupo: g, lado }] of perros.entries()) {
    const trote = trotePerro(relojPerros, i, quietud.matches);
    const falta = homer.position.x + lado * apretados + trote.x - g.position.x;
    g.position.x += falta * Math.min(1, dt * 8);
    g.position.z += (trote.z - g.position.z) * Math.min(1, dt * 3);
    g.rotation.y = THREE.MathUtils.clamp(-falta * 0.35, -0.4, 0.4); // miran hacia donde se van
    const subida = homer.position.y - g.position.y;
    g.position.y += subida * Math.min(1, dt * 11);
    g.rotation.x = THREE.MathUtils.clamp(subida * 0.7, -0.5, 0.5);
    g.rotation.z = homer.rotation.z * 0.6;
  }
}

let relojPerros = 0;
// los saltitos van en el modelo: el grupo ya sigue a Homer en los techos
function brincar(dt) {
  relojPerros += dt;
  const celebra = j ? j.festejo > 0 : $('pantalla').dataset.modo === 'victoria';
  const corre = !!j && j.muerto === undefined && !(j.intro > 0) && !(j.salida > 0);
  const vivos = celebra || corre; // en la portada los brincos los pone menu.js
  perros.forEach((p, i) => { p.modelo.position.y = cuento || !vivos ? 0 : brincoPerro(relojPerros, i, celebra, quietud.matches); });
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
  if (j) j.frase = segundos;
}
// alguien dice algo propio de ese momento (solo voz, sin globo de texto)
function hablar(quien, momento, { prioridad = 1 } = {}) {
  if (quien === 'Bana' && j?.infinito !== undefined) return false;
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
  const premio = [caja.chapas && `${caja.chapas} chapas`, caja.tablas && `${caja.tablas} uso${caja.tablas > 1 ? 's' : ''} de tabla`].filter(Boolean).join(' y ');
  aviso(`${motivo} Caja sorpresa: ${premio}`, 4);
  sonidos.mision();
}
// cantidad: lo que ve la misión; delta: lo que se acumula en el evento de la semana
function sumar(id, cantidad, delta = cantidad) {
  if (avanzarEvento(metas, id, delta)) { guardar(); aviso('¡Evento semanal cumplido! Cobra el premio en Misiones'); sonidos.mision(); }
  const { cumplidas, completo } = avanzar(metas, id, cantidad);
  if (!cumplidas.length) return;
  guardar();
  if (completo) premiar(`¡Multiplicador x${multiplicador(metas)}!`);
  else { aviso(`Misión cumplida: ${cumplidas[0]}`); sonidos.mision(); }
}

// misiones «en una partida»: se les manda el total de la carrera
function llevar(id, delta = 1) {
  const hechos = j.hechos ??= {};
  sumar(id, hechos[id] = (hechos[id] ?? 0) + delta, delta);
  return hechos[id];
}
// metros seguidos haciendo algo; avisa solo cuando cambia el metro entero (esto corre en cada cuadro)
function tramoSeguido(id, avance, meta, logro) {
  const hechos = j.hechos ??= {}, antes = hechos[id] ?? 0, ahora = hechos[id] = antes + avance, metros = Math.floor(ahora);
  if (metros === Math.floor(antes)) return;
  sumar(id, metros, 0);
  if (metros >= meta) ganarLogro(logro);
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
  dejarPortada();
  camara.fov = menu ? 62 : 60;
  camara.updateProjectionMatrix();
  homer.rotation.set(0, menu ? Math.PI : 0, 0);
  homer.scale.set(1, 1, 1);
  anim.correr.timeScale = SPRINT.ritmo;
  if (menu) { camara.position.set(0, 1.9, 4.8); camara.lookAt(0, 0.75, 0); }
  else { camara.position.copy(CAMARA); camara.lookAt(0, MIRA_Y, -6); }
}
// la portada: planos que se turnan (menu.js). plano: el que está puesto; null fuera del menú
let plano = null, relojMenu = 0, chispaTabla = 0;
const pieA = new THREE.Vector3(), pieB = new THREE.Vector3();
function ponerPlano({ i, plano: p }) {
  plano = i;
  mundo.mostrar(p.nivel);
  homer.position.set(p.x ?? 0, 0, 0);
  homer.rotation.set(0, p.giro, 0);
  ponerAnim(p.pose);
  anim.correr.timeScale = SPRINT.ritmo;
  tabla.visible = !!p.tabla;
  if (p.tabla) vestirTabla();
  bana.visible = !!p.bana;
  if (p.bana) { banaBurla(); bana.position.set(p.bana[0], 0, p.bana[1]); }
  perros.forEach(perro => {
    perro.grupo.visible = !!p.perros;
    perro.grupo.rotation.order = 'YXZ'; // primero el rumbo y luego el cabeceo de los brincos
    perro.hace = undefined;
  });
}
function moverPerros(modo, t, dt) {
  perros.forEach((perro, i) => {
    const p = posePerro(modo, t, i, quietud.matches), g = perro.grupo;
    g.position.set(p.x, p.y, p.z);
    // el rumbo y el cabeceo se acercan por el camino corto: sin giros de golpe
    const sigue = perro.hace === undefined || quietud.matches ? 1 : Math.min(1, dt * 13);
    const falta = Math.atan2(Math.sin(p.giro - g.rotation.y), Math.cos(p.giro - g.rotation.y));
    g.rotation.set(g.rotation.x + (p.cabeceo - g.rotation.x) * sigue, g.rotation.y + falta * sigue, 0);
    if (perro.hace === p.anim) return;
    const nueva = perro.acciones[p.anim], vieja = perro.acciones[perro.hace];
    if (!vieja) for (const a of Object.values(perro.acciones)) a.stop();
    perro.modelo.rotation.y = Math.PI;
    nueva.reset().play();
    if (vieja) nueva.crossFadeFrom(vieja, 0.35, false);
    else if (p.anim !== 'correr') nueva.time = i * 1.3; // que no vayan a la par
    perro.hace = p.anim;
  });
}
// sobre la tabla: flota y serpentea con Homer, y se queda siempre bajo sus pies aunque la animación lo balancee
function surfearPortada(t, dt) {
  const calma = quietud.matches, vira = calma ? 0 : Math.sin(t * 1.5);
  const x = vira * 0.5, alto = 0.34 + (calma ? 0 : Math.sin(t * 2.6) * 0.09);
  const giro = calma ? 0 : Math.cos(t * 1.5) * -0.3, ladeo = calma ? 0 : Math.cos(t * 1.5) * -0.2;
  homer.position.set(x, alto, 0);
  homer.rotation.set(0, giro, ladeo, 'YXZ');
  homer.updateMatrixWorld(true);
  dedos[0].getWorldPosition(pieA);
  dedos[1].getWorldPosition(pieB);
  const largo = Math.hypot(pieA.x - pieB.x, pieA.z - pieB.z), [delante, detras] = pieA.z < pieB.z ? [pieA, pieB] : [pieB, pieA];
  const cabecea = THREE.MathUtils.clamp(Math.atan2(delante.y - detras.y, Math.max(largo, 0.35)), -0.3, 0.3);
  tabla.position.set((pieA.x + pieB.x) / 2, Math.min(pieA.y, pieB.y) - 0.11, (pieA.z + pieB.z) / 2);
  tabla.rotation.set(-ladeo, Math.PI / 2 + giro, -cabecea, 'YXZ');
  // chispas que deja atrás
  if (calma || ahorro || (chispaTabla -= dt) > 0) return;
  chispaTabla = 0.05;
  efectos.soltar(azar([0x3dfcff, 0xffd21e, 0xff3fb4]), tabla.position.x, tabla.position.y - 0.05, 0.8, { n: 2, fuerza: 0.7, tam: 0.07, vida: 0.5, haciaAtras: 5, luz: true, estira: 0.12 });
}
function portada(dt) {
  relojMenu += dt;
  const toca = encuadreMenu(relojMenu, quietud.matches), p = toca.plano;
  if (toca.i !== plano) {
    if (plano !== null) $('corte').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: 'ease-out' });
    ponerPlano(toca);
  }
  if (p.avanza && !quietud.matches) mundo.avanzar(p.avanza * dt);
  if (p.tabla) surfearPortada(toca.reloj, dt);
  if (p.perros) moverPerros(p.perros, toca.reloj, dt);
  // la caja del menú tapa la mitad de abajo: mirando más abajo, la escena sube en el cuadro (menos en pantallas bajas, donde choca con el título)
  const sube = innerHeight <= 640 ? 0.4 : 0.5, pulso = quietud.matches ? 0 : Math.sin(relojMenu * 1.7) * 0.025;
  camara.position.set(toca.camara[0], toca.camara[1] + pulso, toca.camara[2]);
  camara.lookAt(toca.mira[0], toca.mira[1] - sube, toca.mira[2]);
}
// deshace lo que la portada movió, para las demás pantallas y para jugar
function dejarPortada() {
  if (plano === null) return;
  plano = null;
  mundo.mostrar(1);
  homer.position.set(0, 0, 0);
  homer.rotation.set(0, 0, 0, 'XYZ');
  tabla.visible = bana.visible = false;
  tabla.rotation.set(0, 0, 0, 'XYZ');
  for (const p of perros) {
    p.grupo.visible = false;
    p.grupo.position.set(p.lado * 1.05, 0, 1);
    p.grupo.rotation.set(0, 0, 0, 'XYZ');
  }
  perrosHacen('correr');
  ponerAnim('reposo');
}
let tokenIntro = null;
// en el infinito flota lejos, en el horizonte, dando vueltas: la esperanza de alcanzarlo
let esperanza, giraEsperanza = 0;
const LEJOS_ESPERANZA = 75;
function mirarEsperanza(dt) {
  const ver = !!j && j.infinito !== undefined && !(j.introToken < INTRO_TOKEN) && j.muerto === undefined;
  if (!ver) { if (esperanza) esperanza.visible = false; return; }
  if (!esperanza) escena.add(esperanza = tokenEsperanza());
  const calma = quietud.matches;
  animarToken(esperanza, dt, calma, ahorro);
  if (!calma) giraEsperanza += dt * 1.6;
  esperanza.userData.gira.rotation.y = giraEsperanza; // el del horizonte sí da la vuelta entera
  esperanza.visible = true;
  esperanza.scale.setScalar(4);
  // se le devuelve lo que el mundo curvado le baja y le corre de lado (graficos.js), para que quede centrado sobre el horizonte
  const curvado = (camara.position.z + LEJOS_ESPERANZA - 7) ** 2;
  esperanza.position.set(-curvaLado.value.x * curvado, 4 + CURVA * curvado + (calma ? 0 : Math.sin(giraEsperanza) * 0.5), -LEJOS_ESPERANZA);
}
function quitarTokenIntro() {
  if (!tokenIntro) return;
  escena.remove(tokenIntro);
  tokenIntro.scale.setScalar(1);
  tokenIntro.rotation.set(0, 0, 0);
  tokenIntro = null;
}
function despejar() {
  dejarPortada(); // antes que nada: si no, encuadrar() escondía después a Bana
  $('lineas').style.opacity = 0;
  quitarTokenIntro();
  objetos.forEach(quitar); objetos = [];
  marcaPista.visible = false;
  $('marca').hidden = true;
  homer.visible = true;
  homer.position.set(0, 0, 0);
  bana.position.set(0, 0, MANO_Z);
  bana.rotation.set(0, 0, 0);
  bana.visible = true;
  tiroT = Infinity;
  banaCorre();
  perrosHacen('correr');
  tabla.visible = false;
  if (tablaEmpanada) tablaEmpanada.visible = false;
  prueba = null;
  for (const id of ['cuenta', 'peligro', 'infinito', 'caritas']) $(id).hidden = true;
  mundo.mostrar(1);
  efectos.limpiar();
  for (const p of perros) { p.grupo.visible = false; p.grupo.rotation.set(0, 0, 0); p.grupo.scale.setScalar(2); p.grupo.position.set(p.lado * 1.05, 0, 1); }
}
const BOTON = { inicio: 'Jugar', pausa: 'Continuar', fin: 'Jugar otra vez', victoria: 'Jugar otra vez' };
// modo: 'inicio', 'pausa', 'revivir', 'fin', 'victoria', 'tienda', 'prueba', 'misiones', 'perfil', 'album' o 'records'
let espera;
function pantalla(modo, titulo, lineas = []) {
  clearTimeout(espera);
  $('botones').inert = modo === 'revivir' || modo === 'fin';
  if ($('botones').inert) espera = setTimeout(() => { $('botones').inert = false; }, ESPERA);
  document.body.classList.remove('corriendo');
  $('capitulo').hidden = true;
  $('pantalla').dataset.modo = modo;
  $('pantalla').hidden = false;
  $('pantalla').scrollTop = 0; // cada pantalla empieza arriba, no donde quedó la anterior
  $('titulo').textContent = titulo;
  $('texto').replaceChildren(...lineas.map(t => Object.assign(document.createElement('span'), { textContent: t })));
  $('jugar').textContent = modo === 'revivir' ? `Revivir (${cuantasMaltas(costoRevivir(j.revividas))})` : BOTON[modo] ?? '';
  $('plazo').hidden = modo !== 'revivir';
  $('plazo').textContent = PLAZO_REVIVIR;
  $('jugar').hidden = !(modo === 'revivir' || modo in BOTON);
  const enMenu = modo === 'inicio', abierto = infinitoAbierto(metas);
  const btnInf = $('jugarInfinito'), notaInf = $('notaInfinito');
  btnInf.hidden = !enMenu;
  btnInf.textContent = abierto ? '☠ Modo Infinito' : '🔒 Modo Infinito';
  btnInf.classList.toggle('bloqueado', !abierto);
  btnInf.disabled = !abierto || $('jugar').disabled;
  notaInf.hidden = !enMenu || abierto;
  notaInf.textContent = abierto ? '' : 'Atrapa a Bana en el modo historia para abrirlo';
  for (const id of ['abrirTienda', 'abrirMisiones', 'abrirPerfil', 'abrirRecords']) $(id).hidden = !['inicio', 'fin', 'victoria'].includes(modo);
  $('menu').hidden = modo === 'inicio';
  $('otra').hidden = modo !== 'revivir';
  $('menu').textContent = { pausa: 'Salir al menú', prueba: 'Volver', tienda: 'Volver', misiones: 'Volver', perfil: 'Volver', album: 'Volver', records: 'Volver', revivir: 'Terminar' }[modo] ?? 'Menú';
  $('marcador').hidden = ['inicio', 'prueba', 'tienda', 'misiones', 'perfil', 'album', 'records', 'victoria'].includes(modo);
  $('lista').hidden = !['tienda', 'misiones', 'perfil', 'album', 'records', 'pausa', 'fin'].includes(modo);
  $('lista').scrollTop = 0;
  $('tabla').hidden = true;
  // punto rojo en «Misiones» cuando hay un premio semanal por cobrar
  $('abrirMisiones').classList.toggle('porCobrar', !metas.evento.cobrado && metas.evento.progreso >= eventoDe(metas.evento.semana).meta);
  // entrada suave: cada bloque sube en escalera
  if (!quietud.matches && !ahorro) ['titulo', 'texto', 'lista', 'botones'].forEach((id, i) => $(id).animate([{ opacity: 0, translate: '0 16px', offset: 0 }], { duration: 240, delay: i * 45, easing: 'ease-out', fill: 'backwards' }));
}
const saldo = () => `Chapas: ${numero(chapasTotal)} · Maltas: ${numero(metas.maltas)}`;
const cuantasMaltas = n => `${numero(n)} Malta${n === 1 ? '' : 's'}`;
function irAlMenu() {
  musica('menu');
  metas = leerMetas(JSON.stringify(metas)); // por si cambió el día
  despejar();
  encuadrar(true);
  const baja = innerHeight <= 640;
  relojMenu = 0; // la portada empieza por el primer plano
  ponerAnim('reposo');
  const diario = cobrarDiario(metas);
  if (diario) { chapasTotal += diario.chapas; guardar(); sonidos.mision(); }
  pantalla('inicio', 'Homer en busca del retro', [
    'Bana se robó a Piks y Ganda. ¡Persíguelo!',
    ...(diario ? [`🎁 Premio del día ${diario.racha} de ${DIARIO.length}: ${diario.chapas} chapas${diario.extra ? ', un uso de tabla y una ventaja' : ''}`] : []),
    ...(metas.estadisticas.partidas < 3 ? ['Desliza el dedo (o usa las flechas). Toca dos veces (o la tecla E) para usar tu tabla.'] : []),
    ...(!baja && !metas.evento.cobrado && metas.evento.progreso >= eventoDe(metas.evento.semana).meta ? ['🎯 Evento semanal cumplido: cobra el premio en Misiones'] : []),
    `Versión ${VERSION}`,
  ]);
  $('titulo').replaceChildren(...['Homer', ' ', 'en busca del retro'].map(t => (t === ' ' ? t : Object.assign(document.createElement('span'), { textContent: t }))));
  portada(0);
  $('texto').lastChild.before(fichasDe([['Récord', numero(record)], ['Chapas', numero(chapasTotal)], ['Maltas', numero(metas.maltas)], ['Puntos', `x${multiplicador(metas)}`]]));
  apertura.mostrar(); // las que quedaron sin abrir (salir desde la pausa o cerrar el juego)
}
// las cajas de la partida se abren a toques (apertura.js)
const apertura = crearApertura($('apertura'), {
  modelo: cofre, nombre: tipo => (tipo.startsWith('palabra') ? '¡Palabra completa!' : CAJAS[tipo].nombre), pendientes: () => metas.porAbrir, calma: () => quietud.matches,
  confeti: n => confeti(n),
  abrir() {
    const salio = abrirPendiente(metas);
    chapasTotal += salio.chapas ?? 0;
    guardar();
    // la cifra de Maltas de la pantalla de detrás
    for (const b of $('texto').querySelectorAll('.cifras b')) if (b.firstChild.textContent === 'Maltas') b.lastChild.textContent = numero(metas.maltas);
    return salio;
  },
  sonar(que, cual) {
    activar();
    if (que === 'toque') { sonidos.chapa(cual * 3); vibrar(25 * cual); }
    else { sonidos.poder(); sonidos.record(); vibrar(cual === 'diamante' ? 220 : 120); }
  },
});
// cifras en fichas: [nombre, valor]
function fichasDe(pares) {
  const cifras = document.createElement('span');
  cifras.className = 'cifras';
  cifras.append(...pares.map(([nombre, valor]) => {
    const dato = document.createElement('b');
    dato.append(Object.assign(document.createElement('i'), { textContent: nombre }), ' ', valor);
    return dato;
  }));
  return cifras;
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
      $('abrirMisiones').classList.remove('porCobrar');
      $('lista').replaceChildren(...listaMisiones());
    });
  }
  return elemento(`Evento semanal: ${reto.nombre}`, cobrado ? 'Premio cobrado. El lunes hay otro reto.'
    : `${reto.texto}: ${numero(progreso)} de ${numero(reto.meta)}. Premio: ${reto.premio} chapas. Cóbralo antes del lunes.`, boton);
}
function misionesEnCurso() {
  return conjunto(metas.conjunto, metas.viejas).map((m, i) => {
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
const CREDITOS = [
  ['Música', '«Diggin It Baby» (menú), «Getaway» y «Rock The Beat» (carrera). Los derechos son de sus autores'],
  ['Poder Verity', '«It’s me, It’s Verity», original de Horror Skunx; recreación MIDI tomada de YouTube'],
  ['Efectos de sonido', 'Freesound.org, licencia CC0'],
  ['Textura del agua', '«Lake_N» de Keith333 (OpenGameArt), CC BY 3.0, reducida'],
];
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
    ['Maltas', numero(metas.maltas)], ['Cajas encontradas', Object.entries(CAJAS).map(([id, c]) => `${c.nombre.replace('Caja ', '')}: ${metas.cajas[id]}`).join(' · ')], ['Logros', `${metas.logros.length} de ${LOGROS.length}`], ['Grupos de misiones cumplidos', numero(metas.conjunto)],
    ['Diseños de tabla', `${metas.disenos.length} de ${DISENOS.length}`], ['Racha del premio diario', `${metas.diario.racha} de ${DIARIO.length}`],
    ['Modo infinito: lo más lejos', `+${numero(metas.infinito.metros)} m`], ['Mejor puntuación con el infinito', numero(metas.infinito.puntos)],
    ['Token Pirata', metas.infinito.tokens ? `☠ Tocado ${numero(metas.infinito.tokens)} ${metas.infinito.tokens === 1 ? 'vez' : 'veces'}` : 'Nunca tocado'],
  ].map(([titulo, valor]) => elemento(titulo, valor)));
  const ver = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Ver' });
  ver.setAttribute('aria-label', 'Ver la historia');
  ver.addEventListener('click', () => { activar(); contarHistoria(metas.logros.includes('bana') ? [...VINETAS, ...FINAL] : VINETAS, abrirPerfil); });
  const album = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Abrir' });
  album.setAttribute('aria-label', 'Abrir el Álbum Maracaibo');
  album.addEventListener('click', () => { activar(); abrirAlbum(); });
  $('lista').prepend(elemento('Álbum Maracaibo', `${estampas(metas)} de ${ALBUM.length} estampas`, album), elemento('La historia', 'Cómo empezó todo', ver));
  $('lista').append(seccion('Créditos'), ...CREDITOS.map(([titulo, detalle]) => elemento(titulo, detalle)));
}
// Álbum Maracaibo (historia.js): las estampas abiertas se tocan para verlas en grande, con la carta de la historia
function abrirAlbum() {
  musica('menu');
  despejar();
  encuadrar(true);
  ponerAnim('reposo');
  pantalla('album', 'Álbum Maracaibo', [`${estampas(metas)} de ${ALBUM.length} estampas. Toca una para verla.`]);
  $('lista').replaceChildren(...ALBUM.map(e => {
    const abierta = estampaAbierta(e, metas), li = document.createElement('li');
    const boton = Object.assign(document.createElement('button'), { type: 'button', disabled: !abierta });
    const dibujo = abierta ? Object.assign(document.createElement('img'), { src: imagenDe(e.n), alt: '', loading: 'lazy' })
      : Object.assign(document.createElement('b'), { textContent: '🔒', ariaHidden: 'true' });
    boton.append(dibujo, Object.assign(document.createElement('strong'), { textContent: abierta ? e.titulo : e.pista }));
    boton.addEventListener('click', () => {
      activar();
      const alto = $('lista').scrollTop;
      contarHistoria([e], () => { abrirAlbum(); $('lista').scrollTop = alto; });
    });
    li.append(boton);
    return li;
  }));
}

// ---------- historia (historia.js) ----------
let cuento = null; // { lista, i, despues, volver }: mientras exista, la partida no avanza
let saliendoDelCuento = false;
// volver: adónde lleva el «atrás» del teléfono en el primer dibujo (null: se queda; nunca adelanta)
function contarHistoria(lista, despues, volver = despues) {
  cuento = { lista, i: 0, despues, volver };
  history.pushState({ cuento: true }, ''); // para que «atrás» no se salga del juego
  $('pantalla').hidden = true;
  $('historia').hidden = false;
  $('capitulo').hidden = true;
  pintarVineta();
  $('sigue').focus({ preventScroll: true });
}
// la imagen, si alguien la puso en modelos/historia; si no está, queda el 3D de detrás
function ilustrar(img, n) {
  img.hidden = true;
  img.onload = () => { img.hidden = false; };
  img.src = imagenDe(n);
}
function pintarVineta() {
  const v = cuento.lista[cuento.i];
  $('cuentoTitulo').textContent = v.titulo;
  $('cuento').textContent = v.texto;
  $('cuentoPaso').textContent = `${cuento.i + 1} / ${cuento.lista.length}`;
  const suelta = cuento.lista.length === 1; // una estampa del álbum
  $('saltarHistoria').hidden = $('cuentoPaso').hidden = suelta;
  $('sigue').textContent = suelta ? 'Volver' : cuento.i + 1 < cuento.lista.length ? 'Siguiente' : '¡Dale!';
  ilustrar($('historia').querySelector('img'), v.n);
  if (v.escena) escenificar(v.escena);
}
// cómo se acomodan en cada viñeta, con la cámara de frente y los personajes arriba (abajo va el texto)
// homer: [giro, animación]; bana: [x, z, gesto]; perros: [x, z, animación]
const ESCENAS = {
  paseo: { homer: [Math.PI, 'reposo'], perros: [[-0.9, 0.7, 'cola'], [0.9, 0.7, 'cola']] },
  robo: { bana: [0, 0, 'burla'], perros: [[-1, 0.5, 'reposo'], [1, 0.5, 'reposo']] },
  huida: { bana: [0, -2.5, 'huir'], perros: [[-0.8, -1.2, 'correr'], [0.8, -1.2, 'correr']] },
  correr: { homer: [Math.PI, 'correr'], perros: [] },
};
function escenificar(nombre) {
  const e = ESCENAS[nombre];
  despejar();
  camara.fov = 62;
  camara.updateProjectionMatrix();
  camara.position.set(0, 1.9, 5.4);
  camara.lookAt(0, 0.1, 0);
  homer.visible = !!e.homer;
  if (e.homer) { homer.rotation.set(0, e.homer[0], 0); ponerAnim(e.homer[1]); }
  bana.visible = !!e.bana;
  if (e.bana) {
    const [x, z, gesto] = e.bana;
    if (gesto === 'burla') banaBurla(); else banaCorre();
    bana.position.set(x, 0, z);
  }
  perros.forEach((p, i) => {
    const sitio = e.perros[i];
    p.grupo.visible = !!sitio;
    if (!sitio) return;
    const [x, z, gesto] = sitio;
    p.grupo.position.set(x, 0, z);
    p.grupo.rotation.set(0, gesto === 'correr' ? 0 : Math.PI, 0);
    for (const a of Object.values(p.acciones)) a.stop();
    p.modelo.rotation.y = Math.PI;
    p.acciones[gesto].reset().play();
  });
}
function seguirCuento(saltar) {
  if (!cuento) return;
  if (!saltar && ++cuento.i < cuento.lista.length) return pintarVineta();
  const { despues } = cuento;
  cuento = null;
  $('historia').hidden = true;
  localStorage.setItem('homer.historia', '1');
  if (history.state?.cuento) { saliendoDelCuento = true; history.back(); } // quita la entrada que puso
  despues();
}
// «atrás» del teléfono o del navegador: el dibujo anterior; en el primero, de vuelta a donde estaba
addEventListener('popstate', () => {
  if (saliendoDelCuento) return void (saliendoDelCuento = false);
  if (!cuento) return;
  const { volver } = cuento;
  if (cuento.i > 0 || !volver) {
    history.pushState({ cuento: true }, '');
    if (cuento.i > 0) { cuento.i--; pintarVineta(); }
    return;
  }
  cuento = null;
  $('historia').hidden = true;
  volver();
});
$('sigue').addEventListener('click', () => { activar(); seguirCuento(false); });
$('saltarHistoria').addEventListener('click', () => { activar(); seguirCuento(true); });
function capitulo({ n, titulo, texto }) {
  const caja = $('capitulo');
  caja.querySelector('b').textContent = titulo;
  caja.querySelector('span').textContent = texto;
  ilustrar(caja.querySelector('img'), n);
  caja.hidden = false;
  j.capitulo = CAPITULO;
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
  const comprar1 = (precio, gastar) => () => {
    if (chapasTotal < precio) return false;
    chapasTotal -= precio;
    gastar();
    return true;
  };
  const poderes = () => Object.entries(MEJORAS).map(([id, m]) => {
    const nivel = mejoras[id], precio = PRECIOS[nivel];
    return casilla(`${m.nombre} ${'★'.repeat(nivel)}${'☆'.repeat(PRECIOS.length - nivel)}`,
      `${duracionDe(id, mejoras)} s${precio ? ` → ${duracionDe(id, mejoras) + m.extra} s` : ''}`,
      botonCompra(precio ? `${numero(precio)} chapas` : 'Al máximo', precio ? `Mejorar ${m.nombre} por ${precio} chapas` : `${m.nombre} al máximo`,
        precio && chapasTotal >= precio, () => {
          const compra = comprar(chapasTotal, mejoras, id);
          if (compra) ({ chapas: chapasTotal, niveles: mejoras } = compra);
          return compra;
        }), { clave: `poder ${id}`, hacer: () => PODERES[id](), icono: PODER[id]?.icono });
  });
  const otras = () => [
    casilla('Uso de tabla', `Tienes ${metas.tablas}. Aguanta un choque ${DURA_TABLA} s`,
      botonCompra(`${PRECIO_TABLA} chapas`, `Comprar un uso de tabla por ${PRECIO_TABLA} chapas`, chapasTotal >= PRECIO_TABLA, comprar1(PRECIO_TABLA, () => metas.tablas++)),
      { clave: `diseno ${metas.diseno}`, hacer: () => crearDiseno(metas.diseno), inclina: 0.9, icono: '🛹' }),
    casilla('Malta', `Tienes ${metas.maltas}. Solo con ellas se revive`,
      botonCompra(`${numero(PRECIO_MALTA)} chapas`, `Comprar una Malta por ${numero(PRECIO_MALTA)} chapas`, chapasTotal >= PRECIO_MALTA, () => {
        const nuevo = comprarMalta(metas, chapasTotal);
        if (nuevo === null) return false;
        chapasTotal = nuevo;
        return true;
      }, 'Sí, comprar'), { clave: 'malta', hacer: malta, icono: '🍾' }),
    casilla('Ventaja de salida', `Tienes ${metas.ventajas}. Empiezas volando ${VENTAJA} s`,
      botonCompra(`${PRECIO_VENTAJA} chapas`, `Comprar una ventaja de salida por ${PRECIO_VENTAJA} chapas`, chapasTotal >= PRECIO_VENTAJA, comprar1(PRECIO_VENTAJA, () => metas.ventajas++)),
      { clave: 'ventaja', hacer: () => PODERES.empanada(), inclina: 0.4, icono: '🚀' }),
  ];
  // apariencias: solo cambian cómo se ven. que: 'Tabla', 'Empanada' o 'Estela'; tocar el dibujo la enseña en grande
  const apariencias = (lista, clave, que, compradas, elegir, vista) => () => lista.map(cosa => {
    const { id, nombre, precio } = cosa, tengo = compradas.includes(id), enUso = metas[clave] === id, cual = `${que.toLowerCase()} ${nombre}`;
    const comprarEsta = botonCompra(enUso ? 'En uso' : tengo ? 'Usar' : `${numero(precio)} chapas`,
      enUso ? `La ${cual} está en uso` : tengo ? `Usar la ${cual}` : `Comprar la ${cual} por ${numero(precio)} chapas`,
      !enUso && (tengo || chapasTotal >= precio), () => {
        const nuevo = elegir(metas, chapasTotal, id);
        if (nuevo === null) return false;
        chapasTotal = nuevo;
        if (que === 'Tabla' && metas.tablas < 1) notaTienda = 'Diseño elegido. Compra «Uso de tabla» en «Más» para usarlo en carrera.';
        return true;
      });
    const li = casilla(nombre, clave === 'diseno' ? `${atributoDe(id).nombre}: ${atributoDe(id).texto}` : '', comprarEsta, { ...vista(cosa), ver: () => probar(clave, cosa) });
    li.classList.toggle('enUso', enUso);
    return li;
  });
  const cajas = () => Object.entries(CAJAS).map(([id, c]) =>
    casilla(c.nombre, `Da de ${c.min} a ${c.max} Maltas. Encontradas: ${numero(metas.cajas[id])}`, null,
      { clave: `cofre ${id}`, hacer: () => cofre(id).userData.gira, inclina: 0.25 }));
  const PESTANAS = {
    Tablas: apariencias(DISENOS, 'diseno', 'Tabla', metas.disenos, elegirDiseno, d => ({ clave: `diseno ${d.id}`, hacer: () => crearDiseno(d.id), inclina: 0.9, icono: '🛹', fondo: d.fondo })),
    Empanadas: apariencias(EMPANADAS, 'empanada', 'Empanada', metas.empanadas, elegirEmpanada, e => ({ clave: `empanada ${e.id}`, hacer: () => empanadaDe(e), inclina: 0.6, icono: '🥟' })),
    Estelas: apariencias(ESTELAS, 'estela', 'Estela', metas.estelas, elegirEstela, e => ({ clave: `estela ${e.id}`, hacer: () => aroEstela(e), inclina: 0.7, icono: '✦' })),
    Poderes: poderes,
    Cajas: cajas,
    Más: otras,
  };
  const barra = Object.assign(document.createElement('li'), { className: 'pestanas' });
  barra.append(...Object.keys(PESTANAS).map(nombre => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: nombre });
    b.setAttribute('aria-pressed', nombre === pestana);
    b.addEventListener('click', () => { activar(); pestana = nombre; notaTienda = ''; $('lista').scrollTop = 0; pintarTienda(); });
    return b;
  }));
  vistas = [];
  const casillas = PESTANAS[pestana]();
  const nota = notaTienda && Object.assign(document.createElement('li'), { className: 'nota', textContent: notaTienda, role: 'status' });
  const pista = pestana === 'Cajas' && Object.assign(document.createElement('li'), { className: 'nota', textContent: 'Salen en la carrera: agárralas corriendo y ábrelas al terminar la partida.' });
  $('lista').replaceChildren(barra, ...[nota, pista].filter(Boolean), ...casillas);
  vitrina.poner(vistas);
}
// una casilla de la tienda: el modelo girando, nombre, detalle y el botón de comprar
let pestana = 'Tablas', vistas = [], notaTienda = '';
const vitrina = crearVitrina(), modelosVitrina = {};
function casilla(nombre, detalle, boton, { clave, hacer, inclina, fondo, ver }) {
  const li = Object.assign(document.createElement('li'), { className: 'casilla' });
  const marco = document.createElement(ver ? 'button' : 'span');
  marco.className = 'vista';
  if (ver) {
    marco.type = 'button';
    marco.setAttribute('aria-label', `Ver en grande: ${nombre}`);
    marco.addEventListener('click', () => { activar(); ver(); });
  }
  if (fondo) marco.style.setProperty('--fondo', fondo);
  const lienzo = Object.assign(document.createElement('canvas'), { ariaHidden: 'true' });
  marco.append(lienzo);
  vistas.push({ lienzo, objeto: modelosVitrina[clave] ??= hacer(), inclina });
  li.append(marco, Object.assign(document.createElement('strong'), { textContent: nombre }),
    ...(detalle ? [Object.assign(document.createElement('small'), { textContent: detalle })] : []), ...(boton ? [boton] : []));
  return li;
}
function empanadaDe(piel) {
  const m = modelo('empanada', { ancho: 1.7, centrado: true });
  if (piel.tinte) m.traverse(o => {
    if (o.isMesh) o.material = Object.assign(o.material.clone(), { color: new THREE.Color(piel.tinte), emissive: new THREE.Color(piel.brillo ?? 0x000000) });
  });
  return m;
}
// la estela se enseña como un aro de luces con sus colores (sin colores: gris)
function aroEstela({ colores }) {
  const g = new THREE.Group(), bola = new THREE.SphereGeometry(1, 10, 8);
  const tonos = (colores ?? ['#8a8a8a']).map(c => new THREE.MeshBasicMaterial({ color: c }));
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * Math.PI * 1.75, m = new THREE.Mesh(bola, tonos[i % tonos.length]);
    m.position.set(Math.cos(a), Math.sin(a * 2) * 0.12, Math.sin(a));
    m.scale.setScalar(colores ? 0.06 + i * 0.011 : 0.08);
    g.add(m);
  }
  return g;
}
// vista previa (versión 84): se quita la lista y se ve la apariencia puesta; «Volver» regresa al mismo sitio de la tienda
let prueba = null;
function probar(clave, cosa) {
  const alto = $('lista').scrollTop;
  despejar();
  encuadrar(true);
  prueba = { clave, cosa, alto };
  bana.visible = false;
  pantalla('prueba', cosa.nombre, [clave === 'diseno' ? `${atributoDe(cosa.id).nombre}: ${atributoDe(cosa.id).texto}` : clave !== 'estela' ? 'Así se ve. Solo cambia la apariencia.'
    : !cosa.colores ? 'Homer corre sin estela.' : ahorro || quietud.matches ? 'La estela no sale en modo ahorro ni con «reducir movimiento».' : 'Así se ve al correr. Solo cambia la apariencia.']);
  ponerAnim(clave === 'estela' ? 'correr' : 'reposo');
  if (clave === 'diseno') { // la tabla sola, grande y de cara a la cámara
    homer.visible = false;
    vestirTabla(cosa.id);
    tabla.visible = true;
    tabla.position.set(0, 0.9, 1.8);
    tabla.rotation.set(1.15, 0, 0, 'XYZ');
  } else if (clave === 'empanada') {
    vestirEmpanada(cosa.id);
    tablaEmpanada.visible = true;
    tablaEmpanada.position.set(0, 0.02 - GROSOR, 0); // el lomo bajo los pies
    tablaEmpanada.rotation.set(0, 0, 0);
    tablaEmpanada.scale.setScalar(1);
    homer.position.y = GROSOR + 0.05;
    homer.rotation.y = Math.PI * 0.75;
  } else { // de perfil, para ver la cola
    homer.position.x = -0.5;
    homer.rotation.y = Math.PI / 2;
  }
}
function seccion(texto) {
  const li = Object.assign(document.createElement('li'), { className: 'seccion' });
  li.append(Object.assign(document.createElement('h2'), { textContent: texto }));
  return li;
}
function abrirTienda() {
  musica('menu');
  if (!prueba) notaTienda = '';
  const alto = prueba?.alto ?? 0; // despejar() olvida la vista previa
  despejar();
  encuadrar(true);
  ponerAnim('reposo');
  pantalla('tienda', 'Tienda', [saldo()]);
  pintarTienda();
  $('lista').scrollTop = alto;
}

// ---------- partida ----------
function botonTabla() {
  const d = DISENOS.find(x => x.id === metas.diseno) ?? DISENOS[0];
  const btn = $('tabla');
  btn.textContent = `${d.nombre} ×${metas.tablas}`;
  btn.style.background = d.fondo;
  btn.style.borderColor = d.borde;
  btn.style.color = d.tinta;
  btn.setAttribute('aria-label', `Usar tabla ${d.nombre}, quedan ${metas.tablas} usos`);
  btn.hidden = metas.tablas < 1; // sin usos no estorba
}
function mostrarJuego() {
  $('pantalla').hidden = true;
  document.body.classList.add('corriendo');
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
  j.turbo = j.poder.empanada = VENTAJA;
  for (const o of objetos) if (o.clase === 'chapa') quitar(o);
  rutaAerea(VENTAJA, j.velocidad * 1.5);
  sonidos.poder();
  festejar();
  hablar('Homer', 'monster', { prioridad: 2 });
  botonVentaja();
}
let introVista = false, ultimoModoInfinito = false;
// sinPresentacion: la historia acaba de contar el robo; solo queda el giro de la cámara
function empezar(sinPresentacion) {
  ultimoModoInfinito = false;
  // la escena de arranque sale desde el menú (desde donde esté la cámara); «Jugar otra vez» arranca de una
  const delMenu = !$('pantalla').hidden && $('pantalla').dataset.modo === 'inicio';
  const desde = delMenu && { camara: camara.position.clone(), mira: camara.getWorldDirection(new THREE.Vector3()).multiplyScalar(5).add(camara.position) };
  despejar();
  encuadrar(false);
  vestirTabla();
  vestirEmpanada();
  j = {
    puntos: 0, recorrido: 0, siguiente: CALMA, tramos: 0, chapas: 0, carril: 0, antes: 0, rebote: 0, esquive: 0,
    cohete: 0, y: 0, vy: 0, enSuelo: true, borde: 0, pelos: 0, mejorRacha: 0, seguidas: 0, tiempoSeguidas: 0, aire: 0, pideSalto: 0, desliz: 0, aterriza: 0, trastabilla: 0, truco: null, reloj: 0, culebra: 0, sentido: 0, caeTabla: 0, vaiven: 0, poder: {}, gracia: 0, aplaste: 0, estira: 0, sacude: 0, deAlto: false, vapor: 0, montado: false, subir: 0, ola: 0, flex: 0, ladeo: 0, peso: 0, techo: 0, polvo: 0, rodar: 0, rueda: false, voltea: false, burla: 0,
    banaCarril: 0, banaQuieto: 0, banaPiso: 0, banaSalto: 0, banaDesliz: 0, burlaEn: 8, atras: 0, panico: false, pesoPanico: 0, sudor: 0,
    intro: introVista || sinPresentacion || quietud.matches ? 0 : INTRO, salida: quietud.matches || (introVista && !delMenu && !sinPresentacion) ? 0 : SALIDA, desde: desde || undefined, jefe: null, velocidad: velocidadDe(0), estela: 0, congela: 0, lento: 0, combo: 0, tiempoCombo: 0, racha: 0, tiempoRacha: 0, batido: false, marca: record, tropiezo: 0, cambio: 0, salto: { fresco: 0, reposo: 0 }, resbalon: { fresco: 0, reposo: 0 }, cuenta: 0, ultimo: '', duros: 0, alto: 0,
    frase: 5, ultimoCorte: -Infinity, nivel: 1, multiplicador: multiplicador(metas), revividas: 0, malta: MALTA_DESDE, tiro: 1.5,
    // Modo Infinito: infinito es el metro en que empezó (undefined: aún no); token, desde qué metro toca el siguiente
    festejo: 0, infinito: undefined, token: undefined, apariciones: 0, huidas: 0, tokens: 0, neon: 0,
    pista: localStorage.getItem('homer.tutorial') ? PISTAS.length : 0, evento: PRIMER_EVENTO, porAvisar: undefined,
    mejor: metas.estadisticas.mejorMetros, superado: false, estampas: estampas(metas),
  };
  $('bana').hidden = true;
  introVista = true;
  j.robo = !(j.intro > 0); // si la presentación ya mostró el robo, la salida no lo repite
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
// arranca directo en el Modo Infinito desde el menú (solo si ya se atrapó a Bana al menos una vez)
function empezarInfinito() {
  if (!infinitoAbierto(metas)) return;
  ultimoModoInfinito = true;
  despejar();
  encuadrar(false);
  vestirTabla();
  vestirEmpanada();
  j = {
    puntos: 0, recorrido: 0, siguiente: CALMA, tramos: 0, chapas: 0, carril: 0, antes: 0, rebote: 0, esquive: 0,
    cohete: 0, y: 0, vy: 0, enSuelo: true, borde: 0, pelos: 0, mejorRacha: 0, seguidas: 0, tiempoSeguidas: 0, aire: 0, pideSalto: 0, desliz: 0, picada: false, rodada: false, aterriza: 0, trastabilla: 0, truco: null, reloj: 0, poder: {}, gracia: INTRO_TOKEN + 0.6, aplaste: 0, estira: 0, sacude: 0, deAlto: false, vapor: 0, montado: false, subir: 0, ola: 0, flex: 0, ladeo: 0, peso: 0, techo: 0, polvo: 0, rodar: 0, rueda: false, voltea: false, burla: 0,
    banaCarril: 0, banaQuieto: 0, banaPiso: 0, banaSalto: 0, banaDesliz: 0, burlaEn: 8, atras: 0, panico: false, pesoPanico: 0, sudor: 0,
    intro: 0, salida: 0, jefe: null, velocidad: velocidadSolo(0), estela: 0, congela: 0, lento: 0, combo: 0, tiempoCombo: 0, racha: 0, tiempoRacha: 0, batido: false, marca: record, tropiezo: 0, cambio: 0, salto: { fresco: 0, reposo: 0 }, resbalon: { fresco: 0, reposo: 0 }, cuenta: 0, ultimo: '', duros: 0, alto: 0,
    frase: 5, ultimoCorte: -Infinity, nivel: 1, multiplicador: multiplicador(metas), revividas: 0, malta: MALTA_DESDE, tiro: Infinity,
    festejo: 0, infinito: 0, soloInfinito: true, token: proximoToken(0), apariciones: 0, huidas: 0, tokens: 0, neon: 0,
    introToken: undefined, tokenDestello: false, tokenEstela: 0,
    pista: PISTAS.length, evento: PRIMER_EVENTO, porAvisar: undefined,
    mejor: metas.estadisticas.mejorMetros, superado: false, estampas: estampas(metas),
  };
  $('bana').hidden = true;
  bana.visible = false;
  for (const p of perros) { p.grupo.visible = true; p.grupo.rotation.set(0, 0, 0); p.grupo.position.set(p.lado * 1.05, 0, 1); }
  j.cancion = partidasJugadas++ % 2 ? 'partida2' : 'partida1';
  musica(j.cancion);
  callarVoz();
  for (const o of calentamiento()) crear(o);
  mostrarJuego();
  ponerAnim('correr');
  perrosHacen('correr');
  $('infinito').hidden = false;
  iniciarIntroToken();
  hablar('Homer', 'empezar', { prioridad: 2 });
  anunciar('¡MODO INFINITO!', 'infinito');
}
// la primera vez en este teléfono, antes de correr se cuenta la historia
function jugar() {
  if (localStorage.getItem('homer.historia')) return empezar();
  contarHistoria(VINETAS, () => empezar(true), irAlMenu);
}
// cierra la partida guardando récord y chapas recogidas
function cerrar() {
  record = Math.max(record, Math.floor(j.puntos));
  chapasTotal += j.chapas;
  anotarPartida(metas, { metros: j.recorrido, chapas: j.chapas });
  metas.porAbrir.push(...(j.cofres ?? []));
  const extra = j.infinito !== undefined ? j.recorrido - j.infinito : 0;
  if (j.infinito !== undefined) anotarInfinito(metas, { metros: extra, puntos: j.puntos });
  const puesto = anotarRecord(metas, { puntos: j.puntos, metros: j.recorrido, infinito: extra, tokens: j.tokens, fecha: fechaDe() });
  j = null;
  quitarTokenIntro();
  $('infinito').hidden = $('caritas').hidden = true;
  tablaEmpanada.visible = false;
  guardar();
  $('bana').hidden = true;
  $('pausa').hidden = true;
  $('tabla').hidden = true;
  $('ventaja').hidden = true;
  $('capitulo').hidden = $('marca').hidden = true;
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
  for (const p of perros) { p.grupo.position.set(p.lado * 0.72, 0, 1.25); p.grupo.rotation.set(0, Math.PI - p.lado * 0.3, 0); } // de frente, girados hacia el centro y adelantados: detrás se ve a Bana
  ponerAnim('celebrar');
  perrosHacen('cola');
}
// la partida acaba al chocar sin revivir. Si se atrapó a Bana en esta carrera, la pantalla es la de victoria;
// si empezó directo en Modo Infinito, muestra el resumen del infinito sin regalar la victoria de la historia
function terminar() {
  const puntos = j.puntos, recogidas = j.chapas, marca = j.marca, metros = j.recorrido, nuevo = marca > 0 && puntos > marca;
  const racha = j.mejorRacha, pelos = j.pelos;
  const enInfinito = j.infinito !== undefined, soloInfinito = !!j.soloInfinito, gano = enInfinito && !soloInfinito;
  const extra = enInfinito ? metros - j.infinito : 0, tokens = j.tokens, habia = j.estampas;
  const puesto = cerrar();
  ganarLogro('partida');
  musica(null);
  camara.position.copy(CAMARA);
  efectos.limpiar();
  if (gano) celebrar();
  $('anuncio').className = 'capa'; // que no quede un letrero de la carrera encima
  if (gano || nuevo || tokens > 0) confeti(90);
  pantalla(gano ? 'victoria' : 'fin', gano ? '¡Alcanzaste a Bana!' : soloInfinito ? 'Fin del Modo Infinito' : '¡Chocaste!', [
    ...(enInfinito ? [...(gano ? ['Piks y Ganda ya están en casa.'] : []), `Modo infinito: +${numero(extra)} m`,
      tokens ? `☠ ¡Tocaste el Token Pirata${tokens > 1 ? ` ${tokens} veces` : ''}!` : 'El Token Pirata se te escapó (como a todos)',
      ...(nuevo ? ['🏆 ¡Nuevo récord!'] : [])] : loQueFalto(puntos, marca, metros)),
    ...(estampas(metas) > habia ? ['📖 ¡Estampa nueva en tu álbum!'] : []),
  ]);
  const cifras = fichasDe([
    [puesto ? `Puntos · puesto #${puesto}` : 'Puntos', numero(puntos)],
    ['Récord', numero(record)],
    ['Distancia', `${numero(metros)} m`],
    ['Chapas', `+${numero(recogidas)}`],
    ...(racha > 1 ? [['Seguidas', numero(racha)]] : []),
    ...(pelos ? [['Por un pelo', numero(pelos)]] : []),
    ['Tus chapas', numero(chapasTotal)],
  ]);
  cifras.classList.add('resultado');
  $('texto').append(cifras);
  if (!gano) $('lista').replaceChildren(...misionesEnCurso());
  apertura.mostrar();
}
function pausar(si) {
  if (!j || cuento || j.muerto !== undefined || !!j.pausa === si) return;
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
  j.usoTabla = true;
  j.vidasTabla = vidasTabla(metas.diseno); // el patacón aguanta dos choques
  if (factorCajas(true, metas.diseno) > 1) j.proximaCaja = Math.min(j.proximaCaja ?? Infinity, j.recorrido + 140); // la pirata trae una caja pronto
  if (j.enSuelo && !j.montado && !quietud.matches) j.subeTabla = SUBE_TABLA;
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
  $('capitulo').hidden = true;
  j.muerto = CAIDA;
  j.congela = 0.13; // el instante del golpe se queda quieto
  j.lento = 0;
  musica(null);
  callarVoz();
  hablar(j.infinito !== undefined ? 'Homer' : azar(['Bana', 'Homer']), 'choque', { prioridad: 4 });
  homer.rotation.set(0, 0, 0);
  homer.scale.set(1, 1, 1);
  tabla.visible = tablaEmpanada.visible = false;
  $('marca').hidden = true;
  j.montado = false;
  j.peso = 0;
  if (j.infinito === undefined) banaBurla();
  j.caida = quietud.matches ? 'caerQuieto' : 'caer';
  animar(j.caida);
  posar(j.caida, 0);
  // sobre qué cae: el techo que haya donde va a quedar tendido, o la calle. Lo que ya pasó y quedó detrás no tapa la cámara
  j.golpeY = homer.position.y;
  j.piso = Math.max(...[-0.6, 0, 0.7].map(d => techoEn(homer.position.x, (quietud.matches ? 0.8 : VUELO.atras) + d, true)));
  if (j.piso > j.golpeY + 0.5) j.piso = 0; // un techo más alto que él no está debajo
  for (const o of objetos) if (o.m.position.z - (o.largo || 0) > 0.8) o.m.visible = false;
  sonidos.choque();
  vibrar(220);
  efectos.soltar(0xffffff, homer.position.x, homer.position.y + 1, 0, { n: 24, fuerza: 2, tam: 0.16, vida: 0.7, luz: true });
  destello();
  pintarPoderes();
  $('tabla').hidden = true;
  $('ventaja').hidden = true;
}
// golpe contra `o`: la tabla 67 lo aguanta; sin ella, se acaba
function golpe(o, deLado = false) {
  if (!(j.poder.tabla > 0)) {
    if (!deLado) o.m.position.z = zDeChoque(o.tipo, o.m.position.z); // en el cuadro del impacto Homer queda por fuera
    chocar();
    return true;
  }
  j.vidasTabla = (j.vidasTabla ?? 1) - 1;
  const quedan = j.vidasTabla;
  if (quedan <= 0) j.poder.tabla = 0;
  j.congela = 0.09;
  j.gracia = 1.5;
  j.tropiezo = 0;
  vibrar(90);
  j.sacude = 0.22;
  // la tabla revienta y se lleva todo lo que haya a 30 m
  quitar(o);
  const radio = radioExplosion(metas.diseno, RADIO_TABLA); // la candela limpia más lejos
  for (const x of aLimpiar(objetos, j.recorrido, radio)) quitar(x);
  efectos.explosion(PODER.tabla.color, homer.position.x, j.y, 0, radio, { calma: quietud.matches, ahorro });
  if (estallidoDe(ahorro, quietud.matches).destello) fogonazo();
  sonidos.choque();
  sonidos.poder();
  aviso(quedan > 0 ? '¡La tabla aguantó! Te queda un choque más' : '¡La tabla te salvó!', 2);
  ganarLogro('salvado');
  return false;
}
// Homer cae de espaldas y la cámara tiembla
function caer(dt) {
  j.muerto -= dt;
  const t = 1 - Math.max(0, j.muerto) / CAIDA;
  posar(j.caida, t);
  const calma = j.caida === 'caerQuieto';
  vueloChoque(t * CAIDA, j.golpeY, j.piso, arco);
  if (calma) {
    homer.position.y = arco.base = Math.max(j.piso, homer.position.y - dt * 8);
    homer.position.z += (0.8 - homer.position.z) * Math.min(1, dt * 9); // rebota hacia atrás para no quedar metido en el obstáculo
  } else { homer.position.y = arco.y; homer.position.z = arco.z; }
  const atras = THREE.MathUtils.smoothstep(t, 0, 0.5) * RETIRO;
  const fuerza = quietud.matches ? 0 : 0.35 * Math.max(0, 1 - t * 2);
  camara.rotation.z *= 1 - Math.min(1, dt * 9); // endereza si chocó a medio cambio de carril
  j.alto = alturaCamara(j.alto, arco.base, dt); // baja con Homer (sin seguir el arco), sin saltar a la altura de la calle
  camara.position.set(homer.position.x * 0.5 + (Math.random() - 0.5) * fuerza, CAMARA.y + j.alto + (Math.random() - 0.5) * fuerza, CAMARA.z + atras);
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
  Object.assign(j, { revividas: j.revividas + 1, muerto: undefined, esperando: false, montado: false, peso: 0, gracia: 2, tiro: 1.5, aplaste: 0, estira: 0, sacude: 0, deAlto: false, alto: 0, y: 0, vy: 0, enSuelo: true, desliz: 0, picada: false, rodada: false, pideSalto: 0, tropiezo: 0, trastabilla: 0, aterriza: 0, cuenta: CUENTA, parpadea: true });
  homer.position.set(j.carril * ANCHO, 0, 0);
  camara.position.set(homer.position.x * 0.5, CAMARA.y, CAMARA.z);
  mostrarJuego();
  ponerAnim(quietud.matches ? 'correr' : 'revivirLevantar'); // se levanta del suelo
  callarVoz();
  hablar('Homer', 'revivir', { prioridad: 3 });
  if (j.infinito === undefined) banaCorre();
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
  j.trastabilla = TRASTABILLA;
  j.burla = BURLA;
  j.congela = 0.07;
  j.sacude = 0.22;
  sonidos.tropiezo();
  destello();
  vibrar(90);
  aviso('¡Cuidado! Otro tropiezo y pierdes', 2.5);
  hablar(j.infinito !== undefined ? 'Homer' : azar(['Bana', 'Homer']), 'tropiezo', { prioridad: 3 });
  if (j.infinito === undefined) {
    const d = j.recorrido + 44;
    if (libreEn(objetos, j.carril, d, 14, j.recorrido))
      crear({ clase: 'obstaculo', tipo: 'bajo', carril: j.carril, d, largo: 0 });
  }
}
// premio por quitarse en el último momento
function raspar(nombre = '¡Raspando') {
  j.combo = j.tiempoCombo > 0 ? j.combo + 1 : 1;
  j.tiempoCombo = COMBO;
  if (j.combo >= 8) ganarLogro('combo');
  sumar('pelosSeguidos', j.combo, 0);
  if (++j.pelos >= LOGRO_PELOS) ganarLogro('nervios');
  sumar('pelos', 1);
  const premio = premioRaspando(j.combo, j.multiplicador);
  j.cambio = 0;
  if (!quietud.matches) j.lento = 0.3;
  // racha de raspones: el cartel cambia de color
  cartelPremio(`${nombre}${j.combo > 1 ? ` x${j.combo}` : ''}! +${numero(premio)}`, premio, j.combo > 2);
  sonidos.lanzar();
  vibrar(18);
  efectos.soltar(0xffe14a, homer.position.x, j.y + 0.9, 0.2, { n: quietud.matches ? 4 : ahorro ? 8 : 16, fuerza: 2.2, tam: 0.06, vida: 0.35, luz: true }); // chispas del roce
  if (Math.random() < 0.5) hablar('Homer', 'raspando', { prioridad: 1 });
}
function cartelPremio(texto, puntos, destacado) {
  j.puntos += puntos;
  const cartel = $('premio');
  cartel.textContent = texto;
  cartel.classList.remove('activo');
  cartel.classList.toggle('combo', destacado);
  void cartel.offsetWidth;
  cartel.classList.add('activo');
  saltar('puntos');
}

function mover(dir) {
  if (!j || cuento || j.pausa || j.muerto !== undefined || j.cuenta > 0) return;
  if (j.intro > 0) return terminarIntro();
  if (j.salida > 0) return salir(j.salida);
  if (dir === 'izq' || dir === 'der') {
    const nuevo = Math.min(1, Math.max(-1, j.carril + (dir === 'izq' ? -1 : 1)));
    if (nuevo === j.carril) return;
    j.antes = j.carril;
    j.carril = nuevo;
    j.cambio = 0.3;
    j.esquive = ESQUIVE;
    j.culebra = CULEBREA; j.sentido = Math.sign(j.carril - j.antes);
    sonidos.carril();
    if (j.enSuelo) efectos.soltar(0xfff3b0, homer.position.x, j.y + 0.15, 0.1, { n: 6, fuerza: 0.9, tam: 0.035, vida: 0.25, haciaAtras: 2, luz: true, estira: 0.08 });
  }
  if (j.poder.empanada > 0) return;
  if (dir === 'arriba') j.pideSalto = 0.18; // si falta un pelín para aterrizar, salta al tocar el piso
  if (dir === 'abajo') {
    if (!j.enSuelo) j.vy = BAJADA; // baja de golpe
    j.picada = !j.enSuelo; j.rodada = false; // desde el aire, al tocar el piso rueda en vez de tenderse
    j.resbalon = gestoNuevo(j.resbalon);
    j.desliz = DESLIZ;
    j.rodar = 0;
    j.pideSalto = 0;
    sonidos.desliz();
    llevar('deslizar');
    animar('deslizar');
    posar('deslizar', 0);
  }
}
const TECLAS = { ArrowLeft: 'izq', a: 'izq', ArrowRight: 'der', d: 'der', ArrowUp: 'arriba', w: 'arriba', ' ': 'arriba', ArrowDown: 'abajo', s: 'abajo' };
addEventListener('keydown', e => {
  if (cuento) { if (e.key === 'Escape') seguirCuento(true); return; } // Espacio y Enter pulsan el botón enfocado
  if (apertura.abierta()) return; // la pantalla de las cajas es un botón: Espacio y Enter la tocan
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
// «Toca para empezar»: la portada recibe ese primer toque, así la música del menú suena antes de elegir nada
$('portada').addEventListener('click', () => {
  activar(); musica('menu'); precargarAudio();
  $('portada').hidden = true;
  $('jugar').focus({ preventScroll: true });
});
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
  document.body.classList.toggle('ahorro', ahorro);
  renderer.setPixelRatio(nitidez(devicePixelRatio, ahorro));
  camara.far = ahorro ? 100 : 120; // a 100 m la niebla ya lo tapa todo
  ajustar();
  detalle(escena, ahorro);
  escena.traverse(o => {
    if (o.userData.contorno) o.visible = !ahorro;
    if (o.userData.enAhorro !== undefined) o.visible = o.userData.enAhorro === ahorro; // árboles del fondo
  });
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
  aviso('Iba lento: se puso el modo ahorro 🔋. Se quita desde la pausa', 4);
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
  if (j?.salida > 0 && !j.pausa) { salir(j.salida); return; }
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
$('jugar').addEventListener('click', () => {
  activar();
  if (j?.pausa) pausar(false);
  else if (j?.esperando) revivir();
  else if ($('pantalla').dataset.modo !== 'inicio' && ultimoModoInfinito) empezarInfinito();
  else jugar();
});
$('jugarInfinito').addEventListener('click', () => { activar(); empezarInfinito(); });
// Espacio nunca gasta Maltas, ni con «Revivir» enfocado (el navegador pulsa el botón con esa tecla)
for (const tipo of ['keydown', 'keyup']) $('jugar').addEventListener(tipo, e => { if (e.key === ' ' && j?.esperando) e.preventDefault(); });
// repetir desde la pantalla de revivir, sin pasar por la final
$('otra').addEventListener('click', () => { activar(); const inf = !!j?.soloInfinito; cerrar(); ganarLogro('partida'); (inf ? empezarInfinito : empezar)(); });
$('abrirTienda').addEventListener('click', abrirTienda);
$('abrirMisiones').addEventListener('click', abrirMisiones);
$('abrirPerfil').addEventListener('click', abrirPerfil);
$('abrirRecords').addEventListener('click', abrirRecords);
$('menu').addEventListener('click', () => {
  if (j?.esperando) return terminar();
  if (j) { cerrar(); callar(false); }
  if (prueba) return abrirTienda();
  if ($('pantalla').dataset.modo === 'album') return abrirPerfil();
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
// desde el segundo escenario Bana tira cosas (mucho más en la persecución y el Modo Infinito); solo en la persecución salen las caritas
function pelear(dt) {
  j.tiro -= dt;
  // uno, un par o tres en diagonal (bana.js); si no caben, lo intenta en el cuadro siguiente
  // mientras un vehículo le está cortando el paso, Bana espera
  const tiros = j.tiro <= 0 && !enEvento(j.recorrido + 44, j.zona) && !objetos.some(o => o.corte && o.desde !== undefined) ? tanda(j.recorrido + 44, libre) : [];
  for (const t of tiros) crear({ clase: 'obstaculo', tipo: 'bajo', largo: 0, ...t });
  if (tiros.length) j.tiro = esperaTiro(tiros.length, Math.random, j.jefe || j.infinito !== undefined ? undefined : j.nivel);
  const jefe = j.jefe;
  if (!jefe) return;
  jefe.ficha -= dt;
  const carril = azar([-1, 0, 1]);
  if (jefe.ficha <= 0 && !objetos.some(o => o.clase === 'ficha') && libre(carril, j.recorrido + 40, 5)) {
    const patron = patronCarita(jefe.faltan), d = j.recorrido + 40, alta = patron === 'alta', zig = patron === 'zigzag' && !quietud.matches;
    crear({ clase: 'ficha', tipo: 'ficha', carril, d, y: alta ? CARITA_ALTA : undefined, zig });
    if (alta) for (const i of [-2, -1, 1, 2]) crear({ clase: 'chapa', carril, d: d + i * 2.2, y: CARITA_ALTA - 0.45 * i * i });
    if (alta || zig) aviso(alta ? '¡Salta por la carita!' : '¡La carita se mueve!', 1.6);
    jefe.ficha = 2.5;
  }
}
// ---------- Modo Infinito ----------
// atrapar a Bana: el logro y la celebración de siempre (se rinde, Homer festeja con los perros) y la carrera sigue
function ganar() {
  ganarLogro('bana');
  $('capitulo').hidden = true;
  j.jefe = null;
  pintarCaritas();
  j.festejo = FESTEJO;
  j.montado = false;
  j.velocidad = j.estela = 0; // quieto mientras celebra: sin líneas de viento ni desenfoque
  tablaEmpanada.visible = false;
  musica(null);
  efectos.limpiar();
  celebrar();
  banaAtrapado();
  callarVoz();
  hablar('Bana', 'atrapado', { prioridad: 4 }); // primero se rinde Bana, luego celebra Homer
  luego(3.3, j, () => decir(VOCES.Homer.victoria[0][0], 5));
  confeti(90);
  anunciar('¡Alcanzaste a Bana!', 'record');
  pintarPoderes();
  $('tabla').hidden = $('ventaja').hidden = true;
}
// arranque vistoso con el Token Pirata frente a la cámara («en tu cara») saliendo disparado hacia el horizonte
function iniciarIntroToken() {
  quitarTokenIntro();
  tokenIntro = tokenPirata();
  tokenIntro.visible = true;
  tokenIntro.scale.setScalar(0.35);
  tokenIntro.rotation.set(0, 0, 0);
  escena.add(tokenIntro);
  j.introToken = 0;
  j.tokenDestello = false;
  j.tokenEstela = 0;
  j.gracia = Math.max(j.gracia, INTRO_TOKEN + 0.6); // imposible chocar mientras dura la entrada
  destelloInfinito();
  sonidos.record();
}
function animarIntroToken(dt) {
  if (!tokenIntro || j.introToken === undefined) return;
  j.introToken += dt;
  const f = introToken(j.introToken, quietud.matches);
  if (!f.activo) {
    quitarTokenIntro();
    j.introToken = undefined;
    return;
  }
  animarToken(tokenIntro, dt, quietud.matches, ahorro);
  tokenIntro.position.set(f.x, f.y, f.z);
  tokenIntro.scale.setScalar(f.escala);
  tokenIntro.rotation.set(0, f.giroY, f.giroZ);
  if (f.sacude > 0) j.sacude = Math.max(j.sacude, f.sacude);
  if (f.destello && !j.tokenDestello) {
    j.tokenDestello = true;
    sonidos.teletransporte();
    if (!quietud.matches) fogonazo();
    if (!ahorro) for (const color of [0xff3fb4, 0x3dfcff]) efectos.soltar(color, f.x, f.y, f.z, { n: 14, fuerza: 2.2, tam: 0.14, vida: 0.55, luz: true });
  }
  if (f.estela) {
    j.tokenEstela -= dt;
    if (j.tokenEstela <= 0) {
      efectos.soltar(Math.random() < 0.5 ? 0xff3fb4 : 0x3dfcff, f.x, f.y, f.z + 0.4, { n: ahorro ? 1 : 3, fuerza: 0.9, tam: 0.11, vida: 0.35, luz: true });
      j.tokenEstela = ahorro ? 0.14 : 0.045;
    }
  }
}
// destello, cielo y luz moradas, alerta y vuelta a correr desde el Puente: sin Bana, arranca con el Token Pirata
function entrarInfinito() {
  Object.assign(j, {
    festejo: 0, infinito: j.recorrido, token: proximoToken(j.recorrido), nivel: 1, siguiente: j.recorrido + CALMA, reservado: undefined, duros: 0, ultimo: '',
    carril: 0, antes: 0, y: 0, vy: 0, enSuelo: true, aire: 0, desliz: 0, picada: false, rodada: false, truco: null, reloj: 0, culebra: 0, sentido: 0, caeTabla: 0, vaiven: 0, pideSalto: 0, esquive: 0, cambio: 0, rodar: 0, peso: 0, alto: 0, rebote: 0,
    tiro: Infinity, gracia: INTRO_TOKEN + 0.6, cuenta: 0, banaCarril: 0, banaQuieto: 0, banaPiso: 0, banaSalto: 0, banaDesliz: 0, burla: 0,
    evento: j.recorrido + PRIMER_EVENTO, porAvisar: undefined,
  });
  homer.position.set(0, 0, 0);
  encuadrar(false);
  ponerAnim('correr');
  bana.visible = false;
  perrosHacen('correr');
  for (const p of perros) { p.grupo.visible = true; p.grupo.rotation.set(0, 0, 0); p.grupo.position.set(p.lado * 1.05, 0, 1); }
  mundo.mostrar(1);
  iniciarIntroToken();
  anunciar('¡MODO INFINITO!', 'infinito');
  mostrarJuego();
  $('infinito').hidden = false;
}
// al acercarse: casi siempre se teletransporta más lejos, y sube multiplicador y velocidad
function teletransportar(o) {
  const { x, y, z } = o.m.position;
  quitar(o);
  j.huidas++;
  j.multiplicador++;
  j.token = proximoToken(j.recorrido);
  for (const color of [0xff3fb4, 0x3dfcff]) efectos.soltar(color, x, y, z, { n: ahorro ? 8 : 20, fuerza: 2.4, tam: 0.14, vida: 0.6, luz: true });
  sonidos.teletransporte();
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
// lo que se acaba de agarrar: gira arriba en el centro con un destello durante un segundo
const MUESTRA = 1, muestras3d = {}, arriba = new THREE.Vector3();
let muestra = null, muestraT = 0;
function mostrarPoder(tipo) {
  if (muestra) escena.remove(muestra);
  muestra = muestras3d[tipo] ??= (() => {
    const cosa = tipo === 'tabla' ? crearDiseno(metas.diseno) : PODERES[tipo](), g = new THREE.Group().add(cosa);
    const caja = new THREE.Box3().setFromObject(cosa), medida = caja.getSize(new THREE.Vector3());
    cosa.position.sub(caja.getCenter(new THREE.Vector3()));
    g.userData.talla = 0.62 / Math.max(medida.x, medida.y, medida.z);
    // se dibuja por delante de todo (materiales propios: los de la pista no cambian)
    g.traverse(o => { if (o.isMesh) { o.material = Object.assign(o.material.clone(), { depthTest: false, depthWrite: false, fog: false, transparent: true }); o.renderOrder = 20; o.frustumCulled = false; } });
    return g;
  })();
  escena.add(muestra);
  muestraT = MUESTRA;
  const cartel = $('conseguido');
  cartel.textContent = tipo === 'tabla' ? '+1 Tabla' : PODER[tipo].nombre;
  cartel.style.setProperty('--color', tipo === 'tabla' ? '#3ee08a' : `#${PODER[tipo].color.toString(16).padStart(6, '0')}`);
  cartel.hidden = false;
  if (!quietud.matches) cartel.animate([{ scale: 0.3, opacity: 0 }, { scale: 1.12, opacity: 1, offset: 0.25 }, { scale: 1, opacity: 1, offset: 0.8 }, { scale: 1.1, opacity: 0 }], { duration: MUESTRA * 1000, easing: 'ease-out' });
}
function girarMuestra(dt) {
  if (!muestra) return;
  muestraT -= dt;
  if (muestraT <= 0 || !j || j.muerto !== undefined) {
    escena.remove(muestra);
    muestra = null;
    $('conseguido').hidden = true;
    return;
  }
  const v = 1 - muestraT / MUESTRA, calma = quietud.matches;
  const entra = calma ? 1 : Math.min(1, v * 5), sale = Math.min(1, muestraT * 5);
  camara.updateMatrixWorld();
  arriba.set(0, 0.47, 0.5).unproject(camara).sub(camara.position).normalize(); // un punto de la pantalla, arriba al centro
  muestra.position.copy(camara.position).addScaledVector(arriba, 4);
  muestra.quaternion.copy(camara.quaternion);
  muestra.rotateX(0.25);
  muestra.rotateY(calma ? 0.5 : v * Math.PI * 4);
  muestra.scale.setScalar(muestra.userData.talla * (0.5 + 0.5 * entra) * sale * Math.tan(camara.fov * Math.PI / 360) / Math.tan(Math.PI / 6));
}
function darPoder(tipo) {
  mostrarPoder(tipo);
  if (tipo === 'tabla') { metas.tablas++; guardar(); botonTabla(); return aviso('+1 uso de tabla', 2); }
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
  const duracion = duracionSalto(ALTURA_ZAPATOS);
  for (const c of arcoZapatos(carril, d, velocidad * duracion, ALTURA_ZAPATOS))
    if (!objetos.some(o => SOLIDOS.includes(o.tipo) && o.carril === carril && c.d > o.d - 1 && c.d < o.d + o.largo + 1) && !estorba(objetos, { ...c, nace: j.recorrido })) crear(c);
}
const AVISOS_EVENTO = { lluvia: '¡Lluvia de chapas!', lluviaTecho: '¡Chapas en los techos!', rafaga: '¡Ráfaga de Bana!' };
function preparar(velocidad) {
  while (j.siguiente - j.recorrido < VISTA) {
    const t = siguienteTramo(j);
    const inicio = j.siguiente;
    for (const o of t.objetos) crear({ ...o, d: inicio + o.d });
    if (t.evento) {
      j.porAvisar = { d: inicio, nombre: t.evento };
      j.zona = { d: inicio, largo: t.largo };
    }
    // charcos de adorno, más con lluvia; en ahorro no hay
    if (!ahorro && Math.random() < 0.3 + 0.5 * climaInfinito(inicio, j.infinito).lluvia) crear({ clase: 'charco', tipo: 'charco', carril: azar([-1, 0, 1]), d: inicio + Math.random() * t.largo, y: 0.015 });
    const hueco = huecoDe(j.infinito !== undefined ? NIVELES.length : j.nivel, velocidad); // el infinito, siempre con el de URBE
    const enHueco = inicio + t.largo + hueco / 2;
    j.tramos++;
    // en el espacio entre tramos aparecen poderes y las letras del reto, nunca donde pasará un vehículo en marcha
    const libres = [-1, 0, 1].filter(c => !estorba(objetos, { clase: 'poder', carril: c, d: enHueco, nace: j.recorrido }));
    // cada tanto, en vez de lo de siempre, una caja con Maltas
    if (libres.length && enHueco >= (j.proximaCaja ??= j.recorrido + PRIMERA_CAJA)) {
      crear({ clase: 'cofre', tipo: sorteoCaja(), carril: azar(libres), d: enHueco });
      j.proximaCaja = enHueco + (CAJA_CADA[0] + Math.random() * (CAJA_CADA[1] - CAJA_CADA[0])) / factorCajas(j.poder.tabla > 0, metas.diseno);
    } else if (libres.length) {
      if (j.tramos % 3 === 1) crear({ clase: 'poder', tipo: azar(SORTEO), carril: azar(libres), d: enHueco });
      const palabra = palabraDe(metas.reto.fecha);
      // una sola a la vez: si no, quedan por delante copias de la misma letra que ya no sirven
      if (j.tramos % 2 === 0 && metas.reto.letras < palabra.length && !objetos.some(o => o.clase === 'letra' && !o.fuera)) crear({ clase: 'letra', tipo: palabra[metas.reto.letras], carril: azar(libres), d: enHueco });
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
    j.chapas += valorChapa(j.poder.tabla > 0, metas.diseno); // la tabla de oro las vale doble
    if (j.chapas >= 350) ganarLogro('chapas');
    if (!j.usoTabla) {
      sumar('chapasSinTabla', j.chapas, 0);
      if (j.chapas >= 200) ganarLogro('sinTabla');
    }
    j.racha = siguienteRacha(j.racha, j.tiempoRacha);
    j.tiempoRacha = RACHA;
    sonidos.chapa(j.racha);
    j.seguidas = j.tiempoSeguidas > 0 ? j.seguidas + 1 : 1;
    j.tiempoSeguidas = RACHA_LARGA;
    j.mejorRacha = Math.max(j.mejorRacha, j.seguidas);
    if (j.seguidas >= LOGRO_RACHA) ganarLogro('racha');
    sumar('racha', j.seguidas);
    if (o.cae) sumar('lluvia', 1);
    const premio = premioRacha(j.seguidas, j.multiplicador);
    if (premio) {
      cartelPremio(`¡${j.seguidas} chapas seguidas! +${numero(premio)}`, premio, true);
      sonidos.mision();
      vibrar(25);
      efectos.soltar(0xffd21e, homer.position.x, j.y + 0.9, 0.2, { n: quietud.matches ? 6 : ahorro ? 12 : 24, fuerza: 2.6, tam: 0.07, vida: 0.5, luz: true }); // aro dorado de la racha
    }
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
  if (o.clase === 'cofre') { // se lleva puesta: se abre al terminar la partida
    (j.cofres ??= []).push(o.tipo);
    const color = { malta: 0x6f9bff, dorada: 0xffc21e, diamante: 0x5ff2ff }[o.tipo];
    festejar();
    efectos.soltar(color, x, y, z, { n: ahorro ? 12 : 30, fuerza: 2.2, tam: 0.15, vida: 0.8, luz: true });
    if (o.tipo === 'malta') sonidos.mision();
    else { sonidos.record(); confeti(o.tipo === 'diamante' ? 120 : 60); }
    anunciar(`📦 ${CAJAS[o.tipo].nombre}`, 'record');
    return aviso(`¡Guardada! Llevas ${j.cofres.length}. Se abren al terminar la partida`, 3);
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
    const palabra = palabraDe(metas.reto.fecha), indice = metas.reto.letras;
    if (o.tipo !== palabra[indice]) return;
    efectos.soltar(0xffcf2e, x, y, z, { n: 14, fuerza: 1.5, tam: 0.12, vida: 0.6, luz: true });
    for (const otra of objetos) if (otra.clase === 'letra') quitar(otra); // las repetidas ya no sirven
    const completa = recogerLetra(metas);
    if (completa) metas.porAbrir.push(`palabra${palabra.length}`); // la caja se abre al terminar la partida
    guardar();
    sonidos.chapa(5 + indice * 4); // cada letra suena más aguda que la anterior
    const pantalla = punto.copy(o.m.position).project(camara);
    llenarPalabra(o.tipo, indice, (pantalla.x + 1) / 2 * innerWidth, (1 - pantalla.y) / 2 * innerHeight, completa);
    return;
  }
  sonidos.poder();
  festejar();
  if (o.tipo === 'caja') abrirSorpresa();
  else darPoder(o.tipo);
  llevar('poderes');
  vibrar(30);
}

// ---------- la palabra del día arriba: la letra gira, sube y encaja; las que faltan son casillas blancas ----------
let escondePalabra;
function llenarPalabra(letra, indice, x, y, completa) {
  const caja = $('palabra'), palabra = palabraDe(metas.reto.fecha), calma = quietud.matches;
  caja.className = 'capa';
  caja.replaceChildren(...[...palabra].map((c, i) => Object.assign(document.createElement('i'), { textContent: c, className: i < indice ? 'llena' : '' })));
  caja.hidden = false;
  caja.setAttribute('aria-label', `Palabra ${palabra}: ${indice + 1} de ${palabra.length}`);
  const casilla = caja.children[indice];
  const encaja = () => {
    casilla.className = 'llena nueva';
    if (!completa) return;
    caja.classList.add('completa'); // ola y reflejo sobre todas las letras
    caja.querySelectorAll('i').forEach((el, i) => el.style.setProperty('--i', i));
    sonidos.record();
    anunciar('📦 ¡PALABRA COMPLETA!', 'record');
    aviso(`¡Ganaste una caja! Se abre al terminar la partida`, 3.5);
  };
  clearTimeout(escondePalabra);
  escondePalabra = setTimeout(() => { caja.hidden = true; }, completa ? 4200 : 2600);
  if (calma) return encaja();
  const meta = casilla.getBoundingClientRect(), vuela = Object.assign(document.createElement('b'), { className: 'letraVuela', textContent: letra });
  document.body.append(vuela);
  vuela.animate([
    { transform: `translate(${x - 30}px, ${y - 30}px) scale(1.6) rotateY(0turn)` },
    { transform: `translate(${(x + meta.left) / 2}px, ${Math.min(y, meta.top) - 60}px) scale(1.9) rotateY(1turn)`, offset: 0.5 },
    { transform: `translate(${meta.left + meta.width / 2 - 30}px, ${meta.top + meta.height / 2 - 30}px) scale(0.6) rotateY(2turn)` },
  ], { duration: 650, easing: 'cubic-bezier(.3, 0, .2, 1)' }).onfinish = () => { vuela.remove(); encaja(); };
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

// uno cada tanto, a un lado y lejos; el nivel que se ve es el del escenario ya cambiado (tras el túnel)
const COLORES_FUEGO = [0xff3fb4, 0x3dfcff, 0xffd21e, 0x6dff3b, 0xff7a00];
function festival(dt) {
  if ((j.cohete -= dt) > 0 || !hayFuegos(mundo.nivel(), { ahorro, calma: quietud.matches })) return;
  j.cohete = j.festejo > 0 ? 0.35 : 0.9 + Math.random() * 1.6;
  efectos.fuego(azar(COLORES_FUEGO), azar([-1, 1]) * (3 + Math.random() * 8), 10 + Math.random() * 5, -46 - Math.random() * 12);
}
// la franja se acerca por la pista y, cerca, un contador dice cuánto falta
function marcar() {
  const falta = faltaMarca(j.mejor, j.recorrido);
  if (falta === null) return;
  const delante = j.mejor - j.recorrido;
  marcaPista.visible = delante < VISTA && delante > -8;
  marcaPista.position.z = -delante;
  $('marca').hidden = !(falta > 0 && falta <= AVISO_MARCA);
  if (!$('marca').hidden) escribir('marca', `Récord de distancia en ${Math.ceil(falta / 10) * 10} m`);
  if (falta > 0 || j.superado) return;
  j.superado = true;
  anunciar('¡Tu carrera más larga!', 'record');
  confeti();
  sonidos.record();
}
function paso(dt) {
  if (!j || cuento) return;
  if (j.esperando) return esperar(dt);
  if (j.muerto !== undefined) return caer(dt);
  if (j.cuenta > 0) return contar(dt);
  // tras la celebración, el final en viñetas (saltable) y a seguir en el infinito
  if (j.festejo > 0) { festival(dt); if ((j.festejo -= dt) <= 0) contarHistoria(FINAL, entrarInfinito, null); return; }
  if (j.intro > 0) return presentar(dt);
  if (j.salida > 0) return salir(dt);
  const p = j.poder;
  for (const k in p) p[k] = Math.max(0, p[k] - dt);
  j.turbo = Math.max(0, (j.turbo ?? 0) - dt);
  const turbo = j.turbo > 0 ? 1.5 : 1; // solo la ventaja de salida acelera
  const infinito = j.infinito !== undefined; // en el infinito los escenarios se repiten y los perros ya están rescatados
  const nivel = Math.min(NIVELES.length, nivelDe(enVuelta(j.recorrido, j.infinito)));
  if (nivel !== j.nivel) {
    j.nivel = nivel;
    if (!infinito && CAPITULOS[nivel]) capitulo(CAPITULOS[nivel]);
    else anunciar(NIVELES[nivel - 1], 'lugar');
    if (!infinito) for (const [id, desde] of LLEGADAS) if (nivel >= desde) ganarLogro(id);
    if (!infinito && !j.revividas && nivel >= 2) ganarLogro(nivel >= 4 ? 'urbeSinRevivir' : 'paseoSinRevivir');
    for (const perro of perros) if (!infinito && perro.desdeNivel === nivel) {
      sonidos.ladrido();
      hablar('Homer', perro.nombre, { prioridad: 3 });
    }
  }
  for (const perro of perros) perro.grupo.visible = infinito || nivel >= perro.desdeNivel;
  // ritmo: lo que corren las piernas; velocidad: lo que avanza el mundo (con la Monster, menos)
  const ritmo = j.soloInfinito ? velocidadSolo(j.recorrido - j.infinito, j.huidas, turbo)
    : infinito ? velocidadInfinito(j.recorrido - j.infinito, j.huidas, turbo) : velocidadReal(j.recorrido, turbo);
  j.lenta = Math.min(1, Math.max(0, (j.lenta ?? 0) + (p.monster > 0 ? dt : -dt) * 2.5)); // entra y sale sin tirón
  // la tabla Atardecer calma el mundo (entra y sale sin tirón, y nunca por debajo de la velocidad de arranque)
  j.calmaTabla = (j.calmaTabla ?? 1) + (factorMundoTabla(p.tabla > 0, metas.diseno) - (j.calmaTabla ?? 1)) * Math.min(1, dt * 3);
  const mundoLento = velocidadMundo(ritmo, j.lenta);
  const velocidad = j.calmaTabla < 0.999 ? Math.max(Math.min(mundoLento, MINIMA_LENTA), mundoLento * j.calmaTabla) : mundoLento;
  j.ritmo = ritmo;
  if (infinito) j.neon = Math.min(1, j.neon + dt * 0.5);
  if (j.capitulo > 0 && (j.capitulo -= dt) <= 0) $('capitulo').hidden = true;
  j.tropiezo = Math.max(0, j.tropiezo - dt);
  j.cambio = Math.max(0, j.cambio - dt);
  pasarGesto(j.salto, dt);
  pasarGesto(j.resbalon, dt);
  j.esquive = Math.max(0, j.esquive - dt);
  j.tiempoCombo = Math.max(0, j.tiempoCombo - dt);
  j.tiempoRacha = Math.max(0, j.tiempoRacha - dt);
  j.tiempoSeguidas = Math.max(0, j.tiempoSeguidas - dt);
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
  j.estela = Math.min(1, Math.max(0, (velocidad - 17) / 22) + (turbo > 1 ? 0.55 : 0));
  j.recorrido += avance;
  if (infinito) {
    const metros = Math.floor(j.recorrido - j.infinito), antes = j.metrosInfinito ?? 0;
    if (metros > antes) {
      j.metrosInfinito = metros;
      sumar('infinitoMetros', metros, metros - antes);
      if (metros >= 1000) ganarLogro('infinito1000');
    }
  }
  marcar();
  preparar(velocidad);
  // el evento se avisa un par de segundos antes de llegar
  if (j.porAvisar && j.porAvisar.d - j.recorrido < velocidad * 1.8) {
    const nombre = j.porAvisar.nombre;
    anunciar(infinito && nombre === 'rafaga' ? '¡Ráfaga de cafeteras!' : AVISOS_EVENTO[nombre], 'record');
    if (nombre === 'rafaga') { sonidos.avisoCafetera(); if (!infinito) hablar('Bana', 'lanzar', { prioridad: 2 }); }
    else sonidos.mision();
    j.porAvisar = undefined;
  }
  if (j.jefe || (!infinito && j.recorrido >= TIRA_DESDE && j.pista >= PISTAS.length)) pelear(dt);
  sumar('puntos', j.puntos);

  homer.position.x += (j.carril * ANCHO - homer.position.x) * Math.min(1, dt * SEGUIR * factorGiro(p.tabla > 0, metas.diseno));
  const volando = p.empanada > 0;
  // al agarrar la empanada salta sobre ella; va montado hasta tocar el piso
  if (volando && !j.montado) { j.montado = true; j.subir = MONTAR; }
  j.subir = Math.max(0, j.subir - dt);
  if (volando) j.gracia = 1;
  else j.gracia = Math.max(0, j.gracia - dt);
  // recién revivido parpadea (2,5 veces por segundo) mientras no le pueden pegar
  j.parpadea &&= j.gracia > 0;
  homer.visible = !j.parpadea || quietud.matches || Math.floor(j.gracia * 5) % 2 === 0;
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
    if (o.cae && !o.atraida) o.m.position.y = o.y + caidaChapa(o.m.position.z, quietud.matches);
    if (o.desde !== undefined) (o.corte ? cortar : cruzar)(o, dt);
    if (o.zig) o.m.position.x = zigzag(o.carril, o.d - j.recorrido) * ANCHO;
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
      if (aguantaRoce(p.tabla > 0, metas.diseno)) { // la tabla Lago desliza por el roce, sin tropezar
        efectos.soltar(0x8ff0ff, homer.position.x, j.y + 0.3, 0.2, { n: 5, fuerza: 1.2, tam: 0.05, vida: 0.3, luz: true });
        continue;
      }
      if (j.tropiezo > 0) {
        homer.position.x = j.carril * ANCHO; // ya rebotado: si ahí se acaba, no queda metido en el costado
        if (golpe(o, true)) return;
      }
      else tropezar();
    } else suelo = techoDe(o); // se acabó la inmunidad estando dentro: queda arriba
  }

  // sobre un vehículo suelto o un carro se corre: caer encima (o casi) nunca mata
  for (const o of objetos) {
    const techo = techoSuelto(o);
    if (!techo || o.fuera || !cruza(o.antes, o.m.position.z, o.largo) || Math.abs(o.m.position.x - homer.position.x) > 1.1) continue;
    if (seApoya(techo, Math.max(j.y, suelo))) suelo = Math.max(suelo, techo);
  }

  // altura de Homer
  j.pideSalto = Math.max(0, j.pideSalto - dt);
  if (volando) {
    j.y += (ALTURA_VUELO - j.y) * Math.min(1, dt * 4.5); // sube sin teletransportarse
    j.borde = 0;
    j.vy = 0; j.desliz = 0; j.enSuelo = false; j.aire = SALTO * 0.5; j.deAlto = true; j.conSalto = false;
  } else {
    j.borde = Math.max(0, j.borde - dt);
    if (j.pideSalto > 0 && puedeSaltar(j.enSuelo, j.borde)) {
      j.borde = 0;
      j.voltea = p.zapatos > 0 && Math.random() < 0.5;
      j.rodar = 0;
      j.truco = p.tabla > 0 ? sortearTruco(Math.random, { calma: quietud.matches }) : null; // truco de la tabla en este salto
      j.salto = gestoNuevo(j.salto);
      j.vy = p.zapatos > 0 ? IMPULSO_ZAPATOS : IMPULSO * Math.sqrt(factorSalto(p.tabla > 0, metas.diseno)); j.enSuelo = false; j.aire = 0; j.desliz = 0; j.pideSalto = 0; j.picada = j.rodada = false; j.conSalto = true;
      j.deAlto = p.zapatos > 0;
      j.aplaste = 0; j.estira = DEFORMA;
      sonidos.salto();
      llevar('saltos');
      const regalo = chapasPorSalto(p.tabla > 0, metas.diseno); // la tabla Feria
      if (regalo) {
        j.chapas += regalo;
        sonidos.chapa(j.racha);
        efectos.soltar(azar([0xff3fb4, 0xffd21e, 0x1fa7e0]), homer.position.x, j.y + 0.6, 0.2, { n: ahorro ? 6 : 14, fuerza: 1.6, tam: 0.08, vida: 0.5, luz: true });
      }
      (j.hechos ??= {}).metrosSinSaltar = 0;
      j.saltoTabla = p.tabla > 0;
    }
    const [y, vy] = volar(j.y, j.vy, dt);
    j.vy = vy;
    // antes de mover: una bajada de golpe puede tocar el piso en este mismo cuadro
    if (caidaRapida(j.vy, j.enSuelo) && !quietud.matches) efectos.caida();
    j.y = y;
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
        else if (!j.montado) j.aterriza = ATERRIZA;
        sonidos.aterrizar();
        efectos.soltar(0xfff3b0, homer.position.x, suelo + 0.15, 0.1, { n: 8, fuerza: 1.2, tam: 0.04, vida: 0.3, luz: true, estira: 0.08 });
      }
      if (j.montado) { // aterriza agachado y la empanada se deshace en migas
        j.montado = false;
        j.bajaEmpanada = BAJA_EMPANADA;
        efectos.soltar(MIGA, homer.position.x, suelo + 0.2, 0, { n: ahorro ? 8 : 16, fuerza: 1.4, tam: 0.09, vida: 0.6, sube: 1 });
      }
      // un salto sobre la tabla cuenta como truco al caer (también con «reducir movimiento», sin el giro)
      if (j.saltoTabla && p.tabla > 0) {
        const puntos = Math.round(TRUCO_PUNTOS * j.multiplicador * factorTruco(true, metas.diseno)); // la neón los duplica
        cartelPremio(`¡Truco! +${numero(puntos)}`, puntos, factorTruco(true, metas.diseno) > 1);
        if (llevar('trucos') >= 8) ganarLogro('trucos5');
      }
      j.saltoTabla = false;
      j.y = suelo; j.vy = 0; j.enSuelo = true; j.truco = null;
      if (j.picada) { // rodada compacta: dura lo mismo que el deslizamiento y protege igual
        j.picada = false;
        j.rodada = !quietud.matches && !(p.tabla > 0);
        j.desliz = DESLIZ; j.rodar = j.aterriza = 0;
      }
    } else if (j.y > suelo + 0.05) {
      if (j.enSuelo) { j.enSuelo = false; j.aire = SALTO * 0.6; j.borde = COYOTE; j.conSalto = false; } // se acabó el techo
    }
    if (!j.enSuelo) j.aire += dt;
  }
  if (j.enSuelo && j.y > 1.9) {
    j.techo += avance;
    tramoSeguido('techoSeguidos', avance, 150, 'techoLargo');
    if (j.techo >= 1) { sumar('techo', Math.floor(j.techo)); j.techo %= 1; }
  }
  j.desliz = restoDesliz(j.desliz, j.enSuelo, dt);
  if (j.deslizAntes > 0 && j.desliz <= 0 && j.enSuelo && !j.rodada && !quietud.matches) j.levanta = LEVANTA; // al terminar de deslizar se levanta y arranca
  j.deslizAntes = j.desliz;
  if (j.enSuelo && j.y <= 1.9 && j.hechos) j.hechos.techoSeguidos = 0; // tocó la calle
  if (!volando) tramoSeguido('metrosSinSaltar', avance, 700, 'sinSaltar');

  const enTabla = p.tabla > 0;
  j.rodar = Math.max(0, j.rodar - dt);
  j.aterriza = Math.max(0, j.aterriza - dt);
  if (j.tablaAntes && !(p.tabla > 0) && j.enSuelo && !j.montado && !quietud.matches) j.bajaTabla = BAJA_TABLA;
  j.tablaAntes = p.tabla > 0;
  for (const k of ['bajaEmpanada', 'subeTabla', 'bajaTabla', 'levanta']) j[k] = j.enSuelo ? Math.max(0, (j[k] ?? 0) - dt) : 0;
  j.trastabilla = Math.max(0, j.trastabilla - dt);
  const vuelo = Math.min(1, j.aire / (p.zapatos > 0 ? SALTO * 1.4 : SALTO));
  const truco = enTabla && !j.enSuelo && !j.montado && j.truco && vuelo < 1 ? trucoTabla(j.truco, vuelo, { calma: quietud.matches }) : null;
  if (j.montado) {
    if (j.subir > 0 && !quietud.matches) { animar('empanadaSubir'); posar('empanadaSubir', 1 - j.subir / MONTAR); } // brinca, la monta y despega
    else { animar('empanada'); posar('empanada', quietud.matches ? 0 : j.ola / OLA % 1); } // «reducir movimiento»: quieto
  } else if (j.desliz > 0 && (j.enSuelo || enTabla)) { // en el aire, bajando de golpe, va con la pose de caída
    const gesto = enTabla ? 'tablaAgacharse' : j.rodada ? 'rodar' : 'deslizar'; // sobre la tabla se agacha en vez de deslizarse
    animar(gesto);
    posar(gesto, 1 - j.desliz / DESLIZ);
  } else if (enTabla) { // sus propias animaciones: meciéndose en el suelo y, en el aire, el salto entero
    if (!j.enSuelo) { animar('tablaSalto'); posar('tablaSalto', quietud.matches ? 0 : vuelo); }
    else if (j.subeTabla > 0) { animar('tablaSubir'); posar('tablaSubir', 1 - j.subeTabla / SUBE_TABLA); }
    else {
      animar('tablaSurf');
      if (quietud.matches) anim.tablaSurf.time = 0;
    }
  } else if (!j.enSuelo) {
    // rodillas recogidas hasta pasar lo más alto y luego las piernas buscan el piso; si se acabó el techo, cae sin recogerlas
    // con un salto propio (j.conSalto) va el clip entero; si se cayó de un borde o se acabó el tiempo, la caída en bucle
    const largo = p.zapatos > 0;
    const entero = j.conSalto && vuelo < 1 && !j.picada;
    const cayendo = !entero && (j.vy < -2 || (j.vy <= 0 && actual !== anim.saltar && actual !== anim.saltoCompleto && actual !== anim.saltoLargo));
    const gesto = j.voltea && !enTabla ? 'voltereta' : entero ? (largo ? 'saltoLargo' : 'saltoCompleto') : cayendo || j.picada ? 'caida' : 'saltar';
    animar(gesto);
    if (gesto !== 'caida') posar(gesto, vuelo); // la caída corre sola, en bucle
  } else if (j.rodar > 0 && !enTabla) { animar('rodar'); posar('rodar', 1 - j.rodar / RODAR); }
  else if (j.esquive > 0 && !enTabla) {
    const gesto = j.carril < j.antes ? 'carrilIzq' : 'carrilDer';
    animar(gesto);
    posar(gesto, 1 - j.esquive / ESQUIVE);
  } else if (j.trastabilla > 0 && !enTabla) { animar('tropezon'); posar('tropezon', 1 - j.trastabilla / TRASTABILLA); }
  else if (j.levanta > 0 && !enTabla) { animar('deslizarCarrera'); posar('deslizarCarrera', 1 - j.levanta / LEVANTA); }
  else if (j.aterriza > 0 && !enTabla) { animar('saltoAterrizaje'); posar('saltoAterrizaje', 1 - j.aterriza / ATERRIZA); }
  else if (j.bajaEmpanada > 0 && !enTabla) { animar('empanadaBajar'); posar('empanadaBajar', 1 - j.bajaEmpanada / BAJA_EMPANADA); }
  else if (j.bajaTabla > 0 && !enTabla) { animar('tablaBajar'); posar('tablaBajar', 1 - j.bajaTabla / BAJA_TABLA); }
  else animar('correr');
  anim.correr.timeScale = zancadaDe(ritmo) * SPRINT.ritmo;
  // un paso en cada apoyo, solo con la animación de correr sobre la calle o un techo
  const corre = j.enSuelo && !volando && actual === anim.correr;
  if (corre && j.zancada !== undefined && pisada(j.zancada, anim.correr.time, SPRINT.apoyos)) sonidos.paso();
  j.zancada = corre ? anim.correr.time : undefined;
  // sobre la empanada: la ola, el salto para subirse, la curva y cuánto pesa la pose de surf
  const calma = quietud.matches;
  ola(j.ola += dt, calma || !volando, olaAhora);
  montar(j.subir, calma, subida);
  j.ladeo = j.montado && j.esquive > 0 ? ladeoEmpanada(1 - j.esquive / ESQUIVE, Math.sign(j.carril - j.antes), calma) : 0;
  j.peso += ((j.montado ? 1 : 0) - j.peso) * Math.min(1, dt * 10);
  if (j.peso < 0.01) j.peso = 0;
  homer.position.y = j.pie = j.y + (j.montado ? GROSOR + olaAhora.sube + subida.alto : enTabla ? 0.18 : 0); // altura de los pies
  gesticular(dt, enTabla, j.carril * ANCHO);
  tablaEmpanada.visible = j.montado;
  tablaEmpanada.scale.setScalar(subida.tam);
  tabla.visible = enTabla && !j.montado;
  tabla.position.set(homer.position.x, homer.position.y - 0.08, 0);
  j.culebra = Math.max(0, j.culebra - dt);
  j.caeTabla = truco ? 0.45 * Math.sin(Math.PI * vuelo) : 0; // al voltearse baja un poco, para no atravesarle los pies
  j.vaiven = 0;
  if (enTabla) { // apunta hacia adelante y serpentea al cambiar de carril; en el salto, el truco
    j.reloj += dt;
    const giro = truco ?? inclinacionTabla(1 - j.culebra / CULEBREA, j.sentido, j.reloj, { calma: quietud.matches });
    tabla.rotation.set(giro.rx, Math.PI / 2 + giro.ry, giro.rz, 'YXZ');
    tabla.position.y -= j.caeTabla;
    // inclinada, sus puntas bajan: se sube lo justo para que no se hunda en la calle (y Homer con ella)
    if (!truco && j.enSuelo) {
      const sube = 0.85 * Math.abs(Math.sin(giro.rz)) + 0.48 * Math.abs(Math.sin(giro.rx));
      tabla.position.y += sube;
      homer.position.y += sube;
    }
    // los pies van fijos en la tabla: Homer gira y se ladea con ella (en el truco no: la tabla gira sola)
    const sigue = truco || j.montado ? 0 : 1;
    homer.rotation.y = giro.ry * sigue;
    homer.rotation.z = -giro.rx * 0.8 * sigue;
    j.vaiven = giro.x ?? 0;
  }
  seguir(dt);
  j.alto = alturaCamara(j.alto, j.y, dt); // sube con Homer para no tapar la pista
  camara.position.y = CAMARA.y + j.alto + (calma ? 0 : sacudida(j.sacude));
  camara.position.x += (homer.position.x * seguirCamara(j.peso) - camara.position.x) * Math.min(1, dt * 7);
  camara.rotation.z += ((calma ? 0 : ladeoCamara(j.esquive, j.carril - j.antes)) - camara.rotation.z) * Math.min(1, dt * 9);
  const apertura = aperturaDe(velocidad, !j.enSuelo && !calma);
  camara.fov += (apertura - camara.fov) * Math.min(1, dt * 3);
  camara.updateProjectionMatrix();
  const rapidez = calma || ahorro ? 0 : Math.round(Math.min(1, Math.max(0, (camara.fov - 63) / 12)) * 30) / 100; // líneas de velocidad en los bordes
  if (rapidez !== j.lineas) { j.lineas = rapidez; $('lineas').style.opacity = rapidez; }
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

  musica(p.verity > 0 ? 'verity' : j.cancion, p.monster > 0 ? 0.85 : turbo > 1 ? 1.12 : 1); // con la Monster hasta la canción se estira

  // escenario
  mundo.ir(j.nivel);
  mundo.avanzar(avance);
  festival(dt);

  // Bana huye, tira cosas y habla (en el Modo Infinito no aparece); la primera vez salen las pistas
  if (!infinito) moverBana(dt);
  if (j.introToken !== undefined) animarIntroToken(dt);
  if (j.pista < PISTAS.length && j.recorrido >= PISTAS[j.pista][0]) {
    aviso(PISTAS[j.pista][1], 2.8);
    if (++j.pista === PISTAS.length) localStorage.setItem('homer.tutorial', '1');
  }
  j.frase -= dt;
  if (j.frase <= 0) {
    // si no hay un aviso en pantalla, Bana suelta una de sus frases; si lo hay, se quita
    if (!infinito && $('bana').hidden && j.pista === PISTAS.length) hablar('Bana', 'azar', { prioridad: 1 });
    $('bana').hidden = true;
    j.frase = 6 + Math.random() * 6;
  }

  // obstáculos sueltos y cosas que se recogen
  for (const o of objetos) {
    if (o.fuera) continue;
    const pos = o.m.position;
    if (o.tipo === 'bajo' && o.clase === 'obstaculo') lanzar(o.m);
    if (o.clase === 'malta' || o.clase === 'cofre') {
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
    if (!o.atraida && p.tabla > 0) { // selva: chapas cercanas; neón URBE: letras y cajas
      const r = o.clase === 'chapa' ? radioImanTabla(true, metas.diseno) : o.clase === 'letra' || (!volando && o.clase === 'cofre') || (o.clase === 'poder' && o.tipo === 'caja') ? radioImanLetras(true, metas.diseno) : 0;
      if (r && pos.z > -r && pos.z < 1 && Math.abs(pos.x - homer.position.x) < r * 0.6) o.atraida = true;
    }
    if (o.atraida) { // el desodorante las trae hasta Homer
      const meta = atraer.set(homer.position.x, j.y + 0.9, 0);
      pos.lerp(meta, Math.min(1, dt * 12));
      if (pos.distanceTo(meta) < 0.9 && recoger(o)) return;
      continue;
    }
    if (pos.z - (o.largo || 0) > 7) { if (o.clase === 'token') tokenAtras(); quitar(o); continue; }
    if (o.clase === 'obstaculo' && j.cambio > 0 && !inmune && o.antes < 0 && pos.z >= 0 && o.carril === j.antes && j.carril !== j.antes) raspar();
    else if (o.clase === 'obstaculo' && !inmune && o.antes < 0 && pos.z >= 0 && Math.abs(pos.x - homer.position.x) <= 1.1
      && porUnPelo(o.tipo, j.y, j.desliz > 0, j.salto, j.resbalon, techoSuelto(o))) {
      j.salto.fresco = j.resbalon.fresco = 0; // un premio por gesto
      raspar('¡Por un pelo');
    }
    if (SOLIDOS.includes(o.tipo)) continue;
    if (!cruza(o.antes, pos.z, o.largo) || Math.abs(pos.x - homer.position.x) > 1.1) continue;
    if (o.clase === 'trampolin') {
      if (!volando && j.y < 0.7) rebotar();
    } else if (o.clase === 'obstaculo') {
      if (inmune || !choca(o.tipo, j.y, j.desliz > 0, techoSuelto(o))) continue;
      if (golpe(o, pos.z > 0.7)) return; // pasada la trompa es de costado: no se corre el vehículo
    } else if ((o.clase === 'malta' || o.clase === 'token' || o.clase === 'cofre') && volando) continue; // hay que ganárselos corriendo, no volando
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
  (j.hechos ??= {}).metrosSinSaltar = 0;
  Object.assign(j, { vy: IMPULSO_TRAMPOLIN, enSuelo: false, aire: 0, desliz: 0, picada: false, rodada: false, pideSalto: 0, rodar: 0, voltea: true, aplaste: 0, estira: DEFORMA, deAlto: true });
  sonidos.trampolin();
  vibrar(30);
  ganarLogro('trampolin');
}

function ponerSombra(s, de, visible) {
  s.visible = visible;
  if (!visible) return;
  const guia = s === sombraHomer, { x, y, z } = de.position;
  const piso = guia ? pisoBajo(techoEn(x, z, true), y) : techoEn(x, z);
  // los techos de los buses sobresalen un poco de TECHO: la guía va por encima para no quedar tapada
  s.position.set(x, piso + (guia && piso > 0 ? 0.11 : 0.06), z);
  // sobre la empanada, la sombra tiene su tamaño y no se achica con la altura: marca bien dónde va a caer
  s.scale.setScalar(guia && j?.montado ? 1.25 : Math.max(guia ? 0.6 : 0.35, 1 - Math.max(0, y - piso) * (guia ? 0.1 : 0.18)));
  if (!guia) return;
  const sube = techoEn(x, z - 0.3) - techoEn(x, z + 0.3); // sin los sueltos: solo las rampas inclinan la sombra
  s.rotation.x = Math.abs(sube) < 0.4 ? Math.atan2(sube, 0.6) : 0; // se acuesta sobre la rampa
}
function imagen() {
  if (!j) return {};
  if (j.muerto !== undefined) return { golpe: Math.max(0, j.muerto / CAIDA) };
  return { velocidad: j.estela * (1 - 0.65 * luzNoche.value), verity: j.poder.verity > 0 ? 1 : 0, golpe: Math.max(0, (j.tropiezo - TROPIEZO + 0.5) * 1.2) };
}
const reloj = new THREE.Clock();
// curva lateral y lo que pasa por el cielo (solo se ven; curva.js decide cuánto se tuerce)
const modoDeCurva = modoCurva(location.search), curva = nuevaCurva();
let recorridoVisto = 0;
function curvar(dt, noche) {
  if (j?.muerto !== undefined) dt = 0; // con el mundo detenido tras el choque, tampoco se tuerce
  const recorrido = j?.recorrido ?? 0, avance = Math.min(2, Math.max(0, recorrido - recorridoVisto));
  recorridoVisto = recorrido;
  if (modoDeCurva !== 'no') curvaLado.value.x = avanzarCurva(curva, dt, hayCurva(modoDeCurva, mundo?.nivel()), quietud.matches).lado;
  mundo?.girar(curvaLado.value.x * avance * 0.3);
  efectos.aire(avance, dt, noche, { corriendo: !!j && !(j.festejo > 0), ahorro, calma: quietud.matches, banderines: mundo?.nivel() !== 1 });
}
function cuadro(real) {
  if (j?.congela > 0 && !j.pausa) { // pausa de impacto: se dibuja la misma escena
    j.congela -= real;
    return post.dibujar(escena, camara, imagen());
  }
  let dt = real;
  if (j?.lento > 0 && !j.pausa) { j.lento -= real; dt = real * 0.45; } // cámara lenta
  if (!j?.pausa) {
    paso(dt);
    if (curvaBrazos) quitarPose(curvaBrazos);
    mezclador?.update(dt);
    // el serpenteo de lado es solo de dibujo: se mueve el modelo, no el sitio donde choca
    if (modeloHomer) modeloHomer.position.x = tabla?.visible && j && j.muerto === undefined ? j.vaiven : 0;
    if (j?.ladeo) {
      GIRO.forEach(([, , grados], i) => { curvaBrazos.angulos[i] = grados * j.ladeo * j.peso * Math.PI / 180; });
      ponerPose(curvaBrazos);
    }
    if (j?.peso > 0) surfear();
    else if (tabla?.visible && j && j.muerto === undefined && !(j.desliz > 0) && (actual === anim.tablaSurf || actual === anim.tablaSalto)) surfTabla();
    else if (j?.muerto === undefined && j?.enSuelo && [anim.correr, anim.deslizar, anim.rodar, anim.aterrizar, anim.saltoAterrizaje, anim.tropezon, anim.carrilIzq, anim.carrilDer, anim.caidaCarrera, anim.empanadaBajar, anim.deslizarCarrera, anim.arranque].includes(actual)) pisar();
    if (bana.visible) {
      if (j && banaSuelta) mezclarBana(dt);
      mezcladorBana?.update(j || plano !== null ? dt : dt * 0.3);
      if (mezcladorBana) seguirManos();
    }
    for (const m of mezcladoresPerros) m.update(dt);
    if (mezcladoresPerros.length) brincar(dt);
    if (!j && !cuento && plano !== null) portada(dt); // detrás de la historia la portada se queda quieta
    if (prueba && !quietud.matches) { // la vista previa grande también gira
      if (prueba.clave === 'diseno') tabla.rotation.y += dt * 1.2;
      else if (prueba.clave === 'empanada') homer.rotation.y += dt * 0.8;
    }
    mundo?.animar(dt, camara); // la cámara, para lo que va clavado al cielo (la silueta de la ciudad)
    mirarEsperanza(dt);
    const tiempo = j ? climaInfinito(j.recorrido, j.infinito) : { noche: PLANOS[plano]?.noche ?? 0, lluvia: 0 }; // fuera del infinito es climaEn
    if (j) tiempo.neon = j.neon;
    clima(tiempo, dt);
    curvar(dt, tiempo.noche);
    const vivo = j && j.muerto === undefined;
    efectos.actualizar(dt, homer, vivo ? j.poder : undefined, vivo ? j.velocidad : 0, ahorro || quietud.matches, quietud.matches);
    // celebrando tampoco se ven
    const estela = !ahorro && !quietud.matches && (prueba ? prueba.clave === 'estela' && prueba.cosa.colores
      : vivo && !(j.festejo > 0) && ESTELAS.find(e => e.id === metas.estela).colores);
    if (estela) efectos.estela(estela, homer, dt, !!prueba);
    distintivos?.actualizar(dt, vivo && !(j.festejo > 0) ? j.poder : undefined, objetos, { calma: quietud.matches, ahorro });
  }
  if (!j?.pausa) girarMuestra(dt); // después de mover la cámara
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
let falloCuadro;
renderer.setAnimationLoop(() => {
  const ahora = performance.now(), dura = ahora - antes;
  antes = ahora;
  if (medidor) renderer.info.reset();
  // sin esto, un solo error deja el juego congelado para siempre (three no pide el cuadro siguiente)
  try { cuadro(Math.min(reloj.getDelta(), 0.05)); } catch (e) { if (!falloCuadro) console.error(falloCuadro = e); }
  if (medidor) medir(dura);
  vigilar(dura);
});

// Al cargar se compila cada sombreador y se sube a la GPU todo lo que la partida puede mostrar
// (los cuatro escenarios, cada objeto, las dos versiones de cada modelo); si no, se haría la primera
// vez que algo aparece, a media carrera, y eso es un tirón
async function calentar() {
  const prueba = new THREE.Group();
  prueba.add(...TIRADOS.map(f => f()), valla(), hueco(), callejero(), marca(), rampa(), trampolin(), chapa(), tablaSuelta(), malta(), ...Object.keys(CAJAS).map(cofre),
    ...Array.from({ length: BUSETAS }, (_, i) => buseta(i)), busCruza(1), carro(), charco(),
    ...vehiculos().flatMap(([tipo, largo, alto]) => tipo === 'movil' ? [larga(1, largo, true)] : alto ? [cava(largo)] : [0, 1, 2].map(i => larga(i, largo))),
    ...Object.values(PODERES).map(f => f()), ...[...palabraDe(metas.reto.fecha)].map(letraSuelta), tokenPirata(),
    sombra(2.5, 1, true));
  prueba.traverse(o => { o.visible = true; }); // la luz de cruce nace apagada y también hay que prepararla
  prueba.visible = false;
  escena.add(prueba);
  tablaEmpanada.visible = marcaPista.visible = true; // va dentro de Homer: se sube con él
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
  distintivos.ensayo(true);
  renderer.setRenderTarget(destino);
  for (const nivel of NIVELES.keys()) { mundo.mostrar(nivel + 1); renderer.render(escena, camara); }
  efectos.ensayo(false);
  distintivos.ensayo(false);
  renderer.setRenderTarget(null);
  mundo.mostrar(1);
  for (const o of recortados) o.frustumCulled = true;
  for (const o of lods) o.autoUpdate = true;
  escena.remove(prueba);
  tablaEmpanada.visible = marcaPista.visible = false;
  destino.dispose();
}

cargar().then(calentar).then(() => {
  aplicarAhorro();
  for (const id of ['jugar', 'abrirTienda', 'abrirMisiones', 'abrirPerfil', 'abrirRecords']) $(id).disabled = false;
  irAlMenu();
  $('portada').hidden = !!motor(); // si ya tocaron mientras cargaba, el sonido está encendido
})
  .catch(e => { console.error(e); $('jugar').textContent = 'No cargaron los modelos'; });

if (location.hostname === 'localhost') window.depurar = { jugar, empezar, empezarInfinito, ganar, pausar, irAlMenu, abrirTienda, abrirMisiones, abrirPerfil, abrirAlbum, abrirRecords, mover, usarTabla, usarVentaja, revivir, paso, crear, cortar: forzarCorte, estado: () => j, objetos: () => objetos, apertura, metas: () => metas, usarTabla, animacion: () => actual && [actual.getClip().name, +actual.time.toFixed(2), +actual.getEffectiveWeight().toFixed(2)],
  cuadro: (segundos = 1 / 60) => cuadro(segundos), camara, homer, escena, musica: estadoMusica, mundo: () => mundo, sombra: sombraHomer, sfx: sfxCargados, renderer, curva }; // cuadro: avanza juego y animaciones a mano
