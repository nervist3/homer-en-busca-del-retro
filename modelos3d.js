// Modelos 3D descargados (modelos/props y modelos/cerca, rehechos con modelos/rehornear.py a partir de modelos/extra)
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

// estos tienen además una versión detallada (modelos/cerca), que se usa de cerca
const CON_DETALLE = ['desodorante', 'globo67', 'camioneta_azul', 'camioneta_verde', 'empanada', 'bus_verde', 'bus_rojo', 'bus_claro', 'palmera1', 'pala', 'farol', 'verity', 'ladrillo', 'cafetera',
  'perro', 'lata', 'zapato', 'caja', 'valla', 'arbol', 'fuente', 'farolillo', 'bote', 'cono', 'persona', 'velo', 'pelicano',
  'porpuesto', 'cava', 'carro', 'carrito'];
// y estos solo una. De las casas, la entera da la textura y la «_lejos» (liviana, sin textura) la forma
const CASAS = ['paseo_coral', 'paseo_amarilla', 'paseo_celeste', 'paseo_verde', 'colonial_turquesa', 'colonial_rosada', 'colonial_verde', 'colonial_lila'].map(c => `casa_${c}`);
const SOLO_LEJOS = ['basilica', 'monumento', 'token', 'portico_urbe', 'teatro_baralt', 'torre_puente', 'peaje_puente', 'rampa', 'trampolin', 'malta', 'arbol_lejos',
  'moto', 'cepillados', 'empanadas', 'aula', 'lancha', 'casita', 'isla_palafito', 'isla_faro', 'isla_casas', 'arco', 'aula_urbe', 'jardinera', 'boca_tunel', 'pergola', 'pizarra_0', 'pizarra_1', 'pizarra_2', 'pizarra_3',
  'tabla_candela', 'tabla_selva', 'tabla_atardecer', 'tabla_neon', 'tabla_oro', 'tabla_lago', 'tabla_feria', 'tabla_neonUrbe', 'tabla_pirata', 'tabla_empanadaTurbo', 'tabla_patacon',
  ...CASAS, ...CASAS.map(c => `${c}_lejos`)];
const NOMBRES = [...CON_DETALLE, ...SOLO_LEJOS];
// metros desde la cámara a partir de los que basta la versión liviana. A 24 se notaba el cambio porque la
// liviana iba facetada; ahora las dos van suaves, y desde 50 m la textura de 256 px se ve igual que la de 512
export const DETALLE = { normal: 50, ahorro: 26 };
let lejos = DETALLE.normal;
const originales = {}, detallados = {}, ajustados = {};
// cambia la distancia de las piezas que ya están en la escena y de las que se creen después
export function detalle(escena, ahorro) {
  lejos = ahorro ? DETALLE.ahorro : DETALLE.normal;
  escena.traverse(o => { if (o.isLOD) o.levels[1].distance = lejos; });
}

export async function cargarModelos(loader) {
  const cargar = async (ruta, suave) => {
    const { scene } = await loader.loadAsync(ruta);
    scene.updateMatrixWorld(true);
    let malla;
    scene.traverse(o => { if (o.isMesh) malla ??= o; });
    const geometria = malla.geometry.clone().applyMatrix4(malla.matrixWorld);
    return {
      // de cerca: superficies suaves, conservando las aristas marcadas
      geometria: suave ? toCreasedNormals(geometria, Math.PI / 5) : geometria,
      material: new THREE.MeshLambertMaterial({ map: malla.material.map, flatShading: !suave }),
    };
  };
  await Promise.all(NOMBRES.map(async nombre => {
    // la liviana va suave como la detallada (si la tiene), para que el cambio no se note
    originales[nombre] = await cargar(`modelos/props/${nombre}.glb`, !SOLO_LEJOS.includes(nombre));
    if (SOLO_LEJOS.includes(nombre)) return;
    // si falta la detallada, el juego sigue con la liviana
    detallados[nombre] = await cargar(`modelos/cerca/${nombre}.glb`, true).catch(e => { console.warn(e.message); return undefined; });
  }));
}
// Malla del modelo encajada en las medidas pedidas (si falta alguna, se escala en proporción),
// centrada en x y z, apoyada en y = 0 salvo que se pida centrada.
export function modelo(nombre, medidas = {}) {
  const liviana = ajustar(originales[nombre], `${nombre} lejos`, medidas);
  if (!detallados[nombre]) return liviana;
  const lod = new THREE.LOD(); // three elige el nivel solo, según la distancia a la cámara
  lod.addLevel(ajustar(detallados[nombre], `${nombre} cerca`, medidas), 0);
  lod.addLevel(liviana, lejos, 0.1);
  return lod;
}
function ajustar(origen, nombre, { ancho, alto, largo, giro = [0, 0, 0], centrado = false }) {
  const clave = [nombre, ancho, alto, largo, ...giro, centrado].join();
  if (!ajustados[clave]) {
    const g = origen.geometria.clone();
    g.rotateX(giro[0]).rotateY(giro[1]).rotateZ(giro[2]);
    g.computeBoundingBox();
    const t = g.boundingBox.getSize(new THREE.Vector3());
    const factores = [ancho && ancho / t.x, alto && alto / t.y, largo && largo / t.z];
    const comun = factores.find(Boolean) ?? 1;
    g.scale(...factores.map(f => f || comun));
    g.computeBoundingBox();
    const c = g.boundingBox.getCenter(new THREE.Vector3());
    g.translate(-c.x, centrado ? -c.y : -g.boundingBox.min.y, -c.z);
    ajustados[clave] = g;
  }
  return new THREE.Mesh(ajustados[clave], origen.material);
}
