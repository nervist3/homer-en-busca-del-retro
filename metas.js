// Misiones, multiplicador, reto diario, cajas sorpresa, cajas de la carrera, revivir, tablas, estadísticas y evento semanal. Sin gráficos.
export const MISIONES = [
  { id: 'chapas', base: 250, texto: n => `Recoge ${n} chapas` },
  { id: 'techo', base: 140, texto: n => `Corre ${n} metros por los techos` },
  { id: 'poderes', base: 6, texto: n => `Agarra ${n} poderes en una partida`, unaPartida: true },
  { id: 'deslizar', base: 30, texto: n => `Deslízate ${n} veces en una partida`, unaPartida: true },
  { id: 'saltos', base: 35, texto: n => `Salta ${n} veces en una partida`, unaPartida: true },
  { id: 'puntos', base: 45000, texto: n => `Haz ${n.toLocaleString('es')} puntos en una partida`, unaPartida: true },
  // versión 79+: misiones combinadas y exigentes
  { id: 'pelos', base: 15, texto: n => `Esquiva ${n} veces por un pelo` },
  { id: 'racha', base: 35, tope: 90, texto: n => `Recoge ${n} chapas seguidas`, unaPartida: true },
  { id: 'lluvia', base: 35, texto: n => `Recoge ${n} chapas bajo la lluvia` },
  // versión 111+: retos únicos en una partida o por condición
  { id: 'chapasSinTabla', base: 120, texto: n => `Recoge ${n} chapas en una partida sin usar la tabla`, unaPartida: true },
  { id: 'metrosSinSaltar', base: 450, texto: n => `Corre ${n} metros seguidos sin saltar`, unaPartida: true },
  { id: 'trucos', base: 5, texto: n => `Haz ${n} trucos con la tabla en una partida`, unaPartida: true },
  { id: 'techoSeguidos', base: 90, texto: n => `Corre ${n} metros seguidos por los techos sin bajarte`, unaPartida: true },
  { id: 'pelosSeguidos', base: 4, texto: n => `Esquiva ${n} veces por un pelo seguidas`, unaPartida: true },
  { id: 'infinitoMetros', base: 400, texto: n => `Corre ${n} metros en una partida del Modo Infinito`, unaPartida: true },
];
const DE_ANTES = 6; // misiones que había hasta la versión 78
export const PALABRAS = ['RETRO', 'HOMER', 'PIKS', 'GANDA', 'URBE', 'GAITA', 'CHINITA', 'PATACON', 'EMPANADA', 'MARACAIBO'];
// la palabra completa da una caja: cuanto más larga, más trae (letras = largo de la palabra)
export const premioPalabra = (letras, azar = Math.random) => {
  const extra = Math.max(1, Math.floor((letras - 3) / 2)); // 4 y 5 letras: 1; 7: 2; 9: 3
  return { chapas: 100 * letras, maltas: letras - 2, [azar() < 0.5 ? 'tablas' : 'ventajas']: extra };
};
const esCajaGuardada = id => Object.hasOwn(CAJAS, id) || /^palabra\d{1,2}$/.test(id);
export const MAXIMO = 10; // multiplicador tope
export const TABLAS_DE_REGALO = 3;

const grupos = {}; // se consulta en cada cuadro de la carrera: se arma una vez por grupo (nadie lo modifica)
// viejas: cuántos grupos salen de la lista de antes, para no cambiarle las misiones en curso a quien ya jugaba
export function conjunto(n, viejas = 0) {
  const total = n < viejas ? DE_ANTES : MISIONES.length;
  return grupos[`${n} ${total}`] ??= [0, 1, 2].map(i => {
    const m = MISIONES[(n * 3 + i) % total];
    return { ...m, meta: Math.min(m.tope ?? Infinity, Math.round(m.base * (1 + Math.floor(n / 2) * 0.5))) };
  });
}
export const multiplicador = metas => Math.min(MAXIMO, 1 + metas.conjunto);

export const fechaDe = (f = new Date()) => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
export const palabraDe = fecha => PALABRAS[Math.floor(Date.parse(fecha) / 864e5) % PALABRAS.length];

