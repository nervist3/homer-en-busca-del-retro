import assert from 'node:assert/strict';
import { ESCUDO, brilloEscudo, escudoVisible } from './estela.js';

const dt = 1 / 60;
for (const r of [0, 0.3, 0.6, 0.8]) assert.equal(brilloEscudo(r), 0, 'centro totalmente transparente');
assert.ok(brilloEscudo(0.95) > 0.3 && brilloEscudo(1) === ESCUDO.pico, 'el borde se ve');
assert.ok(ESCUDO.pico <= 0.8);

const cambios = calma => { let n = 0, antes = true; for (let t = 0.1; t < 3.1; t += dt) { const v = escudoVisible(2, t, calma); n += v !== antes; antes = v; } return n; };
assert.ok(cambios(false) >= 12 && cambios(true) <= 6, 'reducir movimiento: parpadeo lento');
assert.ok(escudoVisible(5, 0.3, false) && !escudoVisible(0, 0, false));
console.log('escudo: todo bien');
