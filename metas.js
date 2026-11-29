// Misiones, multiplicador, reto diario, cajas sorpresa y revivir. Sin gráficos.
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
export function leerMetas(texto, hoy = fechaDe()) {
  let g;
  try { g = JSON.parse(texto); } catch { /* dato dañado: se empieza de cero */ }
  const letras = g?.reto?.fecha === hoy ? Math.min(palabraDe(hoy).length, entero(g.reto.letras)) : 0;
  return {
    conjunto: entero(g?.conjunto),
    progreso: [0, 1, 2].map(i => entero(g?.progreso?.[i])),
    reto: { fecha: hoy, letras },
    tablas: entero(g?.tablas, TABLAS_DE_REGALO),
    ventajas: entero(g?.ventajas, 1),
    diario: { fecha: Number.isFinite(Date.parse(g?.diario?.fecha)) ? g.diario.fecha : '', racha: entero(g?.diario?.racha) },
    logros: LOGROS.map(l => l.id).filter(id => Array.isArray(g?.logros) && g.logros.includes(id)),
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
// marca el logro y lo devuelve; null si ya estaba
export function lograr(metas, id) {
  if (metas.logros.includes(id)) return null;
  const logro = LOGROS.find(l => l.id === id);
  if (logro) metas.logros.push(id);
  return logro ?? null;
}
