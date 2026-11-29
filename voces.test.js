import assert from 'node:assert/strict';
import fs from 'node:fs';
import { VOCES, TODAS } from './voces.js';

const audio = JSON.parse(fs.readFileSync('audio/audio.json', 'utf8'));
assert.equal(new Set(TODAS.map(v => v[0])).size, TODAS.length, 'frases repetidas');
for (const [texto, nombre] of TODAS) {
  assert.equal(audio.voces[texto], `voces/${nombre}.mp3`, `falta en audio.json: ${texto}`);
  assert.ok(fs.statSync(`audio/voces/${nombre}.mp3`).size > 5000, `archivo vacío: ${nombre}`);
}
assert.ok(VOCES.Bana.azar.length >= 4);
console.log('voces: todo bien');
