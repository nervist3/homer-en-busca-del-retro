// Reglas del juego, sin gráficos (se prueban con: node logica.test.js)
export const METROS_POR_NIVEL = 2200; // sube esto para escenarios más largos
export const PUNTOS_POR_SEGUNDO = 1000;
// el recorrido, en orden; después del último viene la persecución final (sigue en URBE de noche)
export const NIVELES = ['Puente sobre el Lago', 'Paseo de La Chinita', 'Casco Central', 'URBE de noche'];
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
// rayos: noche del ciclo, la única con relámpago del Catatumbo. URBE de noche (y la persecución) es noche
// siempre: oscurece en los 120 m del túnel de entrada
export const NOCHE_FIJA = (NIVELES.length - 1) * METROS_POR_NIVEL;
export function climaEn(metros) {
  const x = metros % CICLO, rayos = meseta(x, 750, 1250, 120);
  return { lluvia: meseta(x, 280, 560), noche: Math.max(rayos, Math.min(1, Math.max(0, (metros - NOCHE_FIJA) / 120))), rayos };
}

// Tienda: cada mejora alarga un poder; el precio sube con cada nivel comprado
export const PRECIOS = [100, 250, 500, 900, 1500];
export const MEJORAS = {
  monster: { nombre: 'Monster', detalle: 'Corres más rápido', extra: 2 },
  empanada: { nombre: 'Empanada de caraota', detalle: 'Vuelas surfeando sobre ella', extra: 2 },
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

export const nivelDe = metros => Math.floor(metros / METROS_POR_NIVEL) + 1;

export const SUBIDA = 45; // metros (unos 2 s) en los que entra la velocidad de un nivel nuevo
// m/s: sin Monster nunca más de TOPE; con Monster nunca más de TOPE_TURBO (lo mismo que antes de la versión 28)
export const TOPE = 28, TOPE_TURBO = 36;
// arranca tranquilo, aprieta con la distancia y cada nivel (la persecución final cuenta como uno más):
// 19 al final del Puente, 21,5 en La Chinita, 24 en el Casco, 26,5 en URBE y 28 persiguiendo a Bana
export function velocidadDe(metros) {
  const n = Math.min(NIVELES.length + 1, nivelDe(metros));
  const niveles = n > 1 ? n - 2 + Math.min(1, (metros - (n - 1) * METROS_POR_NIVEL) / SUBIDA) : 0;
  return Math.min(TOPE, 14 + niveles * 2.5 + Math.min(5, metros / 300));
}
// con la Monster corre 1,5 veces más, sin pasar de TOPE_TURBO
export const velocidadReal = (metros, turbo) => Math.min(TOPE_TURBO, velocidadDe(metros) * turbo);

// movimiento de Homer (juego.js y la simulación de simular.js usan los mismos números)
export const ANCHO = 2.2;          // separación entre carriles
export const SEGUIR = 18;          // rapidez con que Homer se acerca a su carril (por segundo)
export const SALTO = 0.75;         // segundos de un salto a ras del piso
export const ALTURA_SALTO = 1.9;
export const GRAVEDAD = 8 * ALTURA_SALTO / SALTO ** 2;
export const IMPULSO = 4 * ALTURA_SALTO / SALTO;
export const BAJADA = -16;         // deslizar en el aire: baja de golpe a esta velocidad

// lo que faltó en una carrera perdida; marca es el récord que había al empezar
export function loQueFalto(puntos, marca, metros) {
  const nivel = nivelDe(metros), falta = Math.ceil(nivel * METROS_POR_NIVEL - metros).toLocaleString('es');
  return [
    ...(marca > 0 ? [puntos > marca ? '🏆 ¡Nuevo récord!' : `Te faltaron ${Math.max(1, marca - Math.floor(puntos)).toLocaleString('es')} puntos para tu récord`] : []),
    nivel < NIVELES.length ? `Siguiente escenario: ${NIVELES[nivel]}, a ${falta} m`
      : nivel === NIVELES.length ? `La persecución final de Bana, a ${falta} m` : '¡Ya estabas persiguiendo a Bana!',
  ];
}

// caja sorpresa del camino: chapas, una tabla 67 o un poder al azar
export function premioCaja(azar = Math.random) {
  const x = azar();
  if (x < 0.45) return { tipo: 'chapas', cantidad: 20 + Math.floor(azar() * 5) * 15 };
  if (x < 0.62) return { tipo: 'tabla' };
  const poderes = ['monster', 'empanada', 'iman', 'doble', 'zapatos', 'verity'];
  return { tipo: poderes[Math.floor(azar() * poderes.length)] };
}

// tipo: 'bajo' se salta, 'alto' se pasa deslizando, 'bloque' se esquiva cambiando de carril,
// 'carro' se salta pero es largo: se choca mientras se pase por encima de él (ver `cruza`)
export const ALTO_CARRO = 1.0;
export function choca(tipo, y, deslizando) {
  if (tipo === 'bajo' || tipo === 'perro') return y < 0.8;
  if (tipo === 'carro') return y < ALTO_CARRO;
  if (tipo === 'hueco') return y < 0.35;
  if (tipo === 'alto') return !deslizando && y < 2.6;
  return y < 2.8;
}

// ¿lo suelto (no sólido) está a la altura de Homer en este paso? z: su frente (negativo: aún no llega).
// Lo largo (el carro) se sigue cruzando hasta que pasa su cola
export const cruza = (antes, z, largo = 0) => antes <= 0.7 + largo && z >= -0.7;

// ---------- sensación de juego ----------
const LADEO = 3 * Math.PI / 180;
// giro de la cámara (radianes) mientras dura el cambio de carril; dir: hacia dónde va
export const ladeoCamara = (esquive, dir) => (esquive > 0 ? -Math.sign(dir) * LADEO : 0);
// cuánto se nota la velocidad, de 0 (al arrancar, 14) a 1 (a la máxima sin Monster, 24)
export const viento = velocidad => Math.min(1, Math.max(0, (velocidad - 14) / 10));
// campo de visión: de 60 a 78 según la velocidad, y un poco más en el aire sin pasar del tope
export const aperturaDe = (velocidad, enAire) => Math.min(78, 60 + 18 * viento(velocidad) + (enAire ? 4 : 0));
// subida y bajada de la cámara según lo que quede de sacudida (segundos)
export const sacudida = resto => Math.sin(resto * 80) * resto * 0.5;

export const DEFORMA = 0.18;  // segundos que dura el aplaste o el estirón
// [ancho, alto] del personaje: se estira al saltar y se aplasta al caer
export function deformacion(aplaste, estira) {
  const k = Math.sin(aplaste / DEFORMA * Math.PI) * 0.16, e = Math.sin(estira / DEFORMA * Math.PI) * 0.13;
  return [1 + k * 0.6 - e * 0.5, 1 - k + e];
}

// la sombra cae en lo que haya debajo: un techo más alto que los pies no cuenta
export const pisoBajo = (techo, y) => (techo > y + 0.6 ? 0 : techo);

export const RACHA = 0.5;     // segundos sin recoger chapas para que el tono vuelva a empezar
export const siguienteRacha = (racha, resto) => (resto > 0 ? racha + 1 : 0);

// la música baja al 32 % mientras alguien habla
export const volumenMusica = hablando => 0.7 * (hablando ? 0.32 : 1);
// [inicio, fin] del bucle; un MP3 puede abrirse con el relleno del codificador, que sonaría como un hueco
export function bordesBucle(abierta, exacta) {
  if (!(abierta - exacta > 0.005)) return [0, 0]; // [0, 0] repite el audio entero
  const inicio = Math.min(abierta - exacta, 1105 / 44100); // 1105 muestras: relleno inicial habitual de un MP3
  return [inicio, inicio + exacta];
}

// efectos grabados (audio/sfx) y su volumen: iguala los que suenan más fuertes que otros
export const SFX = {
  lane_switch: 0.45, jump: 0.6, land: 1, slide: 0.55, chapa_pickup: 0.9, powerup_pickup: 0.5,
  cafetera_warning: 0.8, cafetera_impact: 1.2, stumble: 1, crash: 1.2,
  trampolin: 0.6, trueno: 1, record: 0.8, lanzar: 0.4, ladrido: 0.6, mision: 0.9, victoria: 0.8,
  paso1: 0.22, paso2: 0.2, // discretos: no deben tapar chapas ni voces
};

// segundo del ciclo de correr de Homer (0,633 s) en que apoya cada pie
export const APOYOS = [0.1, 0.417];
// ¿pasó un apoyo entre dos instantes de la animación? Si el tiempo retrocede, el ciclo dio la vuelta
export const pisada = (antes, ahora) => APOYOS.some(t => (antes <= ahora ? antes < t && t <= ahora : t > antes || t <= ahora));
// velocidad de reproducción: cada chapa seguida suena más aguda y los movimientos no suenan idénticos
export const tonoChapa = racha => Math.min(1.6, 1 + 0.04 * racha);
export const variarTono = (azar = Math.random) => 0.94 + azar() * 0.12;

// cuánto sube la cámara según la altura `y` de Homer: lo sigue a medias y con suavidad, igual a cualquier
// velocidad de cuadros; los topes impiden que se salga por arriba o por abajo en saltos y caídas grandes
export function alturaCamara(actual, y, dt) {
  const suave = actual + (y * 0.45 - actual) * (1 - Math.exp(-7 * dt));
  return Math.min(y + 1.5, Math.max(y - 3.5, suave));
}

export const DESLIZ = 0.7;    // segundos que dura deslizarse o rodar
const DESLIZ_AIRE = DESLIZ * 0.82; // en el aire solo avanza hasta quedar agachado; el resto se cumple en el piso
export const restoDesliz = (resto, enSuelo, dt) => Math.max(enSuelo ? 0 : Math.min(resto, DESLIZ_AIRE), resto - dt);

export const GRACIA_CAIDA = 0.8; // segundos intocable al aterrizar de un súper salto o de un vuelo
export const graciaAlAterrizar = (gracia, deAlto) => (deAlto ? Math.max(gracia, GRACIA_CAIDA) : gracia);

// el salto normal toca el piso a unos 10 m/s: solo lo superan la bajada de golpe y las caídas desde alto
export const CAIDA_ALTA = -11.5;
export const caidaRapida = (vy, enSuelo) => !enSuelo && vy < CAIDA_ALTA;

// Espacio reintenta solo en las pantallas de choque, pasado el bloqueo y sin un botón enfocado (ya lo pulsa el navegador)
export const reintentaConEspacio = ({ tecla, repetida, modo, visible, bloqueado, enControl }) =>
  tecla === ' ' && !repetida && visible && (modo === 'fin' || modo === 'revivir') && !bloqueado && !enControl;

export const PLAZO_REVIVIR = 5; // segundos de la cuenta arcade tras chocar
// no corre mientras los botones están bloqueados o la pestaña está oculta
export const restoRevivir = (resto, dt, detenida) => (detenida ? resto : Math.max(0, resto - dt));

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

// medidor de fluidez: con medio segundo de cuadros (en ms) da la media por segundo y el cuadro más lento
export function resumenCuadros(ms) {
  const total = ms.reduce((a, b) => a + b, 0);
  return total < 500 ? null : { fps: Math.round(ms.length * 1000 / total), peor: Math.round(Math.max(...ms)) };
}

// modo ahorro: menos píxeles por punto de pantalla (el posprocesado sigue al tamaño del dibujo)
export const nitidez = (dpr, ahorro) => Math.min(dpr, ahorro ? 1.25 : 1.5);
// se sugiere solo tras LENTOS_SEGUIDOS segundos seguidos jugando por debajo de FPS_LENTO
export const FPS_LENTO = 45, LENTOS_SEGUIDOS = 8;
// v: { tiempo, cuadros, lentos }, se va poniendo al día con cada cuadro (dura en ms). true: conviene el ahorro
export function vigilarFluidez(v, dura) {
  if (dura > 250) { v.tiempo = v.cuadros = 0; return false; } // carga o pestaña oculta: no es el juego
  v.tiempo += dura;
  v.cuadros++;
  if (v.tiempo < 1000) return false;
  v.lentos = v.cuadros * 1000 / v.tiempo < FPS_LENTO ? v.lentos + 1 : 0;
  v.tiempo = v.cuadros = 0;
  return v.lentos >= LENTOS_SEGUIDOS;
}

// al agarrar un poder: partículas, destello de pantalla y micro pausa; calma: «reducir movimiento»
export const estallidoDe = (ahorro, calma) => ({ particulas: ahorro ? 18 : 42, destello: !ahorro && !calma, pausa: calma ? 0 : 0.028 });
// qué poder da color a la estela (null: solo viento blanco); manda el primero de la lista
const CON_ESTELA = ['verity', 'monster', 'empanada', 'tabla', 'zapatos', 'iman', 'doble'];
export const poderDeEstela = p => CON_ESTELA.find(id => p[id] > 0) ?? null;
