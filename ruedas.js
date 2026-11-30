// Buses vivos: dónde van las ruedas de cada modelo y cómo es el cambio de carril. Sin gráficos.

// Medidas tomadas de la geometría de modelos/cerca (en unidades del modelo; el frente mira a -x).
// caja: [centro x, largo, y mínima, alto, ancho]. Cada eje: [x, y, radio, cara de afuera de la llanta]
export const MEDIDAS = {
  bus_verde: { caja: [-0.0014, 1.8983, -0.4646, 0.9272, 0.9759], ejes: [[-0.653, -0.332, 0.133, 0.406], [0.565, -0.323, 0.142, 0.406]] },
  bus_rojo: { caja: [-0.001, 1.8997, -0.4671, 0.9338, 0.9804], ejes: [[-0.652, -0.334, 0.133, 0.404], [0.561, -0.322, 0.145, 0.404]] },
  bus_claro: { caja: [-0.0008, 1.8989, -0.4043, 0.8072, 0.9442], ejes: [[-0.621, -0.292, 0.112, 0.38], [0.461, -0.293, 0.111, 0.394]] },
};
// las mismas ruedas cuando el modelo se estira a esas medidas y se gira para mirar a +z (como en modelos3d.js)
export function ejesDe(nombre, { ancho, alto, largo }) {
  const { caja: [cx, L, abajo, H, W], ejes } = MEDIDAS[nombre];
  return ejes.map(([x, y, radio, cara]) => ({
    x: cara * ancho / W, y: (y - abajo) * alto / H, z: (cx - x) * largo / L,
    ry: radio * alto / H, rz: radio * largo / L, // el bus estirado tiene las ruedas ovaladas
  }));
}
// ángulo de una rueda que ha avanzado `distancia` metros
export const giroDe = (distancia, { ry, rz }) => distancia * 2 / (ry + rz) % (Math.PI * 2);

// cambio de carril en vivo, en z (Homer está en 0): primero avisa con la luz y luego se mueve
export const LUZ = -45;
export const CRUCE_BUS = [-36, -18];
export const LADEO_BUS = 3.5 * Math.PI / 180;
// avance de lado (0..1), si la luz está encendida y cuánto se inclina la carrocería
export function maniobra(z, calma) {
  const t = Math.min(1, Math.max(0, (z - CRUCE_BUS[0]) / (CRUCE_BUS[1] - CRUCE_BUS[0])));
  return { avance: t * t * (3 - 2 * t), luz: z >= LUZ && t < 1, ladeo: calma ? 0 : LADEO_BUS * Math.sin(Math.PI * t) };
}
// 2,5 destellos por segundo (menos de 3); con «reducir movimiento» queda fija
export const destella = (segundos, calma) => calma || segundos % 0.4 < 0.24;
