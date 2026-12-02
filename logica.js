// Reglas del juego, sin gráficos (se prueban con: node logica.test.js)
export const METROS_POR_NIVEL = 2200; // sube esto para escenarios más largos
export const PUNTOS_POR_SEGUNDO = 1000;
// el recorrido, en orden; después del último viene la persecución final (sigue en URBE de noche)
export const NIVELES = ['Puente sobre el Lago', 'Paseo de La Chinita', 'Casco Central', 'URBE de noche'];
// con la Monster el mundo pasa más lento (Homer y Bana siguen a su ritmo); nunca por debajo de la velocidad de arranque,
// que es hasta donde simular.test.js demuestra que siempre se puede pasar
export const MUNDO_LENTO = 0.75, MINIMA_LENTA = 14;
export const velocidadMundo = (velocidad, lento) => (lento > 0 ? Math.max(Math.min(velocidad, MINIMA_LENTA), velocidad * (1 - (1 - MUNDO_LENTO) * Math.min(1, lento))) : velocidad);
export const DURACION = { monster: 8, empanada: 8, verity: 20, iman: 10, doble: 10, zapatos: 10 };
export const FICHAS_JEFE = 5; // caritas que hay que recoger para atrapar a Bana al final
export const DURA_TABLA = 20;
export const PRECIO_TABLA = 600;
export const PRECIO_VENTAJA = 1000;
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
  const pico = (centro, ancho) => Math.max(0, 1 - Math.abs(x - centro) / ancho);
  // ocaso: la luz se pone naranja un rato antes de oscurecer y otro rato al amanecer
  return { lluvia: meseta(x, 280, 560), noche: Math.max(rayos, Math.min(1, Math.max(0, (metros - NOCHE_FIJA) / 120))), rayos, ocaso: Math.max(pico(760, 140), pico(1240, 140)) };
}

// fuegos artificiales de la feria: en el Paseo y en URBE de noche, y siempre al atrapar a Bana
export const hayFuegos = (nivel, { ahorro, calma }) => !ahorro && !calma && (nivel === 2 || nivel === NIVELES.length);

