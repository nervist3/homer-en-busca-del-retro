// Lo que hace cada diseño de tabla mientras dura. Reglas puras, sin gráficos (se prueba con: node atributos.test.js).
// Cada diseño de metas.js (DISENOS) tiene aquí su entrada; juego.js lee estos números.
export const TRUCO_PUNTOS = 250; // puntos base de un truco con cualquier tabla (se multiplican por tu multiplicador)

export const ATRIBUTOS = {
  clasica: { nombre: 'Equilibrada', texto: 'Sin extras: aguanta un choque' },
  candela: { nombre: 'Ardiente', texto: 'Al romperse limpia 40 m en vez de 30', radio: 40 },
  selva: { nombre: 'Liana', texto: 'Mini imán: atrae las chapas cercanas', iman: 9 },
  atardecer: { nombre: 'Calma', texto: 'El mundo va un 10 % más lento', mundo: 0.9 },
  neon: { nombre: 'Destello', texto: 'Cada truco da el doble de puntos', truco: 2 },
  oro: { nombre: 'Rey', texto: 'Cada chapa vale el doble', chapas: 2 },
  lago: { nombre: 'Corriente', texto: 'Cambia de carril más rápido y un roce de costado no te hace tropezar', giro: 1.5, roce: true },
  feria: { nombre: 'Fiesta', texto: 'Cada salto suelta chispas y 3 chapas extra', porSalto: 3 },
  patacon: { nombre: 'Crujiente', texto: 'Aguanta 2 choques', vidas: 2 },
  neonUrbe: { nombre: 'Ciudad', texto: 'Atrae las letras y las cajas', imanLetras: 12 },
  pirata: { nombre: 'Botín', texto: 'Salen el doble de cajas mientras dura', cajas: 2 },
  empanadaTurbo: { nombre: 'Turbo', texto: 'Salta un 20 % más alto', salto: 1.2 },
};

export const atributoDe = id => ATRIBUTOS[id] ?? ATRIBUTOS.clasica;
// con la tabla puesta (activa): lo que vale cada cosa; sin tabla, los valores de siempre
const si = (activa, id, clave, normal) => (activa ? atributoDe(id)[clave] ?? normal : normal);
export const radioExplosion = (id, base) => atributoDe(id).radio ?? base;
export const radioImanTabla = (activa, id) => si(activa, id, 'iman', 0);
export const radioImanLetras = (activa, id) => si(activa, id, 'imanLetras', 0);
export const factorMundoTabla = (activa, id) => si(activa, id, 'mundo', 1);
export const factorTruco = (activa, id) => si(activa, id, 'truco', 1);
export const valorChapa = (activa, id) => si(activa, id, 'chapas', 1);
export const factorGiro = (activa, id) => si(activa, id, 'giro', 1);
export const aguantaRoce = (activa, id) => !!si(activa, id, 'roce', false);
export const chapasPorSalto = (activa, id) => si(activa, id, 'porSalto', 0);
export const vidasTabla = id => atributoDe(id).vidas ?? 1;
export const factorSalto = (activa, id) => si(activa, id, 'salto', 1);
export const factorCajas = (activa, id) => si(activa, id, 'cajas', 1);