const entero = (v, defecto = 0) => (Number.isFinite(Number(v)) && v !== null && v !== undefined ? Math.max(0, Math.floor(Number(v))) : defecto);

// diseños de la tabla 67: solo cambian la apariencia. El primero es el de siempre
export const DISENOS = [
  { id: 'clasica', nombre: 'Globo azul', precio: 0, fondo: '#1f6fd6', borde: '#9fd0ff', tinta: '#fff' },
  { id: 'candela', nombre: 'Candela', precio: 2000, fondo: '#d8322a', borde: '#ffd21e', tinta: '#fff' },
  { id: 'selva', nombre: 'Selva', precio: 3500, fondo: '#1f8a4c', borde: '#d9f26b', tinta: '#fff' },
  { id: 'atardecer', nombre: 'Atardecer', precio: 5500, fondo: '#f2761f', borde: '#8d2f86', tinta: '#3a1040' },
  { id: 'neon', nombre: 'Neón', precio: 8000, fondo: '#17102e', borde: '#ff3fb4', tinta: '#3dfcff' },
  { id: 'oro', nombre: 'De oro', precio: 16000, fondo: '#f4c230', borde: '#8a5a00', tinta: '#4a2f00' },
  { id: 'lago', nombre: 'Lago', precio: 7000, fondo: '#0f7f9c', borde: '#0a3f5c', tinta: '#fff', franjas: ['#8ff0ff', '#fff'] },
  { id: 'feria', nombre: 'Feria', precio: 12000, fondo: '#fff7dc', borde: '#140a30', tinta: '#d8226f', franjas: ['#ff3fb4', '#ffd21e', '#1fa7e0'] },
  // versión 99: con relieve (piezas.js: tablaDiseno); solo cambian cómo se ve
  { id: 'patacon', nombre: 'Patacón', precio: 10000, fondo: '#dca834', borde: '#8a5a12', tinta: '#3d2400' },
  { id: 'neonUrbe', nombre: 'Neón URBE', precio: 15000, fondo: '#0b0f2a', borde: '#3dfcff', tinta: '#ff3fb4' },
  { id: 'pirata', nombre: 'Pirata', precio: 22000, fondo: '#2b1a12', borde: '#d8a32a', tinta: '#f4efe2' },
  { id: 'empanadaTurbo', nombre: 'Empanada turbo', precio: 25000, fondo: '#e9a83c', borde: '#c0392b', tinta: '#4a1500' },
];
// estela que deja Homer al correr (versión 84): solo luces. La primera no deja nada
export const ESTELAS = [
  { id: 'ninguna', nombre: 'Sin estela', precio: 0, colores: null },
  { id: 'candela', nombre: 'Candela', precio: 4000, colores: ['#ff2a00', '#ff9a00'] },
  { id: 'lago', nombre: 'Agua del lago', precio: 6000, colores: ['#00c8ff', '#8ff0ff'] },
  { id: 'feria', nombre: 'Feria', precio: 10000, colores: ['#ff1fb4', '#ffd000', '#00d0ff', '#39ff14'] },
  { id: 'oro', nombre: 'Chorro de oro', precio: 22000, colores: ['#ffc400', '#fff2a0'] },
];
// apariencias de la empanada voladora (versión 31): tiñen el mismo modelo. tinte null = la de siempre; brillo = luz propia
export const EMPANADAS = [
  { id: 'clasica', nombre: 'Dorada de siempre', precio: 0, tinte: null },
  { id: 'chamuscada', nombre: 'Chamuscada', precio: 2500, tinte: '#7a4a2a' },
  { id: 'queso', nombre: 'Queso amarillo', precio: 4500, tinte: '#ffe34d' },
  { id: 'neon', nombre: 'Neón', precio: 9000, tinte: '#ff6fd0', brillo: '#7a0f55' },
  { id: 'oro', nombre: 'De oro', precio: 18000, tinte: '#ffcf3a', brillo: '#5a3a00' },
];
const compradas = (lista, guardadas) => lista.filter(d => !d.precio || (Array.isArray(guardadas) && guardadas.includes(d.id))).map(d => d.id);