// Tienda: cada mejora alarga un poder; el precio sube con cada nivel comprado
export const PRECIOS = [400, 1000, 2200, 4500, 9000];
export const MEJORAS = {
  monster: { nombre: 'Monster', detalle: 'El mundo va en cámara lenta', extra: 2 },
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

// salir de un techo sin saltar deja todavía COYOTE segundos para hacerlo (el simulador no lo usa: solo ayuda)
export const COYOTE = 0.1;
// chapas de lluvia: caen a medida que se acercan y ya están en su sitio a 18 m
export const caidaChapa = (z, calma) => (calma ? 0 : Math.min(9, Math.max(0, -z - 18) * 0.3));
export const puedeSaltar = (enSuelo, borde) => enSuelo || borde > 0;

// cada CADA_RACHA chapas seguidas (sin pasar RACHA_LARGA segundos entre una y otra) hay premio, hasta x5
export const CADA_RACHA = 15, RACHA_LARGA = 1.5;
export const premioRacha = (seguidas, multiplicador) =>
  (seguidas % CADA_RACHA ? 0 : 1000 * multiplicador * Math.min(5, seguidas / CADA_RACHA));

// pasar raspando varias veces seguidas paga cada vez más, hasta x5
export const COMBO = 5;       // segundos para encadenar el siguiente
export const premioRaspando = (combo, multiplicador) => 500 * multiplicador * Math.min(5, Math.max(1, combo));

// «¡Por un pelo!» saltando o deslizándose: el gesto vale si se hizo PELO segundos o menos antes de que lo esquivado
// llegue a Homer. Repetirlo antes de PELO_REPOSO no vale: así no paga ir deslizando el dedo sin parar
export const PELO = 0.22, PELO_REPOSO = 0.9;
export const gestoNuevo = g => ({ fresco: g.reposo > 0 ? 0 : PELO, reposo: PELO_REPOSO });
export const pasarGesto = (g, dt) => { g.fresco = Math.max(0, g.fresco - dt); g.reposo = Math.max(0, g.reposo - dt); };
// tipo de lo que acaba de llegar a Homer (en su carril): si su gesto está fresco y de verdad lo libró
export function porUnPelo(tipo, y, deslizando, salto, desliz, techo) {
  const g = tipo === 'alto' ? desliz : ['bajo', 'perro', 'hueco', 'carro'].includes(tipo) ? salto : undefined;
  return !!g && g.fresco > 0 && (tipo !== 'alto' || deslizando) && !choca(tipo, y, deslizando, techo);
}

export const nivelDe = metros => Math.floor(metros / METROS_POR_NIVEL) + 1;

// La calle de casas 3D del Paseo y del Casco: 20 huecos de 6 m por lado y por vuelta (z = 8 - 6 i). Cada hueco
// lleva una casa baja (0 a 3: coral, amarilla, celeste, verde) o dos coloniales (4 a 7: turquesa, rosada, verde,
// lila). null: libre. Paseo: el monumento que cruza la pista (8), la plaza del otro (izquierda, 11 a 14) y la
// basílica (derecha, 13 a 17). Casco: la plaza del teatro (izquierda, 11 a 14)
const LIBRES = {
  paseo: { [-1]: [8, 11, 12, 13, 14], 1: [8, 13, 14, 15, 16, 17] },
  casco: { [-1]: [11, 12, 13, 14], 1: [] },
};
export function calleDe(sitio, lado) {
  const cada = 5, giro = lado > 0 ? 2 : 0; // cada cuántos huecos va una pareja colonial
  let baja = giro, alta = giro;
  const huecos = Array.from({ length: 20 }, (_, i) => {
    if (LIBRES[sitio][lado].includes(i)) return null;
    const casas = (i + giro) % cada === 1 ? [4 + alta++ % 4, 4 + alta++ % 4] : [baja++ % 4];
    return { casas, alto: [1, 0.92, 1.08][(i + giro) % 3] };
  });
  // al dar la vuelta la última queda junto a la primera: que tampoco se repitan
  const primera = huecos.find(Boolean).casas, ultima = huecos.findLast(Boolean).casas;
  if (ultima.at(-1) === primera[0]) ultima[ultima.length - 1] = (primera[0] + 2) % 4;
  return huecos;
}

export const SUBIDA = 45; // metros (unos 2 s) en los que entra la velocidad de un nivel nuevo
// m/s: sin Monster nunca más de TOPE; con Monster nunca más de TOPE_TURBO
export const TOPE = 32, TOPE_TURBO = 38;
// [velocidad al empezar, al terminar] de cada escenario: dentro de cada uno acelera poco a poco y al pasar al
// siguiente da un tirón. La última es la persecución final de Bana, siempre al tope
export const TRAMOS_VELOCIDAD = [[16, 21], [22.5, 25.5], [27, 29], [30, 31.2], [TOPE, TOPE]];
export function velocidadDe(metros) {
  const n = Math.min(TRAMOS_VELOCIDAD.length - 1, nivelDe(metros) - 1), dentro = metros - n * METROS_POR_NIVEL;
  const [de, a] = TRAMOS_VELOCIDAD[n], v = de + (a - de) * Math.min(1, dentro / METROS_POR_NIVEL);
  if (!n) return v;
  const antes = TRAMOS_VELOCIDAD[n - 1][1];
  return antes + (v - antes) * Math.min(1, dentro / SUBIDA);
}
// con la Monster corre 1,5 veces más, sin pasar de TOPE_TURBO
export const velocidadReal = (metros, turbo) => Math.min(TOPE_TURBO, velocidadDe(metros) * turbo);

// movimiento de Homer (juego.js y la simulación de simular.js usan los mismos números)
export const ANCHO = 2.2;          // separación entre carriles
export const SEGUIR = 18;          // rapidez con que Homer se acerca a su carril (por segundo)
export const SALTO = 0.72;         // segundos de un salto a ras del piso
export const ALTURA_SALTO = 1.9;
export const PESO_CAIDA = 1.4;     // la gravedad al bajar es esto por la de subir: la caída pesa más
const SUBIR = SALTO / (1 + 1 / Math.sqrt(PESO_CAIDA)); // segundos hasta lo más alto
export const GRAVEDAD = 2 * ALTURA_SALTO / SUBIR ** 2;
export const GRAVEDAD_BAJA = GRAVEDAD * PESO_CAIDA;
export const IMPULSO = 2 * ALTURA_SALTO / SUBIR;
export const BAJADA = -16;         // deslizar en el aire: baja de golpe a esta velocidad
// cuánto dura un salto que sube `altura` y vuelve al mismo piso
export const duracionSalto = altura => Math.sqrt(2 * altura / GRAVEDAD) + Math.sqrt(2 * altura / GRAVEDAD_BAJA);
// [altura, velocidad] tras `dt` segundos en el aire. Es la cuenta exacta, partiendo el paso en lo más alto:
// el salto sale igual a 20, 30 o 60 cuadros por segundo
export function volar(y, vy, dt) {
  const sube = Math.min(dt, Math.max(0, vy) / GRAVEDAD), baja = dt - sube;
  y += (vy - GRAVEDAD * sube / 2) * sube;
  vy -= GRAVEDAD * sube;
  return [y + (vy - GRAVEDAD_BAJA * baja / 2) * baja, vy - GRAVEDAD_BAJA * baja];
}
// las piernas siguen la velocidad (ritmo de la animación de correr), en proporción desde el arranque
export const zancadaDe = velocidad => Math.min(1.9, 0.55 + velocidad / 27);
// ladeo del cuerpo (radianes) hacia el carril de destino; `avance` 0..1 del cambio. La animación de esquive
// ya inclina el torso: encima de ella se suma menos
export const ladeoCuerpo = (avance, dir, conAnimacion) => -Math.sign(dir) * Math.sin(Math.PI * avance) * (conAnimacion ? 0.18 : 0.35);
// cuánto sigue la cámara a Homer de lado: la mitad; sobre la empanada (peso 0..1) casi entero, para que
// en un carril lateral no se salga de un celular vertical
export const seguirCamara = peso => 0.5 + 0.35 * peso;
// Piks y Ganda corriendo: cada uno se adelanta, se queda y se abre un poco a su aire (metros; z: cuánto va detrás)
export function trotePerro(t, i, calma) {
  if (calma) return { x: 0, z: 1 };
  const fase = t + i * 2.4;
  return { x: Math.sin(fase * 2.1) * 0.12, z: 1 + Math.sin(fase * 1.3) * 0.32 };
}
// altura de sus saltitos (en el modelo, que va al doble): corriendo, uno cada tanto; celebrando, sin parar
export function brincoPerro(t, i, celebra, calma) {
  if (calma) return 0;
  if (celebra) return Math.abs(Math.sin(t * 5.5 + i * 1.6)) * 0.2;
  const p = (t + i * 1.7) % 3.4;
  return p < 0.42 ? Math.sin(Math.PI * p / 0.42) * 0.16 : 0;
}
// al chocar de frente, el obstáculo se dibuja con su cara delante de Homer, no atravesándolo.
// SALIENTE: cuánto sobresale cada modelo hacia Homer desde su origen (piezas.js). El hueco está en el piso
export const HOLGURA_CHOQUE = 0.8; // lo que Homer adelanta la pierna y el brazo al correr
export const SALIENTE = { bloque: 0.85, alto: 0.25, bajo: 0.3, perro: 0.3, carro: 0.05, largo: 0.05, movil: 0.05, rampa: 0 };
export const zDeChoque = (tipo, z) => (tipo in SALIENTE ? Math.min(z, -HOLGURA_CHOQUE - SALIENTE[tipo]) : z);
// al chocar de frente sale despedido hacia atrás: sube, cae a los VUELO.aire segundos, rebota y queda tendido
export const VUELO = { aire: 0.7, alto: 1.2, atras: 1.4, rebote: 0.2, salto: 0.18 };
// tras `s` segundos desde el golpe a la altura y0, cayendo sobre `piso`: llena base (sin el arco, la sigue la cámara), y, z
export function vueloChoque(s, y0, piso, salida = {}) {
  const p = Math.min(1, Math.max(0, s / VUELO.aire)), q = Math.min(1, Math.max(0, (s - VUELO.aire) / VUELO.rebote));
  salida.base = y0 + (piso - y0) * p;
  salida.y = salida.base + 4 * (p < 1 ? VUELO.alto * p * (1 - p) : VUELO.salto * q * (1 - q));
  salida.z = VUELO.atras * (1 - (1 - p) ** 2); // se aleja rápido del obstáculo
  return salida;
}

// lo que se hizo en la carrera, para la pantalla final; lo que quedó en cero no se nombra

// la carrera más larga marcada en la pista: cuántos metros faltan para pasarla (0: ya pasada; null: aún no hay marca que valga)
export const MARCA_MINIMA = 150, AVISO_MARCA = 300;
export const faltaMarca = (mejor, recorrido) => (mejor >= MARCA_MINIMA ? Math.max(0, Math.ceil(mejor - recorrido)) : null);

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
// Sobre un vehículo ('carro', 'bloque': `techo` es su alto, marcha.js) no se choca: se corre por encima (ver `seApoya`)
export const PERDON = 0.35; // con los pies a menos de esto bajo el techo, se sube en vez de chocar
// ¿con los pies a la altura `y` queda encima? A los más altos que un salto no se sube desde la calle (versión 38)
export const seApoya = (techo, y) => y >= Math.max(techo - PERDON, techo > ALTURA_SALTO ? ALTURA_SALTO + 0.05 : 0);
export function choca(tipo, y, deslizando, techo) {
  if (tipo === 'bajo' || tipo === 'perro') return y < 0.8;
  if (techo) return !seApoya(techo, y);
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
// cuánto se nota la velocidad, de 0 (a 13 o menos; al arrancar, a 16, casi 0,2) a 1 (desde TOPE): así sigue
// creciendo durante todo el recorrido
export const viento = velocidad => Math.min(1, Math.max(0, (velocidad - 13) / (TOPE - 13)));
// campo de visión: de 61 a 80 según la velocidad, y un poco más en el aire sin pasar del tope
export const aperturaDe = (velocidad, enAire) => Math.min(80, 61 + 19 * viento(velocidad) + (enAire ? 4 : 0));
// subida y bajada de la cámara según lo que quede de sacudida (segundos)
export const sacudida = resto => Math.sin(resto * 80) * resto * 0.5;

export const DEFORMA = 0.18;  // segundos que dura el aplaste o el estirón
// [ancho, alto] del personaje: se estira al saltar y se aplasta al caer (menos con «reducir movimiento»)
export function deformacion(aplaste, estira, calma = false) {
  const k = Math.sin(aplaste / DEFORMA * Math.PI) * (calma ? 0.16 : 0.22), e = Math.sin(estira / DEFORMA * Math.PI) * 0.13;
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
  if (Array.isArray(exacta)) return [exacta[0], Math.min(exacta[1], abierta)]; // [inicio, fin] sin los silencios de las puntas
  if (!(abierta - exacta > 0.005)) return [0, 0]; // [0, 0] repite el audio entero
  const inicio = Math.min(abierta - exacta, 1105 / 44100); // 1105 muestras: relleno inicial habitual de un MP3
  return [inicio, inicio + exacta];
}

// segundo por el que va un bucle [ini, fin] que empezó en «desde» y lleva «pasado» segundos sonando a «ritmo»
export const posicionBucle = (desde, pasado, ritmo, ini, fin) => ini + (desde - ini + pasado * ritmo) % (fin - ini);

// efectos grabados (audio/sfx) y su volumen: iguala los que suenan más fuertes que otros
export const SFX = {
  lane_switch: 0.45, jump: 0.6, land: 1, slide: 0.55, chapa_pickup: 0.9, powerup_pickup: 0.35, car_horn: 0.6,
  cafetera_warning: 0.8, cafetera_impact: 1.2, stumble: 1, crash: 1.2,
  trampolin: 0.6, trueno: 1, record: 0.8, lanzar: 0.4, ladrido: 0.6, mision: 0.9, victoria: 0.8,
  paso1: 0.22, paso2: 0.2, // discretos: no deben tapar chapas ni voces
};

// segundo del ciclo de correr de Homer (0,633 s) en que apoya cada pie
export const APOYOS = [0.1, 0.417];
// ¿pasó un apoyo entre dos instantes de la animación? Si el tiempo retrocede, el ciclo dio la vuelta
export const pisada = (antes, ahora, apoyos = APOYOS) => apoyos.some(t => (antes <= ahora ? antes < t && t <= ahora : t > antes || t <= ahora));
// carrera de Homer hecha en Cascadeur: ciclo de 0,533 s. ritmo = pie de apoyo actual (4,27 m/s) / nuevo (3,57 m/s),
// para que sobre zancadaDe el pie de apoyo vaya igual de rápido que ahora y no patine más
export const SPRINT = { apoyos: [0.01, 0.277], ritmo: 1.2 };
// velocidad de reproducción: cada chapa seguida suena más aguda y los movimientos no suenan idénticos
export const tonoChapa = racha => Math.min(1.6, 1 + 0.04 * racha);
export const variarTono = (azar = Math.random) => 0.94 + azar() * 0.12;

// cuánto sube la cámara según la altura `y` de Homer: lo sigue a medias y con suavidad, igual a cualquier
// velocidad de cuadros; los topes impiden que se salga por arriba o por abajo en saltos y caídas grandes
export function alturaCamara(actual, y, dt) {
  const suave = actual + (y * 0.45 - actual) * (1 - Math.exp(-7 * dt));
  return Math.min(y + 1.5, Math.max(y - 3.5, suave));
}

export const DESLIZ = 0.55;   // segundos que dura deslizarse o rodar
const DESLIZ_AIRE = DESLIZ * 0.82; // en el aire solo avanza hasta quedar agachado; el resto se cumple en el piso
export const restoDesliz = (resto, enSuelo, dt) => Math.max(enSuelo ? 0 : Math.min(resto, DESLIZ_AIRE), resto - dt);

export const GRACIA_CAIDA = 0.8; // segundos intocable al aterrizar de un súper salto o de un vuelo
export const graciaAlAterrizar = (gracia, deAlto) => (deAlto ? Math.max(gracia, GRACIA_CAIDA) : gracia);

// el salto normal toca el piso a unos 12 m/s: solo lo superan la bajada de golpe y las caídas desde alto (más de 2,45)
export const CAIDA_ALTA = -Math.sqrt(2 * GRAVEDAD_BAJA * 2.45);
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
  // en el Puente, como siempre; después, más filas de dos y de tres
  const cuantos = azar() < (nivel > 1 ? 0.4 : 0.25) + nivel * 0.15 ? 2 + (azar() < 0.2 * nivel ? 1 : 0) : 1;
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
export const estallidoDe = (ahorro, calma) => ({ particulas: ahorro ? 24 : 60, destello: !ahorro && !calma, pausa: calma ? 0 : 0.028, calma });
