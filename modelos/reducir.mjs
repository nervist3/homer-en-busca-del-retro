import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify, textureCompress, prune, dedup, getBounds } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';
// node reducir.mjs <origen> <destino> [cerca]   ("cerca": la versión detallada para cuando está a pocos metros)
const [origen, destino, cerca] = process.argv.slice(2);
fs.mkdirSync(destino, { recursive: true });
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
// [fragmento del nombre original, nombre corto, triángulos, lado de textura]
const LISTA = [
  ['Deodorant', 'desodorante', 1500, 256], ['67_Speech', 'globo67', 1200, 512], ['Blue_Pickup', 'camioneta_azul', 2000, 512],
  ['Empanada', 'empanada', 1200, 256], ['Greenline', 'bus_verde', 5000, 512], ['Green_Pickup', 'camioneta_verde', 5000, 512],
  ['Low_Poly_Palm', 'palmera1', 3000, 256], ['Red_Bus', 'bus_rojo', 5000, 512], ['Mesh_19', 'pala', 3000, 256], ['Streetlamp', 'farol', 2000, 256],
  ['_palm_tree', 'palmera2', 3000, 256], ['Smiley', 'verity', 1500, 256], ['brick', 'ladrillo', 1000, 256], ['Moka', 'cafetera', 2000, 256], ['low_poly_', 'bus_claro', 5000, 512],
  ['Cartoon_Dog', 'perro', 2500, 256], ['monster_energy', 'lata', 1200, 256], ['stylized_sneaker', 'zapato', 1500, 256], ['Mystery_Cube', 'caja', 1500, 256],
  ['Barricade', 'valla', 1800, 256], ['fantasy_tree', 'arbol', 1000, 256], ['AI_model_2026', 'fuente', 4300, 256], ['Winter_Lantern', 'farolillo', 1200, 256],
  ['Harbor_Skiff', 'bote', 2500, 256], ['Traffic_Cone', 'cono', 400, 128], ['Brick_Ramp', 'rampa_ladrillo', 1500, 256], ['Male_Game', 'persona', 2500, 256],
  ['Golden_Veil', 'velo', 4000, 512], ['pelican', 'pelicano', 1200, 256],
];
const archivos = fs.readdirSync(origen).filter(f => /\.glb$/i.test(f));
const triangulos = d => d.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((n, p) => n + (p.getIndices() ?? p.getAttribute('POSITION')).getCount() / 3, 0);
for (const [clave, nombre, ligera, ladoLigero] of LISTA) {
  const meta = cerca ? Math.min(20000, ligera * 6) : ligera, lado = cerca ? 512 : ladoLigero;
  const archivo = archivos.find(f => f.includes(clave));
  if (!archivo) { console.log('falta', clave); continue; }
  const doc = await io.read(`${origen}/${archivo}`);
  for (const m of doc.getRoot().listMaterials()) m.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null).setEmissiveTexture(null).setEmissiveFactor([0, 0, 0]).setMetallicFactor(0).setRoughnessFactor(1);
  // las normales separadas impiden reducir: se quitan y el juego usa caras planas
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) { p.setAttribute('NORMAL', null); p.setAttribute('TANGENT', null); }
  const antes = triangulos(doc);
  await doc.transform(dedup(), weld());
  for (const error of [0.005, 0.02, 0.08, 0.3]) {
    const n = triangulos(doc);
    if (n <= meta * 1.25) break;
    await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: meta / n, error }), weld());
  }
  await doc.transform(prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [lado, lado], quality: 82 }));
  const salida = `${destino}/${nombre}.glb`;
  await io.write(salida, doc);
  const b = getBounds(doc.getRoot().listScenes()[0]);
  console.log(nombre, Math.round(antes), '->', Math.round(triangulos(doc)), 'tri |', (fs.statSync(salida).size / 1024).toFixed(0), 'KB |', b.max.map((v, i) => (v - b.min[i]).toFixed(2)).join(' x '));
}

