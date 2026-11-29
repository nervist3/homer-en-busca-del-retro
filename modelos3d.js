// Modelos 3D descargados (modelos/props, ya reducidos con modelos/reducir.mjs a partir de modelos/extra)
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const NOMBRES = ['desodorante', 'globo67', 'camioneta_azul', 'camioneta_verde', 'empanada', 'bus_verde', 'bus_rojo', 'bus_claro', 'palmera1', 'pala', 'farol', 'verity', 'ladrillo', 'cafetera',
  'perro', 'lata', 'zapato', 'caja', 'valla', 'arbol', 'fuente', 'farolillo', 'bote', 'cono', 'persona', 'velo', 'pelicano',
  'basilica', 'monumento'];
// de cerca se cambia a la versión detallada (modelos/cerca); los monumentos solo tienen una
const SOLO_LEJOS = ['basilica', 'monumento'];
// shortcut: a 120 (el alcance de la cámara) casi todo se dibuja detallado; bajarlo si en celulares va lento
const LEJOS = 120; // metros desde la cámara a partir de los que basta la versión liviana
const originales = {}, detallados = {}, ajustados = {};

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
    originales[nombre] = await cargar(`modelos/props/${nombre}.glb`, false);
    if (SOLO_LEJOS.includes(nombre)) return;
    // si falta la detallada, el juego sigue con la liviana
    detallados[nombre] = await cargar(`modelos/cerca/${nombre}.glb`, true).catch(e => { console.warn(e.message); return undefined; });
  }));
}
// Malla del modelo encajada en las medidas pedidas (si falta alguna, se escala en proporción),
// centrada en x y z, apoyada en y = 0 salvo que se pida centrada.
export function modelo(nombre, medidas = {}) {
  const lejos = ajustar(originales[nombre], `${nombre} lejos`, medidas);
  if (!detallados[nombre]) return lejos;
  const lod = new THREE.LOD(); // three elige el nivel solo, según la distancia a la cámara
  lod.addLevel(ajustar(detallados[nombre], `${nombre} cerca`, medidas), 0);
  lod.addLevel(lejos, LEJOS, 0.1);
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