// tabla de récords en el teléfono (versión 31): las 10 mejores partidas
export const TOPE_RECORDS = 10;
const ordenRecords = (a, b) => b.puntos - a.puntos || b.tokens - a.tokens;
const leerRecord = r => ({
  puntos: entero(r?.puntos), metros: entero(r?.metros), infinito: entero(r?.infinito), tokens: entero(r?.tokens),
  fecha: typeof r?.fecha === 'string' && Number.isFinite(Date.parse(r.fecha)) ? r.fecha : '',
});
const leerRecords = lista => (Array.isArray(lista) ? lista : []).filter(r => r && typeof r === 'object')
  .map(leerRecord).filter(r => r.puntos > 0).sort(ordenRecords).slice(0, TOPE_RECORDS);
// anota la partida; devuelve su puesto (1 a 10), o 0 si no entra
export function anotarRecord(metas, partida) {
  const r = leerRecord(partida);
  if (!r.puntos) return 0;
  metas.records.push(r);
  metas.records.sort(ordenRecords); // estable: en empate queda delante la más vieja
  metas.records.length = Math.min(metas.records.length, TOPE_RECORDS);
  return metas.records.indexOf(r) + 1;
}

// evento semanal: la semana (de lunes a domingo, fecha local) decide el reto
export const EVENTOS = [
  { id: 'chapas', meta: 2500, premio: 800, nombre: 'Semana chatarrera', texto: 'Recoge 2.500 chapas' },
  { id: 'metros', meta: 25000, premio: 900, nombre: 'Maratón maracucho', texto: 'Corre 25.000 metros' },
  { id: 'pelos', meta: 60, premio: 850, nombre: 'Al límite', texto: 'Esquiva 60 veces por un pelo' },
  { id: 'trucos', meta: 35, premio: 950, nombre: 'Rey de la tabla', texto: 'Haz 35 trucos con la tabla' },
  { id: 'techo', meta: 2200, premio: 1000, nombre: 'Por las alturas', texto: 'Corre 2.200 metros por los techos' },
  { id: 'infinitoMetros', meta: 3000, premio: 1200, nombre: 'Más allá del puente', texto: 'Corre 3.000 metros en el Modo Infinito' },
];
// el día 0 (1-ene-1970) fue jueves: el +3 hace que la semana cambie el lunes
export const semanaDe = fecha => Math.floor((Date.parse(fecha) / 864e5 + 3) / 7);
export const eventoDe = semana => EVENTOS[semana % EVENTOS.length];
function leerEvento(g, hoy) {
  const actual = semanaDe(hoy), guardada = entero(g?.semana);
  // atrasar el reloj no reabre un premio; más de un año adelante se toma como dato dañado
  const semana = guardada > actual && guardada <= actual + 52 ? guardada : actual;
  const igual = semana === guardada;
  return { semana, progreso: igual ? Math.min(eventoDe(semana).meta, entero(g?.progreso)) : 0, cobrado: igual && g?.cobrado === true };
}
export function leerMetas(texto, hoy = fechaDe()) {
  let g;
  try { g = JSON.parse(texto); } catch { /* dato dañado: se empieza de cero */ }
  const letras = g?.reto?.fecha === hoy ? Math.min(palabraDe(hoy).length, entero(g.reto.letras)) : 0;
  const disenos = compradas(DISENOS, g?.disenos), empanadas = compradas(EMPANADAS, g?.empanadas), estelas = compradas(ESTELAS, g?.estelas);
  return {
    conjunto: entero(g?.conjunto),
    // progreso guardado sin este dato: viene de antes; su grupo en curso se queda como estaba
    viejas: g?.conjunto === undefined ? 0 : entero(g.viejas, entero(g.conjunto) + 1),
    progreso: [0, 1, 2].map(i => entero(g?.progreso?.[i])),
    reto: { fecha: hoy, letras },
    tablas: entero(g?.tablas, TABLAS_DE_REGALO),
    ventajas: entero(g?.ventajas, 1),
    maltas: entero(g?.maltas),
    diario: { fecha: Number.isFinite(Date.parse(g?.diario?.fecha)) ? g.diario.fecha : '', racha: entero(g?.diario?.racha) },
    logros: LOGROS.map(l => l.id).filter(id => Array.isArray(g?.logros) && g.logros.includes(id)),
    disenos,
    diseno: disenos.includes(g?.diseno) ? g.diseno : DISENOS[0].id,
    estadisticas: Object.fromEntries(['partidas', 'metros', 'chapas', 'mejorMetros'].map(k => [k, entero(g?.estadisticas?.[k])])),
    evento: leerEvento(g?.evento, hoy),
    // Modo Infinito (versión 29): más metros pasado Bana, mejor puntuación total de esas partidas y Tokens Pirata tocados
    infinito: Object.fromEntries(['metros', 'puntos', 'tokens'].map(k => [k, entero(g?.infinito?.[k])])),
    empanadas,
    empanada: empanadas.includes(g?.empanada) ? g.empanada : EMPANADAS[0].id,
    records: leerRecords(g?.records),
    estelas,
    estela: estelas.includes(g?.estela) ? g.estela : ESTELAS[0].id,
    cajas: Object.fromEntries(Object.keys(CAJAS).map(id => [id, entero(g?.cajas?.[id])])),
    // agarradas en carrera y todavía sin abrir
    porAbrir: (Array.isArray(g?.porAbrir) ? g.porAbrir : []).filter(esCajaGuardada),
  };
}
// Suma avance a las misiones. Devuelve los textos recién cumplidos y si se completó el grupo.
export function avanzar(metas, id, cantidad) {
  const cumplidas = [];
  const grupo = conjunto(metas.conjunto, metas.viejas);
  grupo.forEach((m, i) => {
    if (m.id !== id || metas.progreso[i] >= m.meta) return;
    metas.progreso[i] = Math.min(m.meta, m.unaPartida ? Math.max(metas.progreso[i], Math.floor(cantidad)) : metas.progreso[i] + cantidad);
    if (metas.progreso[i] >= m.meta) cumplidas.push(m.texto(m.meta));
  });
  const completo = cumplidas.length > 0 && grupo.every((m, i) => metas.progreso[i] >= m.meta);
  if (completo) { metas.conjunto++; metas.progreso = [0, 0, 0]; }
  return { cumplidas, completo };
}
// Recoge la siguiente letra del reto del día. Devuelve true al completar la palabra.
export function recogerLetra(metas) {
  const total = palabraDe(metas.reto.fecha).length;
  if (metas.reto.letras >= total) return false;
  return ++metas.reto.letras === total;
}
export function abrirCaja(azar = Math.random) {
  const x = azar();
  if (x < 0.25) return { tablas: 1, chapas: 0 };
  if (x < 0.9) return { tablas: 0, chapas: 50 + Math.floor(azar() * 6) * 25 };
  return { tablas: 2, chapas: 300 };
}
// solo se revive con Maltas: 1, 2, 4… según las veces que ya revivió en la partida
export const costoRevivir = veces => 2 ** veces;
export const PRECIO_MALTA = 67000;
// devuelve el nuevo saldo de chapas, o null si no alcanza
export function comprarMalta(metas, chapas) {
  if (!(chapas >= PRECIO_MALTA)) return null;
  metas.maltas++;
  return chapas - PRECIO_MALTA;
}

