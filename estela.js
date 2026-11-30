// Borde del escudo Verity, sin gráficos (se prueba con: node estela.test.js)
// escudo: «borde» es 0 mirando la esfera de frente y 1 en su silueta. Por debajo de «desde» no pinta nada
// (hasta el 81 % del radio, donde está Homer). Pico bajo 1 para que el resplandor de post.js (resta 0,62
// a la imagen ya borrosa) no tenga de dónde rellenar el centro
export const ESCUDO = { desde: 0.42, hasta: 0.94, pico: 0.8, cubre: 0.45 };
// opacidad a la distancia r (0 centro, 1 silueta) del centro de la esfera en pantalla; la misma cuenta del sombreador
export function brilloEscudo(r) {
  const borde = 1 - Math.sqrt(Math.max(0, 1 - r * r));
  const t = Math.min(1, Math.max(0, (borde - ESCUDO.desde) / (ESCUDO.hasta - ESCUDO.desde)));
  return ESCUDO.pico * t * t * (3 - 2 * t);
}
// parpadea en los últimos 3 segundos para avisar que se acaba; calma («reducir movimiento»): una vez por segundo
export const escudoVisible = (quedan, reloj, calma) => quedan > 0 && (quedan > 3 || Math.sin(reloj * (calma ? 6 : 18)) > 0);
