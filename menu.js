// Portada: los planos que se turnan en el menú y lo que hacen los perros en cada uno.
// Sin gráficos (se prueba con: node menu.test.js)
export const DURA_PLANO = 7; // segundos

// Homer mira hacia la cámara con giro = π. camara y mira: de dónde a dónde se desliza cada una durante el plano.
// avanza: m/s a los que pasa la ciudad (Homer va de espaldas a ella, con giro 0). perros: qué hacen (posePerro)
export const PLANOS = [
  // juegan alrededor de Homer
  { nivel: 1, pose: 'reposo', giro: Math.PI, perros: 'juegan',
    camara: [[-0.6, 2, 5.4], [0.8, 1.6, 4.4]], mira: [[0, 0.75, 0.2], [0, 0.75, 0.2]] },
  // surfeando la ciudad: la cámara rodea de un costado hacia atrás
  { nivel: 3, pose: 'tablaSurf', giro: 0, tabla: true, avanza: 11,
    camara: [[4.7, 1.5, -1.8], [2.2, 2.1, 4.3]], mira: [[0, 0.95, 0], [0, 0.9, -0.6]] },
  // celebran
  { nivel: 2, pose: 'celebrar', giro: Math.PI, perros: 'saltan',
    camara: [[-1.5, 1.1, 4.9], [0.4, 1.6, 4.6]], mira: [[0, 0.95, 0.3], [0, 0.95, 0.3]] },
  // la carrera, a ras de calle
  { nivel: 1, pose: 'correr', giro: 0, perros: 'corren', avanza: 13,
    camara: [[-1.1, 0.85, 4.3], [0.9, 1.8, 4.7]], mira: [[0, 0.8, -0.5], [0, 0.85, -0.8]] },
  // de espaldas, frente a Bana que se burla con los dos pugs
  { nivel: 4, noche: 1, pose: 'reposo', giro: 0, x: -0.8, bana: [0.8, -3], perros: 'presos',
    camara: [[-1.9, 2.3, 3.9], [-0.7, 2, 4.4]], mira: [[0.1, 0.8, -1.2], [0.2, 0.8, -1.2]] },
];

const entre = (a, b, u) => a + (b - a) * u;
const suave = v => v * v * (3 - 2 * v);
// el plano que toca a los t segundos; calma («reducir movimiento»): siempre el primero y la cámara quieta
export function encuadreMenu(t, calma = false) {
  const i = calma ? 0 : Math.floor(t / DURA_PLANO) % PLANOS.length, plano = PLANOS[i];
  const reloj = calma ? 0 : t % DURA_PLANO, u = suave(reloj / DURA_PLANO);
  const [camara, mira] = [plano.camara, plano.mira].map(([a, b]) => a.map((n, k) => entre(n, b[k], u)));
  return { i, plano, camara, mira, reloj };
}

// hacia dónde hay que girar a un perro para que camine hacia (dx, dz): 0 mira al fondo, π a la cámara
export const rumbo = (dx, dz) => Math.atan2(-dx, -dz);
const salto = (v, alto) => (v > 0 && v < 1 ? Math.sin(Math.PI * v) * alto : 0);
const CICLO = 4.6; // segundos del juego de los perros: menea, brinca al otro lado, se agacha a jugar y da una voltereta
// dónde está el perro i (0: Piks, a la izquierda; 1: Ganda) a los t segundos de su plano:
// { x, y, z, giro, cabeceo, anim }. cabeceo > 0: levanta el hocico
export function posePerro(modo, t, i, calma = false) {
  const lado = i ? 1 : -1, p = { x: lado * 0.8, y: 0, z: 0.55, giro: Math.PI + lado * 0.35, cabeceo: 0, anim: 'cola' };
  if (modo === 'presos') {
    Object.assign(p, { x: i ? 1.85 : -0.15, z: i ? -2.5 : -2.6, giro: Math.PI - lado * 0.2, anim: 'reposo' });
    if (!calma) p.y = salto(((t + i * 0.9) % 2.4) / 0.45, 0.22); // saltitos para que los rescaten
    return p;
  }
  if (calma) return { ...p, anim: 'reposo' };
  if (modo === 'corren') {
    const f = t * 1.7 + i * 2.4;
    const v = ((t + i * 1.4) % 2.8) / 0.6;
    return { x: lado * (0.75 + Math.sin(f) * 0.12), y: salto(v, 0.55), z: -0.7 + Math.sin(f * 0.8) * 0.8,
      giro: Math.cos(f) * lado * -0.18, cabeceo: v < 1 ? Math.cos(Math.PI * v) * 0.45 : 0, anim: 'correr' };
  }
  if (modo === 'saltan') {
    const v = ((t + i * 0.55) % 1.1) / 0.75, vuelta = Math.floor((t + i * 0.55) / 1.1) % 3 === 2; // cada tres, con giro
    return { ...p, y: salto(v, vuelta ? 0.85 : 0.5), giro: p.giro + (vuelta && v < 1 ? suave(v) * Math.PI * 2 * lado : 0),
      cabeceo: v < 1 ? Math.cos(Math.PI * v) * 0.5 : 0, anim: 'cola' };
  }
  // juegan: en cada ciclo cambian de lado, uno por delante y el otro por detrás
  const s = (t + i * 0.25) % CICLO, cambiados = Math.floor((t + i * 0.25) / CICLO) % 2;
  const aqui = lado * (cambiados ? -1 : 1) * 0.8, alla = -aqui;
  p.x = aqui;
  p.giro = Math.PI + Math.sign(aqui) * 0.35;
  if (s < 1.1) p.y = salto((s % 0.55) / 0.4, 0.14);
  else if (s < 2.5) { // cruza corriendo
    const v = (s - 1.1) / 1.4, u = suave(v), arco = (i ? 0.15 : 1.2) * Math.sin(Math.PI * u);
    p.x = entre(aqui, alla, u);
    p.z = 0.55 + arco;
    p.giro = rumbo(alla - aqui, (i ? 0.15 : 1.2) * Math.PI * Math.cos(Math.PI * u));
    p.y = salto((v - 0.35) / 0.3, 0.3);
    p.anim = 'correr';
  } else {
    p.x = alla;
    p.giro = Math.PI + Math.sign(alla) * 0.35;
    if (s < 3.7) { p.anim = 'juega'; p.giro = rumbo(-alla, -0.1); } // se agacha invitando a Homer
    else { // brinca y da la vuelta entera
      const v = (s - 3.7) / 0.7;
      p.y = salto(v, 0.65);
      p.cabeceo = v < 1 ? Math.cos(Math.PI * v) * 0.45 : 0;
      p.giro += v < 1 ? suave(v) * Math.PI * 2 : 0;
    }
  }
  return p;
}
