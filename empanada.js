// La empanada voladora: Homer va de pie sobre ella como en una tabla de surf. Solo números, sin gráficos.
// La postura es la animación Empanada_Surf (Cascadeur), cuyo ciclo sigue a la ola.

export const COSTADO = 0.5;     // giro de Homer sobre la empanada (rad): de lado, pero sin esconder los brazos
export const MONTAR = 0.6;      // segundos del salto para subirse (lo que dura Empanada_Subir)
export const LADEO = 0.6;       // inclinación máxima de Homer y la empanada al cambiar de carril (rad)
export const GROSOR = 0.4;      // alto de la empanada: los pies van encima
export const PLANTA = 0.04;     // la articulación de los dedos queda a esto de la suela
export const OLA = 1.3;         // segundos de una subida y bajada
// [hueso, eje, grados con el ladeo al máximo], sumados a la animación; ejes del modelo: 1 = arriba, 2 = adelante.
// En la curva sube el brazo de afuera, baja el de adentro y la cabeza mira hacia donde va
export const GIRO = [['LeftArm', 2, 25], ['RightArm', 2, 25], ['Head', 1, -20]];

// la empanada sube y baja como una ola (t en segundos); Homer dobla las rodillas abajo y abre los brazos en vaivén.
// calma: «reducir movimiento», queda quieta
export function ola(t, calma, salida) {
  const fase = t * Math.PI * 2 / OLA;
  salida.sube = calma ? 0 : 0.16 * Math.sin(fase);
  salida.flex = calma ? 0 : -0.5 * Math.sin(fase);
  salida.vaiven = calma ? 0 : Math.sin(t * Math.PI * 2 / 1.7);
  return salida;
}

// salto para subirse: resto va de MONTAR a 0. Llena alto del salto, flexión extra y tamaño de la empanada
export function montar(resto, calma, salida) {
  const a = 1 - Math.max(0, resto) / MONTAR, arco = Math.sin(Math.PI * a);
  salida.alto = calma ? 0 : 1.1 * arco;
  salida.flex = 0.9 * arco;    // se encoge en el aire y cae agachado
  // la empanada aparece de golpe, se pasa un poco de tamaño y vuelve (rebote)
  const k = Math.min(1, a * 1.6);
  salida.tam = k >= 1 ? 1 : Math.max(0, 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2);
  return salida;
}

// inclinación al cambiar de carril: avance 0..1 de ese cambio, dir -1 izquierda / 1 derecha (dura lo mismo que el esquive)
export const ladeoEmpanada = (avance, dir, calma) => dir * Math.sin(Math.PI * Math.min(1, Math.max(0, avance))) * (calma ? 0.5 : 1);
