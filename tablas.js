// Cálculo puro de inclinación, culebreo y trucos de salto de la tabla (sin gráficos).
// Se prueba con: node tablas.test.js

const PI = Math.PI;
const acotar = (x, min = 0, max = 1) => Math.max(min, Math.min(max, x));
const suave = u => u * u * (3 - 2 * u); // smoothstep en [0, 1]
const campana = u => Math.sin(PI * u);  // 0 al inicio y al final, 1 en el medio

// Trucos disponibles al saltar con la tabla
export const TRUCOS = ['backsideFlip', 'shuvit360'];

// Sortea un truco al despegar. Con «reducir movimiento» (calma: true) no hace trucos.
export function sortearTruco(azar = Math.random, { calma = false } = {}) {
  if (calma) return null;
  return TRUCOS[Math.floor(acotar(azar(), 0, 0.999999) * TRUCOS.length)];
}

// El serpenteo de un cambio de carril (versión 101): primero un latigazo hacia donde va y luego el contragolpe,
// cada vez más corto, hasta quedar derecha. avance: de 0 (empieza) a 1 (terminó)
export const CULEBREA = 0.55; // segundos que dura
export const culebra = avance => {
  const u = acotar(avance, 0, 1);
  return u >= 1 ? 0 : Math.sin(PI * 2 * u) * (1 - 0.45 * u);
};
// Giros de la tabla puesta a lo largo (orden YXZ): rx la ladea sobre su eje largo, ry gira la nariz, rz la levanta;
// x: cuánto se va de lado (m). Yendo recto serpentea sin parar: la nariz apunta hacia donde se va y se ladea en la curva
export const SERPENTEO = { ritmo: 2.9, nariz: 0.36, ladeo: 0.24, lado: 0.17 };
// sentido: -1 izquierda, 0 recto, 1 derecha; t: segundos (culebreo suave al ir recto). Con calma todo queda en 0
export function inclinacionTabla(avance = 1, sentido = 0, t = 0, { calma = false } = {}) {
  if (calma) return { rx: 0, ry: 0, rz: 0, x: 0 };
  const s = Math.sign(sentido), k = s ? culebra(avance) : 0;
  const fase = t * SERPENTEO.ritmo, recto = 1 - Math.min(1, Math.abs(k)); // en el cambio de carril manda su latigazo
  return {
    rx: s * k * 0.55 - Math.cos(fase) * SERPENTEO.ladeo * recto,
    ry: -s * k * 0.8 + Math.sin(fase) * SERPENTEO.nariz * recto,
    rz: Math.abs(s * k) * 0.14,
    x: Math.cos(fase) * SERPENTEO.lado * recto,
  };
}

// Giros de la tabla y ligera flexión de rodillas de Homer durante un truco de salto.
// avance: de 0 (despegue) a 1 (aterrizaje). Al empezar (0) y al terminar (1) la tabla queda derecha
// (ángulos en 0 o 2*PI) y rodillas vuelve a 0. Con calma: true o sin truco, todo queda en 0.
export function trucoTabla(truco, avance, { calma = false } = {}) {
  if (calma || !truco || !TRUCOS.includes(truco)) return { rx: 0, ry: 0, rz: 0, rodillas: 0 };
  const u = acotar(avance, 0, 1);
  const s = suave(u);
  const c = campana(u);
  if (truco === 'backsideFlip') {
    return {
      rx: s * PI * 2,   // voltereta completa de la tabla
      ry: -c * 0.18,    // leve toque backside en el aire
      rz: c * 0.22,     // ligera inclinación en el pico
      rodillas: c * 0.22, // Homer se mantiene estable, apenas flexiona rodillas
    };
  }
  // shuvit360: giro completo sobre el eje vertical
  return {
    rx: -c * 0.14,
    ry: s * PI * 2,
    rz: c * 0.12,
    rodillas: c * 0.18,
  };
}