// cajas que salen en la carrera: dan de min a max Maltas. peso: de cada 100 cajas, cuántas son de ese tipo
export const CAJAS = {
  malta: { nombre: 'Caja de Malta', min: 1, max: 6, peso: 80 },
  dorada: { nombre: 'Caja dorada', min: 3, max: 8, peso: 15 },
  diamante: { nombre: 'Caja diamante', min: 5, max: 10, peso: 5 },
};
export const PRIMERA_CAJA = 600, CAJA_CADA = [900, 1500]; // metros hasta la primera y entre una y otra
export function sorteoCaja(azar = Math.random) {
  let x = azar() * 100;
  return Object.keys(CAJAS).find(id => (x -= CAJAS[id].peso) < 0) ?? 'malta';
}
// abre la caja guardada más vieja: { tipo, n }, o null si no queda ninguna
export function abrirPendiente(metas, azar = Math.random) {
  const tipo = metas.porAbrir.shift();
  if (!tipo) return null;
  if (!tipo.startsWith('palabra')) return { tipo, n: recogerCaja(metas, tipo, azar) };
  const p = premioPalabra(Number(tipo.slice(7)), azar);
  metas.maltas += p.maltas;
  metas.tablas += p.tablas ?? 0;
  metas.ventajas += p.ventajas ?? 0;
  const partes = [`${p.chapas.toLocaleString('es')} chapas`, `${p.maltas} Maltas`, p.tablas && `${p.tablas} ${p.tablas === 1 ? 'tabla' : 'tablas'}`, p.ventajas && `${p.ventajas} ${p.ventajas === 1 ? 'impulso' : 'impulsos'}`];
  return { tipo, n: p.maltas, chapas: p.chapas, texto: partes.filter(Boolean).join(' · ') };
}
// abre una caja: suma sus Maltas, la cuenta en la colección y devuelve cuántas dio
export function recogerCaja(metas, tipo, azar = Math.random) {
  const { min, max } = CAJAS[tipo], n = min + Math.min(max - min, Math.floor(azar() * (max - min + 1)));
  metas.maltas += n;
  metas.cajas[tipo]++;
  return n;
}

