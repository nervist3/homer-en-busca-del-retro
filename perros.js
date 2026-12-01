// Piks y Ganda quietos. Los clips del catálogo quedaron mal adaptados (se arrodillaban), así que se arman aquí:
// la pose de la carrera con las cuatro patas más parejas, y encima respiración, cabeza y cola
import * as THREE from 'three';

export const VUELTA_QUIETO = 3.2; // segundos del bucle
const CUADROS = 64;
// hueso: [eje del mundo, amplitud en radianes, vueltas por bucle, desfase, ángulo fijo].
// El perro mira a -z: en «x», positivo levanta el hocico o lleva la pata hacia delante.
// pataL/R y atrasL/R: el hueso de arriba de cada pata (sus nombres cambian de un perro a otro)
export const GESTOS_PERRO = {
  // mirando a su alrededor: respira, ladea la cabeza y mueve la cola con calma
  reposo: {
    chest: ['x', 0.07, 3, 0], neck1: ['x', 0.14, 2, 1.2], head: ['y', 0.55, 1, 0],
    tail_02: ['y', 0.35, 4, 0], tail2: ['y', 0.4, 4, 0.6], tail1: ['y', 0.3, 4, 0.3], pataL: ['x', 0.12, 1, 0, 0],
  },
  // contentísimo: menea todo el cuerpo, patea el piso y ladea la cabeza
  cola: {
    hips: ['y', 0.16, 12, 0], chest: ['z', 0.1, 6, 0], neck1: ['x', 0.22, 6, 0.5], head: ['z', 0.38, 3, 0],
    tail_02: ['y', 0.8, 14, 0], tail2: ['y', 0.9, 14, 0.7], tail1: ['y', 0.7, 14, 0.35],
    pataL: ['x', 0.42, 8, 0, 0.12], pataR: ['x', 0.42, 8, Math.PI, 0.12],
  },
  // invitación a jugar: pecho al suelo, patas delante estiradas, cola arriba como un ventilador
  juega: {
    hips: ['x', 0.06, 8, 0, -0.42], neck1: ['x', 0.1, 8, 1, 0.2], head: ['z', 0.3, 4, 0, 0.34],
    pataL: ['x', 0.14, 8, 0, 1.2], pataR: ['x', 0.14, 8, Math.PI, 1.2], atrasL: ['x', 0.05, 8, 0, 0.42], atrasR: ['x', 0.05, 8, 0, 0.42],
    tail_02: ['y', 0.9, 16, 0], tail2: ['y', 1, 16, 0.7], tail1: ['y', 0.8, 16, 0.35],
  },
};
const PATAS = ['frontToeL', 'frontToeR', 'rearToeL', 'rearToeR'];
const ARRIBA = { pataL: 'frontToeL', pataR: 'frontToeR', atrasL: 'rearToeL', atrasR: 'rearToeR' };

// el instante de la carrera en que los cuatro pies están a alturas más parecidas
function parado(mezclador, raiz, carrera) {
  const accion = mezclador.clipAction(carrera), patas = PATAS.map(n => raiz.getObjectByName(n)).filter(Boolean), punto = new THREE.Vector3();
  let mejor = 0, menor = Infinity;
  accion.reset().play();
  for (let i = 0; i < 32; i++) {
    accion.time = i / 32 * carrera.duration;
    mezclador.update(0);
    raiz.updateMatrixWorld(true);
    const altos = patas.map(p => p.getWorldPosition(punto).y), abre = Math.max(...altos) - Math.min(...altos);
    if (abre < menor) { menor = abre; mejor = accion.time; }
  }
  accion.time = mejor;
  mezclador.update(0);
  raiz.updateMatrixWorld(true);
  return mejor;
}
// devuelve { reposo, cola, juega }: clips para ese mezclador. raiz: el modelo, todavía sin mover
export function quietos(mezclador, raiz, carrera) {
  const t = parado(mezclador, raiz, carrera);
  const ejes = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
  const mundo = new THREE.Quaternion(), base = new THREE.Quaternion(), giro = new THREE.Quaternion(), eje = new THREE.Vector3();
  const tiempos = Array.from({ length: CUADROS + 1 }, (_, i) => i / CUADROS * VUELTA_QUIETO);
  // el hueso de arriba de una pata está tres por encima de su pie
  const arriba = Object.fromEntries(Object.entries(ARRIBA).map(([id, pie]) => [raiz.getObjectByName(pie)?.parent?.parent?.parent?.name, id]));
  const clips = Object.fromEntries(Object.entries(GESTOS_PERRO).map(([nombre, gestos]) => {
    const pistas = carrera.tracks.map(pista => {
      const punto = pista.name.lastIndexOf('.'), hueso = pista.name.slice(0, punto), que = pista.name.slice(punto + 1);
      const valor = Array.from(pista.createInterpolant().evaluate(t)), gesto = que === 'quaternion' && gestos[arriba[hueso] ?? hueso];
      if (!gesto) return new pista.constructor(pista.name, [0], valor);
      const [letra, amplitud, vueltas, fase, fijo = 0] = gesto;
      raiz.getObjectByName(hueso).getWorldQuaternion(mundo);
      eje.copy(ejes[letra]).applyQuaternion(mundo.invert()); // el eje del mundo, visto desde el hueso
      base.fromArray(valor);
      return new THREE.QuaternionKeyframeTrack(pista.name, tiempos, tiempos.flatMap(s =>
        base.clone().multiply(giro.setFromAxisAngle(eje, fijo + amplitud * Math.sin(s / VUELTA_QUIETO * vueltas * Math.PI * 2 + fase))).toArray()));
    });
    return [nombre, new THREE.AnimationClip(`perro_${nombre}`, VUELTA_QUIETO, pistas)];
  }));
  mezclador.stopAllAction();
  return clips;
}
