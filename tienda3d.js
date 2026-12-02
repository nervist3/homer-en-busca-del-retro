// Casillas de la tienda: un solo dibujante aparte pinta cada modelo girando y lo copia al lienzo de su casilla
import * as THREE from 'three';

export const TAM_CASILLA = 200; // píxeles del dibujo

let aparte; // el segundo dibujante: lo comparten la tienda y la apertura de cajas
export function prestado(tam) {
  aparte ??= new THREE.WebGLRenderer({ alpha: true, antialias: true });
  if (aparte.domElement.width !== tam) aparte.setSize(tam, tam, false);
  return aparte;
}

export function crearVitrina() {
  let dibujante, escena, camara, casillas = [], pedido = 0, antes = 0;
  const caja = new THREE.Box3(), medida = new THREE.Vector3(), centro = new THREE.Vector3();
  function preparar() {
    dibujante = prestado(TAM_CASILLA);
    escena = new THREE.Scene();
    const sol = new THREE.DirectionalLight(0xffffff, 1.8);
    sol.position.set(2, 4, 3);
    escena.add(new THREE.HemisphereLight(0xffffff, 0x8a7060, 2), sol);
    camara = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
    camara.position.set(0, 0.9, 4.2);
    camara.lookAt(0, 0, 0);
  }
  // mete el objeto en un plato giratorio, centrado y del mismo tamaño que los demás
  function montar(objeto, inclina) {
    objeto.removeFromParent(); // el modelo se reutiliza al volver a pintar la tienda: sin esto medía su tamaño ya escalado y saltaba de tamaño en cada compra
    objeto.position.set(0, 0, 0);
    objeto.updateMatrixWorld(true);
    caja.setFromObject(objeto);
    caja.getSize(medida);
    caja.getCenter(centro);
    const escala = 1.9 / Math.max(medida.x, medida.y, medida.z, 0.001);
    objeto.position.copy(centro).negate();
    const dentro = new THREE.Group().add(objeto);
    dentro.scale.setScalar(escala);
    const plato = new THREE.Group().add(dentro);
    const base = new THREE.Group().add(plato);
    base.rotation.x = inclina;
    return { base, plato };
  }
  function cuadro(ahora) {
    casillas = casillas.filter(c => c.lienzo.isConnected);
    if (!casillas.length) { pedido = 0; return; }
    pedido = requestAnimationFrame(cuadro);
    if (ahora - antes < 33) return; // 30 por segundo bastan
    antes = ahora;
    prestado(TAM_CASILLA); // la apertura de cajas lo agranda
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const c of casillas) {
      const r = c.lienzo.getBoundingClientRect();
      if (!r.width || r.bottom < 0 || r.top > innerHeight || (quieto && c.pintada)) continue;
      c.plato.rotation.y = quieto ? 0.6 : ahora / 900;
      escena.add(c.base);
      dibujante.render(escena, camara);
      escena.remove(c.base);
      const tinta = c.lienzo.getContext('2d');
      tinta.clearRect(0, 0, TAM_CASILLA, TAM_CASILLA);
      tinta.drawImage(dibujante.domElement, 0, 0);
      c.pintada = true;
    }
  }
  return {
    // lista: [{ lienzo, objeto, inclina }]. Sin segundo contexto 3D las casillas quedan con su color de fondo
    poner(lista) {
      try { if (!dibujante) preparar(); } catch (e) { console.warn('sin vista 3D en la tienda', e); return; }
      casillas = lista.map(({ lienzo, objeto, inclina = 0 }) => {
        lienzo.width = lienzo.height = TAM_CASILLA;
        return { lienzo, ...montar(objeto, inclina) };
      });
      if (!pedido) pedido = requestAnimationFrame(cuadro);
    },
  };
}