// premio por entrar cada día; la racha crece si son días seguidos (el día 7 trae tabla y ventaja)
export const DIARIO = [50, 100, 150, 200, 300, 400, 500];
export function cobrarDiario(metas, hoy = fechaDe()) {
  const antes = metas.diario.fecha;
  const dias = Math.round((Date.parse(hoy) - Date.parse(antes)) / 864e5);
  if (antes && !(dias > 0)) return null; // ya cobrado (o el reloj se atrasó)
  const racha = dias === 1 ? metas.diario.racha % DIARIO.length + 1 : 1;
  metas.diario = { fecha: hoy, racha };
  const extra = racha === DIARIO.length ? 1 : 0;
  metas.tablas += extra;
  metas.ventajas += extra;
  return { racha, chapas: DIARIO[racha - 1], extra };
}

export const LOGRO_RACHA = 75, LOGRO_PELOS = 25; // chapas seguidas y esquives por un pelo en una partida
export const LOGROS = [
  { id: 'partida', premio: 50, nombre: 'Primera carrera', detalle: 'Termina una partida' },
  { id: 'chapas', premio: 250, nombre: 'Chatarrero', detalle: 'Recoge 350 chapas en una partida' },
  { id: 'combo', premio: 300, nombre: 'Por un pelito', detalle: 'Esquiva por un pelo 8 veces seguidas' },
  { id: 'racha', premio: 400, nombre: 'Mano pegajosa', detalle: `Recoge ${LOGRO_RACHA} chapas seguidas` },
  { id: 'nervios', premio: 450, nombre: 'Nervios de acero', detalle: `Esquiva por un pelo ${LOGRO_PELOS} veces en una partida` },
  { id: 'salvado', premio: 150, nombre: '67', detalle: 'Que la tabla te salve de un choque' },
  { id: 'trampolin', premio: 150, nombre: 'Saltimbanqui', detalle: 'Rebota en un trampolín' },
  { id: 'piks', premio: 200, nombre: 'Piks a salvo', detalle: 'Llega al Paseo de La Chinita' },
  { id: 'casco', premio: 250, nombre: 'Por la Curva de Molina', detalle: 'Llega al Casco Central' },
  { id: 'ganda', premio: 300, nombre: 'Ganda a salvo', detalle: 'Llega a URBE de noche' },
  { id: 'bana', premio: 1000, nombre: 'El mayor retrolazo', detalle: 'Alcanza a Bana' },
  { id: 'token', premio: 6700, nombre: 'Token Pirata', detalle: 'Toca el Token Pirata en el Modo Infinito' },
  { id: 'sinTabla', premio: 500, nombre: 'A puro pie', detalle: 'Recoge 200 chapas en una partida sin usar la tabla' },
  { id: 'sinSaltar', premio: 500, nombre: 'Pies en la tierra', detalle: 'Corre 700 metros seguidos sin saltar' },
  { id: 'techoLargo', premio: 600, nombre: 'Dueño de los techos', detalle: 'Corre 150 metros seguidos por los techos sin bajarte' },
  { id: 'trucos5', premio: 450, nombre: 'Acróbata', detalle: 'Haz 8 trucos con la tabla en una partida' },
  { id: 'paseoSinRevivir', premio: 600, nombre: 'Intocable en el Paseo', detalle: 'Llega al Paseo de La Chinita sin revivir' },
  { id: 'urbeSinRevivir', premio: 1200, nombre: 'Héroe de URBE', detalle: 'Llega a URBE de noche sin revivir' },
  { id: 'infinito1000', premio: 1500, nombre: 'Sin freno', detalle: 'Corre 1.000 metros en una partida del Modo Infinito' },
];
// compra la apariencia (si falta) y la pone en uso; devuelve el nuevo saldo, o null si no se puede.
// clave: 'diseno' (tabla 67), 'empanada' o 'estela'; lo comprado va en metas[clave + 's']
function elegirDe(lista, clave, metas, chapas, id) {
  const cosa = lista.find(d => d.id === id), tengo = metas[`${clave}s`];
  if (!cosa) return null;
  if (!tengo.includes(id)) {
    if (!(chapas >= cosa.precio)) return null;
    chapas -= cosa.precio;
    tengo.push(id);
  }
  metas[clave] = id;
  return chapas;
}
export const elegirDiseno = (metas, chapas, id) => elegirDe(DISENOS, 'diseno', metas, chapas, id);
export const elegirEmpanada = (metas, chapas, id) => elegirDe(EMPANADAS, 'empanada', metas, chapas, id);
export const elegirEstela = (metas, chapas, id) => elegirDe(ESTELAS, 'estela', metas, chapas, id);

