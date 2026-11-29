// Reglas del juego, sin gráficos (se prueban con: node logica.test.js)
export const PUNTOS_POR_NIVEL = 670000;
export const PUNTOS_POR_SEGUNDO = 1000; // sube esto para niveles más cortos
export const NIVELES = ['URBE', 'Puente sobre el Lago', 'Paseo de La Chinita'];
export const DURACION = { monster: 8, empanada: 8, verity: 20, iman: 10, doble: 10, zapatos: 10 };
export const FICHAS_JEFE = 5; // caritas que hay que recoger para atrapar a Bana al final
export const DURA_TABLA = 20;
export const PRECIO_TABLA = 150;
export const PRECIO_VENTAJA = 300;
export const VENTAJA = 8;     // segundos volando a toda velocidad al empezar
export const ALTURA_TRAMPOLIN = 4.6;

// Noche y lluvia según los metros corridos; se repite cada CICLO. Valores de 0 a 1
export const CICLO = 1500;
const meseta = (x, entra, sale, borde = 80) => Math.max(0, Math.min(1, (x - entra) / borde, (sale - x) / borde));
export function climaEn(metros) {
  const x = metros % CICLO;
  return { lluvia: meseta(x, 280, 560), noche: meseta(x, 750, 1250, 120) };
}

// Tienda: cada mejora alarga un poder; el precio sube con cada nivel comprado
export const PRECIOS = [100, 250, 500, 900, 1500];
export const MEJORAS = {
  monster: { nombre: 'Monster', detalle: 'Corres más rápido', extra: 2 },
  empanada: { nombre: 'Empanada de caraota', detalle: 'Vuelas con pedos', extra: 2 },
  verity: { nombre: 'Verity', detalle: 'Inmortal', extra: 3 },
  iman: { nombre: 'Desodorante imán', detalle: 'Atrae las chapas', extra: 2 },
  doble: { nombre: 'Puntos x2', detalle: 'Puntos dobles', extra: 2 },
  zapatos: { nombre: 'Súper zapatos', detalle: 'Saltas hasta los techos', extra: 2 },
};
export const duracionDe = (id, niveles) => DURACION[id] + MEJORAS[id].extra * niveles[id];
export function leerMejoras(texto) {
  let guardado;
  try { guardado = JSON.parse(texto); } catch { /* dato dañado: se empieza de cero */ }
  return Object.fromEntries(Object.keys(MEJORAS).map(id => {
    const n = Math.floor(Number(guardado?.[id])) || 0;
    return [id, Math.min(PRECIOS.length, Math.max(0, n))];
  }));
}
// devuelve el nuevo saldo y niveles, o null si no se puede comprar
export function comprar(chapas, niveles, id) {
  const precio = PRECIOS[niveles[id]];
  if (precio === undefined || chapas < precio) return null;
  return { chapas: chapas - precio, niveles: { ...niveles, [id]: niveles[id] + 1 } };
}

// pasar raspando varias veces seguidas paga cada vez más, hasta x5
export const COMBO = 5;       // segundos para encadenar el siguiente
export const premioRaspando = (combo, multiplicador) => 500 * multiplicador * Math.min(5, Math.max(1, combo));

export const nivelDe = puntos => Math.floor(puntos / PUNTOS_POR_NIVEL) + 1;

// caja sorpresa del camino: chapas, una tabla 67 o un poder al azar
export function premioCaja(azar = Math.random) {
  const x = azar();
  if (x < 0.45) return { tipo: 'chapas', cantidad: 20 + Math.floor(azar() * 5) * 15 };
  if (x < 0.62) return { tipo: 'tabla' };
  const poderes = ['monster', 'empanada', 'iman', 'doble', 'zapatos', 'verity'];
  return { tipo: poderes[Math.floor(azar() * poderes.length)] };
}

// tipo: 'bajo' se salta, 'alto' se pasa deslizando, 'bloque' se esquiva cambiando de carril
export function choca(tipo, y, deslizando) {
  if (tipo === 'bajo' || tipo === 'perro') return y < 0.8;
  if (tipo === 'hueco') return y < 0.35;
  if (tipo === 'alto') return !deslizando && y < 2.6;
  return y < 2.8;
}

// Una fila de obstáculos: siempre queda al menos un carril sin 'bloque'
export function fila(nivel, azar = Math.random) {
  const carriles = [-1, 0, 1].sort(() => azar() - 0.5);
  const cuantos = azar() < 0.25 + nivel * 0.15 ? 2 + (azar() < 0.2 * nivel ? 1 : 0) : 1;
  let bloques = 0;
  return carriles.slice(0, cuantos).map(carril => {
    let tipo = ['bajo', 'alto', 'bloque'][Math.floor(azar() * 3)];
    if (tipo === 'bloque' && ++bloques > 2) tipo = 'bajo';
    return { carril, tipo };
  });
}
