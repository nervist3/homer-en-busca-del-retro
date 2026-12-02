// Abrir las cajas al terminar la partida: tres toques, cada uno más fuerte, y al tercero revienta
import * as THREE from 'three';
import { prestado } from './tienda3d.js';

export const TOQUES = 3;
const TAM = 640; // píxeles del dibujo de la caja
const ESPERA_TOQUE = 0.22, ESPERA_SEGUIR = 0.9; // segundos: que un doble toque no se lleve dos pasos
const COLORES = { malta: '#6f9bff', dorada: '#ffc21e', diamante: '#5ff2ff', palabra: '#ff3fb4' };
const rebote = t => (t >= 1 ? 1 : 1 - Math.abs(Math.cos(t * Math.PI * 2.5)) * (1 - t) ** 2); // cae y rebota

// capa: el botón de pantalla completa con .titulo, .rayos, dos canvas (.caja y .chispas), .premio y .pista
// opciones: { modelo(tipo) → grupo con userData.tapa, nombre(tipo), abrir() → { tipo, n } | null, pendientes() → [tipo],
//   sonar(que, toque), confeti(n), calma() }
export function crearApertura(capa, { modelo, nombre, abrir, pendientes, sonar, confeti, calma }) {
  const pieza = c => capa.querySelector(c);
  const lienzo = pieza('.caja'), tela = pieza('.chispas'), premio = pieza('.premio'), pista = pieza('.pista');
  let escena, camara, caja, tipo, toques, estado, t, sacude, salto, antes, pedido = 0, chispas = [];
  const modelos = {};

  function preparar() {
    escena = new THREE.Scene();
    const sol = new THREE.DirectionalLight(0xffffff, 1.8);
    sol.position.set(2, 4, 3);
    escena.add(new THREE.HemisphereLight(0xffffff, 0x8a7060, 2), sol);
    camara = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
    camara.position.set(0, 1.75, 6.4);
    camara.lookAt(0, 0.25, 0);
    lienzo.width = lienzo.height = TAM;
  }
  function poner(cual) {
    tipo = cual;
    if (caja) escena.remove(caja);
    caja = modelos[tipo] ??= new THREE.Group().add(modelo(tipo));
    const tapa = caja.children[0].userData.tapa;
    tapa.position.set(0, 0, 0);
    tapa.rotation.set(0, 0, 0);
    escena.add(caja);
    toques = 0; estado = 'espera'; t = 0; sacude = 0; salto = 0; chispas = [];
    capa.style.setProperty('--color', COLORES[tipo.replace(/\d+$/, '')]);
    capa.dataset.estado = estado;
    pieza('.titulo').textContent = nombre(tipo);
    premio.textContent = '';
    decirPista();
  }
  function decirPista() {
    const quedan = pendientes().length;
    pista.textContent = estado === 'abierta' ? (quedan ? `Toca para la siguiente (${quedan})` : 'Toca para seguir')
      : `¡Toca la caja! ${'●'.repeat(toques)}${'○'.repeat(TOQUES - toques)}`;
    capa.setAttribute('aria-label', `${pieza('.titulo').textContent}. ${premio.textContent} ${pista.textContent}`);
  }
  // chispas desde el centro; estrella: las grandes que brillan
  function soltar(n, fuerza, estrella = false) {
    if (calma()) return;
    const x = tela.width / 2, y = tela.height * 0.44;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (0.35 + Math.random()) * fuerza;
      chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - fuerza * 0.5, vida: 0.6 + Math.random() * 0.9, edad: 0,
        r: (estrella ? 9 : 3) + Math.random() * (estrella ? 12 : 6), color: Math.random() < 0.35 ? '#fff' : COLORES[tipo.replace(/\d+$/, '')], estrella });
    }
  }
  function tocar() {
    if (estado === 'espera') {
      if (t < ESPERA_TOQUE) return;
      t = 0;
      sacude = 1; salto = 1;
      if (++toques < TOQUES) {
        sonar('toque', toques);
        soltar(14 * toques, 260 + 120 * toques);
        return decirPista();
      }
      const salio = abrir();
      estado = capa.dataset.estado = 'abierta';
      sonar('revienta', tipo);
      premio.textContent = salio.texto ?? `+${salio.n} ${salio.n === 1 ? 'Malta' : 'Maltas'}`;
      premio.classList.toggle('largo', premio.textContent.length > 14);
      const extra = tipo === 'diamante' ? 2.2 : tipo === 'dorada' || tipo.startsWith('palabra') ? 1.5 : 1;
      soltar(Math.round(70 * extra), 620);
      soltar(Math.round(10 * extra), 380, true);
      confeti(Math.round(60 * extra));
      if (!calma()) pieza('.fogonazo').animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 500, easing: 'ease-out' });
      return decirPista();
    }
    if (t < ESPERA_SEGUIR) return;
    const sigue = pendientes()[0];
    if (sigue) poner(sigue);
    else cerrar();
  }
  function cerrar() {
    capa.hidden = true;
    cancelAnimationFrame(pedido);
    pedido = 0;
  }
  function pintar(dt) {
    t += dt;
    sacude = Math.max(0, sacude - dt * 2.6);
    salto = Math.max(0, salto - dt * 4);
    const quieto = calma(), modeloCaja = caja.children[0], tapa = modeloCaja.userData.tapa, abierta = estado === 'abierta';
    const fuerza = quieto ? 0 : sacude * (0.12 + 0.1 * toques);
    // entra cayendo; mientras espera respira y cada tanto tiembla, como pidiendo que la abran
    const llega = quieto || abierta || toques ? 1 : rebote(Math.min(1, t / 0.8));
    const pide = !quieto && !abierta && t % 1.8 > 1.5 ? Math.sin(t * 40) * 0.03 : 0;
    caja.position.y = (1 - llega) * 3 + (quieto ? 0 : salto * 0.25);
    caja.rotation.set(0, -0.5 + (quieto ? 0 : Math.sin(performance.now() / 900) * 0.25), Math.sin(t * 38) * fuerza + pide);
    const aplasta = quieto ? 0 : abierta ? Math.max(0, 0.35 - t) * Math.sin(t * 26) : salto * 0.14;
    const tam = 1.35 + (abierta || quieto ? 0 : toques * 0.07);
    caja.scale.set(tam * (1 + aplasta), tam * (1 - aplasta), tam * (1 + aplasta));
    // la tapa (en el cajón, las botellas) se asoma con cada toque y al final sale volando
    if (abierta) {
      const v = quieto ? 1 : Math.min(1, t / 0.55), s = 1 - (1 - v) ** 3;
      if (tipo === 'malta') tapa.position.y = s * 0.55 + (quieto ? 0 : Math.sin(t * 5) * 0.04);
      else { tapa.position.set(s * 0.12, s * 0.7, -s * 0.2); tapa.rotation.set(s * 0.4, quieto ? 0 : s * 0.5, -s * 0.35); } // ladeada, enseñando su cara de arriba
    } else tapa.position.y = toques * 0.05 + (quieto ? 0 : salto * 0.12);
    const dibujante = prestado(TAM);
    dibujante.render(escena, camara);
    const tinta = lienzo.getContext('2d');
    tinta.clearRect(0, 0, TAM, TAM);
    tinta.drawImage(dibujante.domElement, 0, 0);
    // chispas
    if (tela.width !== innerWidth || tela.height !== innerHeight) { tela.width = innerWidth; tela.height = innerHeight; }
    const d = tela.getContext('2d');
    d.clearRect(0, 0, tela.width, tela.height);
    chispas = chispas.filter(c => (c.edad += dt) < c.vida);
    for (const c of chispas) {
      c.vy += 700 * dt;
      c.x += c.vx * dt; c.y += c.vy * dt;
      d.globalAlpha = 1 - c.edad / c.vida;
      d.fillStyle = c.color;
      d.beginPath();
      if (c.estrella) {
        for (let k = 0; k < 8; k++) {
          const a = k * Math.PI / 4 + c.edad * 4, r = k % 2 ? c.r * 0.35 : c.r;
          d.lineTo(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r);
        }
      } else d.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      d.fill();
    }
    d.globalAlpha = 1;
  }
  function cuadro(ahora) {
    pedido = requestAnimationFrame(cuadro);
    const dt = Math.min(0.05, (ahora - antes) / 1000 || 0);
    antes = ahora;
    pintar(dt);
  }
  capa.addEventListener('click', tocar);
  return {
    abierta: () => !capa.hidden,
    // abre la pantalla si hay cajas guardadas
    mostrar() {
      const primera = pendientes()[0];
      if (!primera || !capa.hidden) return;
      try {
        if (!escena) preparar();
        capa.hidden = false;
        poner(primera);
        pintar(0);
      } catch (e) { // sin vista 3D no se pierde nada: se abren solas
        console.warn('no se pudo mostrar la apertura', e);
        while (abrir());
        return cerrar();
      }
      capa.focus({ preventScroll: true });
      antes = performance.now();
      pedido = requestAnimationFrame(cuadro);
    },
    tocar,
    avanzar: segundos => pintar(segundos), // para probar sin esperar al navegador
  };
}
