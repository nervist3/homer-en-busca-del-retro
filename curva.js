// Curva lateral del mundo, solo visual (las colisiones siguen en pista recta). Sin gráficos (se prueba con: node curva.test.js)
// La caída hacia el fondo ya la pone graficos.js en todos los escenarios
export const LADO = 0.0035;  // metros de lado por cada metro² más allá de los 7 primeros (con 0,001 no se notaba el giro)
export const GIRO = 4;       // segundos para pasar de un trazado al siguiente
export const FUNDIDO = 3;    // segundos para entrar o salir al cambiar de escenario
export const TRAMO = [8, 14]; // segundos que dura cada trazado (con el giro incluido)
const SIGUE = [1, 0, -1, 0]; // derecha, recta, izquierda, recta

// en todos los escenarios · ?curva=0: apagada (para comparar fluidez) · ?curva=puente: solo en el primero
export function modoCurva(busqueda) {
  const v = new URLSearchParams(busqueda).get('curva');
  return v === '0' ? 'no' : v === 'puente' ? 'puente' : 'todo';
}
export const hayCurva = (modo, nivel) => modo === 'todo' || (modo === 'puente' && nivel === 1);

// peso: 0 a 1 según el escenario · lado: lo que va al sombreador · empieza con 2 s de recta
export const nuevaCurva = () => ({ peso: 0, lado: 0, t: 0, dura: 2, i: -1, de: 0, a: 0 });
const suave = k => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
// calma («reducir movimiento»): sin curva lateral
export function avanzarCurva(c, dt, activa, calma, azar = Math.random) {
  c.peso = Math.min(1, Math.max(0, c.peso + (activa ? dt : -dt) / FUNDIDO));
  c.t += dt;
  if (c.t >= c.dura) {
    c.t -= c.dura;
    c.i = (c.i + 1) % SIGUE.length;
    c.de = c.a;
    c.a = SIGUE[c.i];
    c.dura = TRAMO[0] + azar() * (TRAMO[1] - TRAMO[0]);
  }
  c.lado = calma ? 0 : LADO * suave(c.peso) * (c.de + (c.a - c.de) * suave(c.t / GIRO));
  return c;
}