// suma avance al evento de la semana; true solo cuando se acaba de cumplir
export function avanzarEvento(metas, id, cantidad) {
  const e = metas.evento, reto = eventoDe(e.semana);
  if (reto.id !== id || e.progreso >= reto.meta) return false;
  e.progreso = Math.min(reto.meta, e.progreso + Math.floor(cantidad));
  return e.progreso >= reto.meta;
}
// devuelve las chapas del premio, o 0 si falta cumplirlo o ya se cobró
export function cobrarEvento(metas) {
  const e = metas.evento, reto = eventoDe(e.semana);
  if (e.cobrado || e.progreso < reto.meta) return 0;
  e.cobrado = true;
  return reto.premio;
}
// suma una partida terminada (o abandonada) a las estadísticas y al evento
export function anotarPartida(metas, { metros, chapas }) {
  const s = metas.estadisticas, m = Math.floor(metros);
  s.partidas++;
  s.metros += m;
  s.chapas += chapas;
  s.mejorMetros = Math.max(s.mejorMetros, m);
  return avanzarEvento(metas, 'metros', m);
}

// guarda lo mejor de una partida que llegó al Modo Infinito (los tokens se suman al tocarlos)
export function anotarInfinito(metas, { metros, puntos }) {
  const r = metas.infinito;
  r.metros = Math.max(r.metros, Math.floor(metros));
  r.puntos = Math.max(r.puntos, Math.floor(puntos));
}

// ¿ya terminó el modo historia (atrapó a Bana al menos una vez)? Vale también con guardados viejos
export function infinitoAbierto(metas) {
  if (!metas || typeof metas !== 'object') return false;
  return (Array.isArray(metas.logros) && metas.logros.includes('bana'))
    || (metas.infinito?.metros ?? 0) > 0
    || (metas.infinito?.puntos ?? 0) > 0
    || (metas.infinito?.tokens ?? 0) > 0
    || (Array.isArray(metas.records) && metas.records.some(r => (r?.infinito ?? 0) > 0 || (r?.tokens ?? 0) > 0));
}

// marca el logro y lo devuelve; null si ya estaba
export function lograr(metas, id) {
  if (metas.logros.includes(id)) return null;
  const logro = LOGROS.find(l => l.id === id);
  if (logro) metas.logros.push(id);
  return logro ?? null;
}
