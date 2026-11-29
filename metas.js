// Misiones, multiplicador, reto diario, cajas sorpresa, revivir, tablas, estadísticas y evento semanal. Sin gráficos.
export const MISIONES = [
  { id: 'chapas', base: 60, texto: n => `Recoge ${n} chapas` },
  { id: 'saltos', base: 20, texto: n => `Salta ${n} veces` },
  { id: 'techo', base: 60, texto: n => `Corre ${n} metros por los techos` },
  { id: 'deslizar', base: 15, texto: n => `Deslízate ${n} veces` },
  { id: 'poderes', base: 4, texto: n => `Agarra ${n} poderes` },
  { id: 'puntos', base: 20000, texto: n => `Haz ${n.toLocaleString('es')} puntos en una partida`, unaPartida: true },
];
export const PALABRAS = ['RETRO', 'HOMER', 'PIKS', 'GANDA', 'URBE'];
export const MAXIMO = 10; // multiplicador tope
export const TABLAS_DE_REGALO = 3;

export function conjunto(n) {
  return [0, 1, 2].map(i => {
    const m = MISIONES[(n * 3 + i) % MISIONES.length];
    return { ...m, meta: Math.round(m.base * (1 + Math.floor(n / 2) * 0.5)) };
  });
}
export const multiplicador = metas => Math.min(MAXIMO, 1 + metas.conjunto);

export const fechaDe = (f = new Date()) => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
export const palabraDe = fecha => PALABRAS[Math.floor(Date.parse(fecha) / 864e5) % PALABRAS.length];

const entero = (v, defecto = 0) => (Number.isFinite(Number(v)) && v !== null && v !== undefined ? Math.max(0, Math.floor(Number(v))) : defecto);

// diseños de la tabla 67: solo cambian la apariencia. El primero es el de siempre
export const DISENOS = [
  { id: 'clasica', nombre: 'Globo azul', precio: 0, fondo: '#1f6fd6', borde: '#9fd0ff', tinta: '#fff' },
  { id: 'candela', nombre: 'Candela', precio: 300, fondo: '#d8322a', borde: '#ffd21e', tinta: '#fff' },
  { id: 'selva', nombre: 'Selva', precio: 500, fondo: '#1f8a4c', borde: '#d9f26b', tinta: '#fff' },
  { id: 'atardecer', nombre: 'Atardecer', precio: 800, fondo: '#f2761f', borde: '#8d2f86', tinta: '#3a1040' },
  { id: 'neon', nombre: 'Neón', precio: 1200, fondo: '#17102e', borde: '#ff3fb4', tinta: '#3dfcff' },
  { id: 'oro', nombre: 'De oro', precio: 2500, fondo: '#f4c230', borde: '#8a5a00', tinta: '#4a2f00' },
];

// evento semanal: la semana (de lunes a domingo, fecha local) decide el reto
export const EVENTOS = [
  { id: 'chapas', meta: 600, premio: 400, nombre: 'Semana chatarrera', texto: 'Recoge 600 chapas' },
  { id: 'metros', meta: 8000, premio: 400, nombre: 'Maratón maracucho', texto: 'Corre 8000 metros' },
  { id: 'saltos', meta: 150, premio: 350, nombre: 'Semana saltarina', texto: 'Salta 150 veces' },
  { id: 'poderes', meta: 30, premio: 450, nombre: 'Full poder', texto: 'Agarra 30 poderes' },
  { id: 'techo', meta: 800, premio: 500, nombre: 'Por las alturas', texto: 'Corre 800 metros por los techos' },
  { id: 'deslizar', meta: 100, premio: 350, nombre: 'Barriendo el piso', texto: 'Deslízate 100 veces' },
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
  const disenos = DISENOS.filter(d => !d.precio || (Array.isArray(g?.disenos) && g.disenos.includes(d.id))).map(d => d.id);
  return {
    conjunto: entero(g?.conjunto),
    progreso: [0, 1, 2].map(i => entero(g?.progreso?.[i])),
    reto: { fecha: hoy, letras },
    tablas: entero(g?.tablas, TABLAS_DE_REGALO),
    ventajas: entero(g?.ventajas, 1),
    diario: { fecha: Number.isFinite(Date.parse(g?.diario?.fecha)) ? g.diario.fecha : '', racha: entero(g?.diario?.racha) },
    logros: LOGROS.map(l => l.id).filter(id => Array.isArray(g?.logros) && g.logros.includes(id)),
    disenos,
    diseno: disenos.includes(g?.diseno) ? g.diseno : DISENOS[0].id,
    estadisticas: Object.fromEntries(['partidas', 'metros', 'chapas', 'mejorMetros'].map(k => [k, entero(g?.estadisticas?.[k])])),
    evento: leerEvento(g?.evento, hoy),
  };
}
// Suma avance a las misiones. Devuelve los textos recién cumplidos y si se completó el grupo.
export function avanzar(metas, id, cantidad) {
  const cumplidas = [];
  const grupo = conjunto(metas.conjunto);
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
export const costoRevivir = veces => 200 * 2 ** veces;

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

export const LOGROS = [
  { id: 'partida', premio: 50, nombre: 'Primera carrera', detalle: 'Termina una partida' },
  { id: 'chapas', premio: 100, nombre: 'Chatarrero', detalle: 'Recoge 100 chapas en una partida' },
  { id: 'combo', premio: 150, nombre: 'Por un pelito', detalle: 'Raspa 5 veces seguidas' },
  { id: 'salvado', premio: 100, nombre: '67', detalle: 'Que la tabla te salve de un choque' },
  { id: 'trampolin', premio: 100, nombre: 'Saltimbanqui', detalle: 'Rebota en un trampolín' },
  { id: 'piks', premio: 200, nombre: 'Piks a salvo', detalle: 'Llega al Puente sobre el Lago' },
  { id: 'ganda', premio: 300, nombre: 'Ganda a salvo', detalle: 'Llega al Paseo de La Chinita' },
  { id: 'bana', premio: 1000, nombre: 'El mayor retrolazo', detalle: 'Alcanza a Bana' },
];
// compra el diseño (si falta) y lo pone en uso; devuelve el nuevo saldo, o null si no se puede
export function elegirDiseno(metas, chapas, id) {
  const diseno = DISENOS.find(d => d.id === id);
  if (!diseno) return null;
  if (!metas.disenos.includes(id)) {
    if (chapas < diseno.precio) return null;
    chapas -= diseno.precio;
    metas.disenos.push(id);
  }
  metas.diseno = id;
  return chapas;
}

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

// marca el logro y lo devuelve; null si ya estaba
export function lograr(metas, id) {
  if (metas.logros.includes(id)) return null;
  const logro = LOGROS.find(l => l.id === id);
  if (logro) metas.logros.push(id);
  return logro ?? null;
}
