// La empanada voladora: Homer va de pie sobre ella como en una tabla de surf. Solo números, sin gráficos.
// La pose se suma a la animación de reposo girando huesos; tiene que leerse en silueta, de espaldas y pequeña
// en un celular: por eso todo va exagerado. Ajustar aquí y comprobar con modelos/pose_empanada.py.

export const COSTADO = 0.5;     // giro de Homer sobre la empanada (rad): de lado, pero sin esconder los brazos
export const MONTAR = 0.5;      // segundos del salto para subirse
export const LADEO = 0.6;       // inclinación máxima de Homer y la empanada al cambiar de carril (rad)
export const GROSOR = 0.4;      // alto de la empanada: los pies van encima
export const PLANTA = 0.04;     // la articulación de los dedos queda a esto de la suela

// [hueso, eje, grados quieto, por flexión, por ladeo, por vaivén]. Ejes del modelo (de frente a +z):
// 0 = x (hacia su izquierda; positivo inclina hacia adelante), 1 = y (arriba), 2 = z (adelante; positivo lo ladea a su derecha).
// Un hueso con varias filas gira en ese orden. Flexión: rodillas (1 = más agachado). Ladeo: 1 = inclinado a su derecha.
export const POSE = [
  // piernas abiertas y muy dobladas, con las plantas planas sobre la empanada
  // (el reposo ya trae los muslos un poco adelante)
  ['LeftUpLeg', 0, -33, -25, 0, 0], ['LeftUpLeg', 2, 22, 0, 0, 0],
  ['RightUpLeg', 0, -33, -25, 0, 0], ['RightUpLeg', 2, -22, 0, 0, 0],
  ['LeftLeg', 0, 65, 45, 0, 0], ['RightLeg', 0, 65, 45, 0, 0],
  ['LeftFoot', 0, -32, -20, 0, 0], ['LeftFoot', 2, -22, 0, 0, 0],
  ['RightFoot', 0, -32, -20, 0, 0], ['RightFoot', 2, 22, 0, 0, 0],
  // torso hacia adelante y hacia la curva; la cabeza mira al frente y hacia donde va
  ['Spine02', 0, 15, 6, 0, 0], ['Spine02', 2, 0, 0, 10, 4],
  ['Spine01', 0, 14, 6, 0, 0],
  ['Spine', 0, 12, 4, 0, 0], ['Spine', 2, 0, 0, 8, 0],
  ['neck', 0, -12, 0, 0, 0],
  ['Head', 0, -22, -8, 0, 0], ['Head', 1, 0, 0, -25, 0],
  // brazos abiertos haciendo balanza: en la curva sube el de afuera y baja el de adentro
  ['LeftArm', 2, 95, 10, 35, 14], ['LeftArm', 1, -20, 0, 0, 0],
  ['RightArm', 2, -95, -10, 35, 14], ['RightArm', 1, 20, 0, 0, 0],
  // el reposo trae los codos doblados hacia adelante: se estiran hacia afuera
  ['LeftForeArm', 0, 45, 0, 0, 0], ['LeftForeArm', 2, 20, 0, 0, 10], ['RightForeArm', 0, 45, 0, 0, 0], ['RightForeArm', 2, -20, 0, 0, 10],
];
const GRADOS = Math.PI / 180;

// llena `angulos` (radianes, uno por fila de POSE) sin crear nada: se llama en cada cuadro.
// peso 0..1 mezcla con la animación de abajo (para montarse y bajarse sin saltos)
export function poseSurf(angulos, flex, ladeo, vaiven, peso) {
  for (let i = 0; i < POSE.length; i++) {
    const p = POSE[i]; // sin desestructurar: nada nuevo por cuadro
    angulos[i] = (p[2] + p[3] * flex + p[4] * ladeo + p[5] * vaiven) * GRADOS * peso;
  }
  return angulos;
}

// la empanada sube y baja como una ola (t en segundos); Homer dobla las rodillas abajo y abre los brazos en vaivén.
// calma: «reducir movimiento», queda quieta
export function ola(t, calma, salida) {
  const fase = t * Math.PI * 2 / 1.3;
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
