import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SFX } from './logica.js';

const creditos = fs.readFileSync('audio/sfx/creditos.md', 'utf8');
for (const nombre of Object.keys(SFX)) {
  for (const [ext, firma] of [['ogg', /^OggS/], ['mp3', /^(ID3|\xff[\xe0-\xff])/]]) {
    const datos = fs.readFileSync(`audio/sfx/${nombre}.${ext}`);
    assert.ok(datos.length > 2000, `archivo vacío: ${nombre}.${ext}`);
    assert.match(datos.subarray(0, 4).toString('latin1'), firma, `no es ${ext}: ${nombre}`);
  }
  assert.ok(creditos.includes(`| ${nombre} |`), `sin crédito: ${nombre}`);
}
// ninguna llamada del juego apunta a un sonido que ya no existe
const definidos = fs.readFileSync('sonido.js', 'utf8');
for (const archivo of ['juego.js', 'clima.js'])
  for (const [, n] of fs.readFileSync(archivo, 'utf8').matchAll(/sonidos\.(\w+)/g))
    assert.match(definidos, new RegExp(`^  ${n}: `, 'm'), `${archivo} llama a sonidos.${n}`);
// cada momento con musica tiene su archivo y su credito; los bucles cortos, ademas, MP3 de respaldo
const { musica, bucles } = JSON.parse(fs.readFileSync('audio/audio.json', 'utf8').trim());
const creditosMusica = fs.readFileSync('audio/musica/creditos.md', 'utf8');
assert.deepEqual(Object.keys(musica).sort(), ['menu', 'partida1', 'partida2', 'verity']);
for (const archivo of Object.values(musica)) {
  const rutas = bucles[archivo] ? [archivo, archivo.replace(/ogg$/, 'mp3')] : [archivo];
  for (const ruta of rutas) assert.ok(fs.statSync(`audio/${ruta}`).size > 50000, `archivo vacio: ${ruta}`);
  assert.ok(creditosMusica.includes(`| ${archivo.match(/(\w+)\.\w+$/)[1]} |`), `sin credito: ${archivo}`);
}
assert.doesNotMatch(fs.readFileSync('sonido.js', 'utf8') + fs.readFileSync('musica.js', 'utf8'), /createOscillator/, 'sin sonidos sintetizados');
console.log('sfx: todo bien');
