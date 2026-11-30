// Movimiento de las partículas suaves, sin gráficos (se prueba con: node particulas.test.js).
// Cada una ocupa PASO números de un arreglo fijo; la tarjeta gráfica lee los 12 primeros tal cual:
// 0 x, y, z, tamaño · 4 r, g, b, opacidad · 8 eje de estirado (x, y, z), cuánto tapa (1: mate; menos: luz)
export const PASO = 23;
const VX = 12, ESTIRA = 15, VIDA = 16, TOTAL = 17, TAM = 18, CRECE = 19, ALFA = 20, GRAVEDAD = 21, FRENO = 22;

// valores de partida de una partícula nueva; ex, ey: eje fijo para las que no se mueven
export const NUEVA = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 1, g: 1, b: 1, cubre: 1, tam: 0.1, alfa: 1, vida: 0.5, crece: 0, gravedad: 0, freno: 0, estira: 0, ex: 0, ey: 0 };

export function nacer(d, i, p) {
  const o = i * PASO;
  d[o] = p.x; d[o + 1] = p.y; d[o + 2] = p.z; d[o + 3] = p.tam;
  d[o + 4] = p.r; d[o + 5] = p.g; d[o + 6] = p.b; d[o + 7] = p.alfa;
  d[o + 8] = p.estira ? p.vx * p.estira : p.ex; d[o + 9] = p.estira ? p.vy * p.estira : p.ey; d[o + 10] = p.vz * p.estira; d[o + 11] = p.cubre;
  d[o + VX] = p.vx; d[o + VX + 1] = p.vy; d[o + VX + 2] = p.vz;
  d[o + ESTIRA] = p.estira; d[o + VIDA] = d[o + TOTAL] = p.vida; d[o + TAM] = p.tam; d[o + CRECE] = p.crece;
  d[o + ALFA] = p.alfa; d[o + GRAVEDAD] = p.gravedad; d[o + FRENO] = p.freno;
}

// avanza todas y devuelve cuántas siguen vivas; las muertas quedan con tamaño 0 (no se ven)
export function mover(d, dt) {
  let vivas = 0;
  for (let o = 0; o < d.length; o += PASO) {
    if (d[o + VIDA] <= 0) continue;
    d[o + VIDA] -= dt;
    if (d[o + VIDA] <= 0) { d[o + 3] = d[o + 7] = 0; continue; }
    vivas++;
    const freno = Math.exp(-d[o + FRENO] * dt), estira = d[o + ESTIRA];
    d[o + VX] *= freno;
    d[o + VX + 1] = d[o + VX + 1] * freno - d[o + GRAVEDAD] * dt;
    d[o + VX + 2] *= freno;
    for (let k = 0; k < 3; k++) {
      d[o + k] += d[o + VX + k] * dt;
      if (estira) d[o + 8 + k] = d[o + VX + k] * estira; // la chispa mira hacia donde va y se acorta al frenar
    }
    const resto = d[o + VIDA] / d[o + TOTAL];
    d[o + 3] = d[o + TAM] * (1 + d[o + CRECE] * (1 - resto));
    d[o + 7] = d[o + ALFA] * resto;
  }
  return vivas;
}

// partícula i de n del estallido, relativa al centro de Homer: nace en su silueta y por detrás, para no taparlo.
// Dos de cada cinco son chispas alargadas; calma («reducir movimiento»): lentas y sin estirar
export function chispaDe(i, n, calma, p, azar = Math.random) {
  const a = (i + azar()) / n * Math.PI * 2, x = Math.cos(a), y = Math.sin(a);
  const fina = i % 5 < 2, empuje = calma ? 2 + azar() : 6 + azar() * 6;
  p.x = x * 0.6; p.y = y; p.z = -0.35 - azar() * 0.2;
  p.vx = x * empuje; p.vy = y * empuje + (calma ? 0 : 1.5); p.vz = -azar() * 1.5;
  p.vida = 0.35 + azar() * 0.25;
  p.tam = fina ? 0.065 : 0.14 + azar() * 0.1;
  p.estira = fina && !calma ? 0.07 : 0;
  p.gravedad = calma ? 2 : 10;
  p.freno = 4.5;
  p.crece = -0.75;
  return p;
}

export const DURA_ONDA = 0.35;
// onda expansiva: radio del brillo (m) y opacidad; arranca ya por fuera del cuerpo de Homer
export function ondaDe(edad, calma, salida) {
  const k = Math.min(1, edad / DURA_ONDA);
  salida.radio = 1.2 + (calma ? 0.7 : 2) * (1 - (1 - k) ** 2);
  salida.alfa = (calma ? 0.35 : 0.9) * (1 - k);
  return salida;
}
