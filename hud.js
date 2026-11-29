// Efectos sobre la pantalla: chapas que vuelan al marcador, anuncios, rayos y confeti
const $ = id => document.getElementById(id);
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
let volando = 0;

function brinco(el) {
  el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)' }, { transform: 'scale(1)' }], 160);
}
// la chapa sale de (x, y) en la pantalla y cae en el contador
export function volarChapa(x, y) {
  const meta = $('chapas');
  if (quieto.matches || volando >= 14) return;
  volando++;
  const el = Object.assign(document.createElement('i'), { className: 'voladora' });
  document.body.append(el);
  const r = meta.getBoundingClientRect();
  el.animate([
    { transform: `translate(${x}px, ${y}px) scale(1.5)` },
    { transform: `translate(${(x + r.left) / 2 + 30}px, ${(y + r.top) / 2}px) scale(1.2) rotate(180deg)`, offset: 0.45 },
    { transform: `translate(${r.left + 12}px, ${r.top + 3}px) scale(0.8) rotate(360deg)` },
  ], { duration: 480, easing: 'cubic-bezier(.4, 0, .8, .6)' }).onfinish = () => { el.remove(); volando--; brinco(meta); };
}
// letrero grande en medio de la pantalla
export function anunciar(texto, clase = '') {
  const el = $('anuncio');
  el.textContent = texto;
  el.className = `capa ${clase}`;
  void el.offsetWidth; // reinicia la animación
  el.classList.add('activo');
}
// rayos que entran desde los bordes al agarrar un poder; el centro queda libre
export function rayos() {
  if (quieto.matches) return;
  $('rayos').animate([
    { opacity: 0, transform: 'scale(1.35)' },
    { opacity: 0.8, transform: 'scale(1.1)', offset: 0.3 },
    { opacity: 0, transform: 'scale(1)' },
  ], { duration: 420, easing: 'ease-out' });
}
export function confeti(cantidad = 60) {
  if (quieto.matches) return;
  const colores = ['#ffd21e', '#e0392f', '#2f9d62', '#1fa7e0', '#8d3fd1', '#ffffff'];
  for (let i = 0; i < cantidad; i++) {
    const el = Object.assign(document.createElement('i'), { className: 'papelito' });
    el.style.background = colores[i % colores.length];
    document.body.append(el);
    const x = Math.random() * innerWidth, deriva = (Math.random() - 0.5) * 160;
    el.animate([
      { transform: `translate(${x}px, -20px) rotate(0deg)` },
      { transform: `translate(${x + deriva}px, ${innerHeight + 20}px) rotate(${(Math.random() - 0.5) * 1400}deg)` },
    ], { duration: 1500 + Math.random() * 1300, delay: Math.random() * 350, easing: 'ease-in', fill: 'backwards' }).onfinish = () => el.remove();
  }
}
export const saltar = id => brinco($(id));
