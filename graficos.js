// Acabado visual: mundo curvado, sombras, cielo y contorno de dibujo. Todo barato para celular.
import * as THREE from 'three';

export const CURVA = 0.0023; // cuánto cae el mundo con la distancia
const CERCA = 7; // metros desde la cámara sin curvar: ahí va Homer
// curva lateral (x; cuánta y cuándo, en curva.js), compartida por todos los sombreadores:
// three copia la envoltura { value } de cada uniforme, pero no el objeto de dentro (no es un Vector2)
export const curvaLado = { value: { x: 0, y: 0 } };
// se mete en el sombreador que usan todas las mallas, antes de que se compile ninguno.
// Un ShaderMaterial propio tiene que incluir <common> y llevar curvaLado en sus uniformes (efectos.js)
THREE.ShaderChunk.common = `uniform vec2 curvaLado;\n${THREE.ShaderChunk.common}`;
for (const s of Object.values(THREE.ShaderLib)) s.uniforms.curvaLado = curvaLado;
THREE.ShaderChunk.project_vertex = THREE.ShaderChunk.project_vertex.replace('gl_Position = projectionMatrix * mvPosition;',
  `float lejos = max( 0.0, - mvPosition.z - ${CERCA}.0 );
mvPosition.x += curvaLado.x * lejos * lejos;
mvPosition.y -= ${CURVA} * lejos * lejos;
gl_Position = projectionMatrix * mvPosition;`);
// three descarta lo que queda fuera de cámara sin saber de la curva: se le da de margen lo que se corre de lado
const cabe = THREE.Frustum.prototype.intersectsSphere;
THREE.Frustum.prototype.intersectsSphere = function (esfera) {
  const radio = esfera.radius, lejos = Math.max(0, this.planes[5].distanceToPoint(esfera.center) + radio - CERCA); // 5: plano cercano
  esfera.radius = radio + Math.abs(curvaLado.value.x) * lejos * lejos;
  const si = cabe.call(this, esfera);
  esfera.radius = radio;
  return si;
};

export function lienzo(w, h, dibujar) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  dibujar(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// cielo en degradado con nubes; el color del horizonte se usa también para la niebla
export function cielo([arriba, medio, horizonte], nube) {
  return lienzo(256, 512, c => {
    const g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, arriba); g.addColorStop(0.28, medio); g.addColorStop(0.46, horizonte); g.addColorStop(1, horizonte);
    c.fillStyle = g; c.fillRect(0, 0, 256, 512);
    c.fillStyle = nube;
    for (const [x, y, r] of [[48, 92, 17], [196, 132, 22], [112, 38, 12], [30, 168, 11], [232, 62, 13]]) {
      c.beginPath();
      for (const [dx, dy, k] of [[-1.3, 0.25, 0.65], [-0.5, -0.2, 0.95], [0.45, -0.05, 0.85], [1.3, 0.3, 0.55], [0, 0.35, 0.9]]) {
        c.moveTo(x + dx * r + r * k, y + dy * r * 0.7);
        c.ellipse(x + dx * r, y + dy * r * 0.7, r * k, r * k * 0.55, 0, 0, Math.PI * 2);
      }
      c.fill();
    }
  });
}

// sombras pintadas: anclan las cosas al piso sin calcular luces
let difusa, recta;
function material(mapa) {
  return new THREE.MeshBasicMaterial({ map: mapa, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
}
const planos = {};
export function sombra(ancho, largo, rectangular = false) {
  difusa ??= material(lienzo(64, 64, c => {
    const g = c.createRadialGradient(32, 32, 4, 32, 32, 32);
    g.addColorStop(0, '#000a'); g.addColorStop(0.65, '#0006'); g.addColorStop(1, '#0000');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  }));
  recta ??= material(lienzo(64, 64, c => { c.shadowColor = '#0009'; c.shadowBlur = 9; c.fillStyle = '#0007'; c.fillRect(8, 3, 48, 58); }));
  const clave = `${ancho}x${largo}`;
  planos[clave] ??= new THREE.PlaneGeometry(ancho, largo, 1, Math.ceil(largo / 3)).rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(planos[clave], rectangular ? recta : difusa);
  m.renderOrder = -1;
  return m;
}

// la de Homer: más marcada, porque sirve para ver dónde va a caer
export function sombraGuia(ancho, largo) {
  const m = sombra(ancho, largo);
  m.material = material(lienzo(64, 64, c => {
    const g = c.createRadialGradient(32, 32, 4, 32, 32, 32);
    g.addColorStop(0, '#000e'); g.addColorStop(0.7, '#000b'); g.addColorStop(1, '#0000');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  }));
  return m;
}

// de noche los personajes se ven: un poco de su propio color y una orilla azulada, como de luna (de 0 a 1; lo pone clima.js).
// Va en su sombreador: sin luces, mallas ni dibujos de más, y de día no cambia nada
export const luzNoche = { value: 0 };
// intensidad de los faroles en todos los escenarios (apagados de día, suaves con lluvia, plenos de noche; lo actualiza clima.js)
export const luzFarol = { value: 0 };
function brillarDeNoche(material) {
  material.onBeforeCompile = s => {
    s.uniforms.luzNoche = luzNoche;
    const marca = '#include <emissivemap_fragment>';
    s.fragmentShader = `uniform float luzNoche;
${s.fragmentShader.replace(marca, `${marca}
float orilla = 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) );
totalEmissiveRadiance += luzNoche * ( diffuseColor.rgb * 0.18 + vec3( 0.16, 0.27, 0.55 ) * orilla * orilla * orilla );`)}`;
  };
  material.customProgramCacheKey = () => 'brilloDeNoche';
}

// línea negra alrededor del personaje, como en los dibujos: una copia un poco más gorda vista por dentro
const HUNDIDO = '0.45'; // metros: así la línea solo sale en el borde de fuera; con menos se dibujaba también entre brazo, camisa y cuerpo
export function contorno(raiz) {
  const mallas = [];
  raiz.traverse(o => { if (o.isSkinnedMesh) mallas.push(o); });
  for (const o of mallas) {
    brillarDeNoche(o.material);
    o.geometry.computeBoundingBox();
    const tam = o.geometry.boundingBox.getSize(new THREE.Vector3());
    const grosor = (Math.max(tam.x, tam.y, tam.z) * 0.0055).toFixed(6);
    const tinta = new THREE.MeshBasicMaterial({ color: 0x14100f, side: THREE.BackSide });
    tinta.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed += normalize( normal ) * ${grosor};`)
        // la copia se dibuja un poco más al fondo (sin moverla en pantalla): así solo asoma en la silueta
        // y no se cuela por los pliegues como grietas negras
        .replace('#include <project_vertex>', `#include <project_vertex>
vec4 atras = projectionMatrix * vec4( mvPosition.xy, mvPosition.z - ${HUNDIDO}, 1.0 );
gl_Position.z = atras.z / atras.w * gl_Position.w;`);
    };
    tinta.customProgramCacheKey = () => `contorno${grosor}`;
    const borde = new THREE.SkinnedMesh(o.geometry, tinta);
    borde.position.copy(o.position); borde.quaternion.copy(o.quaternion); borde.scale.copy(o.scale);
    borde.bind(o.skeleton, o.bindMatrix);
    borde.frustumCulled = false;
    borde.userData.contorno = true; // el modo ahorro lo esconde
    o.parent.add(borde);
  }
}
