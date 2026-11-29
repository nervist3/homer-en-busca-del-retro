// Qué dice cada uno y cuándo: momento → [texto, archivo en audio/voces]
export const VOCES = {
  Bana: {
    azar: [
      ['¡No disparen, no disparen, soy estúpido!', 'bana_no_disparen'], ['Homer, ¿ese pelo es retro?', 'bana_pelo_retro'],
      ['¡Che, estos pugs son lo más retro de la galaxia!', 'bana_galaxia'], ['¡Voy a ser el mayor retrolazo, boludo!', 'bana_retrolazo'],
      ['¡Pará un poco, que me despeinás!', 'bana_despeinas'], ['¿Y esas pilchas? Re poco retro.', 'bana_pilchas'],
    ],
    intro: [['¡Ni ahí me alcanzás, pibe!', 'bana_ni_ahi']],
    lanzar: [['¡Tomá, agarrate esta!', 'bana_toma']],
    cafetera: [['¡Ahí te va una cafetera, che!', 'bana_cafetera']],
    tropiezo: [['¡Uh, casi te comés la buseta!', 'bana_buseta']],
    choque: [['¡Te la pusiste, boludo!', 'bana_te_la_pusiste'], ['Seguí participando, campeón.', 'bana_participando']],
    jefe: [['¡No, no, no! ¡Así no vale, che!', 'bana_no_vale']],
    atrapado: [['¡Está bien, está bien, llevate los perros!', 'bana_llevate']],
  },
  Homer: {
    intro: [['¡Bana, devolveme mis perros!', 'homer_devolveme']],
    empezar: [['¡Esperate que ya voy!', 'homer_ya_voy']],
    tropiezo: [['¡Qué molleja!', 'homer_molleja']],
    choque: [['¡Ay, mi madre!', 'homer_ay_mi_madre']],
    monster: [['¡Ahora sí, con Monster!', 'homer_monster']],
    empanada: [['¡Esas empanadas están pegando!', 'homer_empanadas']],
    verity: [['¡Verity, activate!', 'homer_verity']],
    Piks: [["¡Piks, venite pa' acá!", 'homer_piks']],
    Ganda: [['¡Ganda, mi niña!', 'homer_ganda']],
    raspando: [['¡Por un pelito!', 'homer_pelito']],
    revivir: [['¡Todavía no he terminado!', 'homer_no_termine']],
    victoria: [['¡Los tengo, mis perros!', 'homer_los_tengo']],
  },
};
export const TODAS = Object.values(VOCES).flatMap(m => Object.values(m).flat());
