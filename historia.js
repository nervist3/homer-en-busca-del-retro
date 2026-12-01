// La historia en viñetas y tarjetas de capítulo (pruebas: node historia.test.js).
// n: número de la imagen. Si existe modelos/historia/<n>.webp se muestra; si no, se ve el 3D del juego
// (escena: cómo se acomoda, en juego.js; sin escena se deja como está)
import { METROS_POR_NIVEL } from './logica.js';

export const VINETAS = [
  { n: 1, escena: 'robo', titulo: 'Maracaibo', texto: 'Una noche cualquiera, Bana se llevó de la casa de Homer a sus pugs: Piks, el negro, y Ganda, la marroncita.' },
  { n: 2, escena: 'correr', titulo: '¡Mis perros!', texto: 'Homer salió detrás de él y casi lo alcanza en el Puente sobre el Lago.' },
  { n: 3, escena: 'huida', titulo: '¡Se los lleva!', texto: 'Según Bana, esos perros son lo más retro de la galaxia. Con ellos quiere ser el mayor retrolazo.' },
  { n: 4, escena: 'correr', titulo: 'A correr', texto: 'Persíguelo hasta URBE de noche. Nadie le toca los perros a Homer.' },
];
// al llegar a cada escenario en plena carrera (la clave es el número de nivel)
export const CAPITULOS = {
  2: { n: 5, titulo: 'Capítulo 2 · Paseo de La Chinita', texto: '¡Piks se escapó de Bana y ya corre contigo!' },
  3: { n: 6, titulo: 'Capítulo 3 · Casco Central', texto: 'Bana se mete por las calles viejas. Todavía tiene a Ganda.' },
  4: { n: 7, titulo: 'Capítulo 4 · URBE de noche', texto: '¡Rescataste a Ganda! Solo falta atrapar al retrolazo.' },
};
export const FINAL = [
  { n: 8, titulo: 'Bana se rindió', texto: 'Sin aliento y derrotado, aceptó que Piks y Ganda tienen casa: la de Homer.' },
  { n: 9, titulo: '¿Fin?', texto: 'Dicen que anda suelto un Token Pirata, más retro que todo. Y ya hay alguien mirándolo… ¡Sigue corriendo!' },
];
export const imagenDe = n => `modelos/historia/${n}.webp`;

// Álbum Maracaibo (versión 85): reutiliza los dibujos y se abre con el progreso ya guardado, sin datos nuevos.
// Una estampa se abre con su logro o, si tiene `metros`, con una carrera que haya pasado de ahí
export const ALBUM = [
  { n: 2, titulo: 'Puente sobre el Lago', metros: 0, pista: 'Termina una carrera', texto: 'Donde empezó la persecución. Debajo, el Lago de Maracaibo.' },
  { n: 4, titulo: 'Homer', metros: 0, pista: 'Termina una carrera', texto: 'No para hasta recuperar a sus pugs.' },
  { n: 3, titulo: 'Bana', metros: 0, pista: 'Termina una carrera', texto: 'Quiere ser el mayor retrolazo de la galaxia.' },
  { n: 1, titulo: 'La noche del robo', metros: 0, pista: 'Termina una carrera', texto: 'Bana salió corriendo con un pug en cada brazo.' },
  { n: 5, titulo: 'Paseo de La Chinita', metros: METROS_POR_NIVEL, logro: 'piks', pista: 'Llega al Paseo de La Chinita', texto: 'Aquí Piks, el negro, volvió con Homer.' },
  { n: 6, titulo: 'Casco Central', metros: METROS_POR_NIVEL * 2, logro: 'casco', pista: 'Llega al Casco Central', texto: 'Casas de colores, y Bana todavía con Ganda.' },
  { n: 7, titulo: 'URBE de noche', metros: METROS_POR_NIVEL * 3, logro: 'ganda', pista: 'Llega a URBE de noche', texto: 'Ganda, la marroncita, ya corre libre.' },
  { n: 8, titulo: 'Piks y Ganda', logro: 'bana', pista: 'Atrapa a Bana', texto: 'Por fin en casa, con su dueño.' },
  { n: 9, titulo: 'Token Pirata', logro: 'bana', pista: 'Atrapa a Bana', texto: 'Más retro que todo. Alguien más lo está mirando.' },
];
export const estampaAbierta = (e, { logros, estadisticas }) => logros.includes(e.logro) || estadisticas.mejorMetros > (e.metros ?? Infinity);
export const estampas = metas => ALBUM.filter(e => estampaAbierta(e, metas)).length;
