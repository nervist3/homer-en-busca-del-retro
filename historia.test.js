import assert from 'node:assert';
import { existsSync } from 'node:fs';
import { VINETAS, CAPITULOS, FINAL, imagenDe, ALBUM, estampas } from './historia.js';
import { leerMetas } from './metas.js';
import { NIVELES } from './logica.js';

const todas = [...VINETAS, ...Object.values(CAPITULOS), ...FINAL];
assert.deepEqual(todas.map(v => v.n), todas.map((_, i) => i + 1)); // números de imagen seguidos y sin repetir
for (const v of todas) assert.ok(existsSync(new URL(imagenDe(v.n), import.meta.url)), `falta la imagen ${v.n}`);
assert.match(VINETAS[1].texto, /Puente/); // la 2 es la persecución en el puente
for (const v of todas) assert.ok(v.titulo && v.texto && v.texto.length <= 120, `viñeta ${v.n}: texto corto`);
assert.deepEqual(Object.keys(CAPITULOS).map(Number), NIVELES.map((_, i) => i + 1).slice(1));
assert.equal(imagenDe(3), 'modelos/historia/3.webp');
// álbum: cada estampa usa un dibujo existente y se abre con el progreso guardado de antes
assert.equal(new Set(ALBUM.map(e => e.n)).size, todas.length);
assert.ok(ALBUM.every(e => existsSync(new URL(imagenDe(e.n), import.meta.url)) && e.pista && e.texto));
assert.equal(estampas(leerMetas(null)), 0, 'jugador nuevo');
assert.equal(estampas(leerMetas('{"estadisticas":{"mejorMetros":500}}')), 4);
assert.equal(estampas(leerMetas('{"estadisticas":{"mejorMetros":6807},"logros":["piks","casco","ganda"]}')), 7);
assert.equal(estampas(leerMetas('{"estadisticas":{"mejorMetros":9000},"logros":["bana"]}')), ALBUM.length);
console.log('historia: ok');
