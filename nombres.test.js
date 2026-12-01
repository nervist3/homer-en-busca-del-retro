// node nombres.test.js — un ajuste de «reducir movimiento» mal escrito congeló el juego al empezar la lluvia (v107)
import { readdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert';

for (const f of readdirSync('.').filter(f => f.endsWith('.js') && !f.includes('.test.'))) {
  const texto = readFileSync(f, 'utf8');
  for (const n of ['quieto', 'quietud']) {
    if (!new RegExp(`\\b${n}\\.matches`).test(texto)) continue;
    assert.match(texto, new RegExp(`(const|let)\\b[^;\\n]*\\b${n}\\s*=|import\\s*\\{[^}]*\\b${n}\\b`), `${f} usa ${n} sin declararlo`);
  }
}
console.log('nombres: bien');
