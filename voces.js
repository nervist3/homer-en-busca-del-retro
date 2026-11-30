// Qué dice cada uno y cuándo: momento → [texto, archivo en audio/voces]
export const VOCES = {
  Bana: {
    azar: [
      ['¡No disparen, no disparen, soy estúpido!', 'bana_no_disparen'], ['¿Retro? No, no sé si es retro…', 'bana2_no_se'],
      ['¡Che, estos pugs son lo más retro de la galaxia!', 'bana_galaxia'], ['¡Voy a ser el mayor retrolazo, boludo!', 'bana_retrolazo'],
      ['¿Esta gorra? No, no sé, eh.', 'bana2_gorra'], ['¿Estos auris? Sabés que yo estuve…', 'bana2_auris'],
    ],
    intro: [['¡Ni ahí me alcanzás, pibe!', 'bana_ni_ahi']],
    lanzar: [['¿Esta es retro? ¡Tomá!', 'bana2_toma']],
    cafetera: [['¡Ahí te va una cafetera, che!', 'bana_cafetera']],
    tropiezo: [['¡Uh, casi te comés la buseta!', 'bana_buseta']],
    choque: [['¡Te la pusiste, boludo!', 'bana_te_la_pusiste'], ['Seguí participando, campeón.', 'bana_participando']],
    jefe: [['¡No, no, no! ¡Esta remera no, que es retro!', 'bana2_remera']],
    atrapado: [['Qué onda, todo tranqui… llevate los perros.', 'bana2_llevate']],
  },
  Homer: {
    intro: [['¡Bana, dame mis marditos perros!', 'homer3_perros']],
    empezar: [['¡Ahí voy, cabrón!', 'homer3_voy']],
    tropiezo: [['¡Mierda!', 'homer3_mierda'], ['¡Coño!', 'homer3_cono'], ['¡Qué molleja!', 'homer3_molleja']],
    choque: [['¡Dita sea!', 'homer3_dita']],
    monster: [["¡Qué mierda pa' buena!", 'homer3_monster']],
    empanada: [['¡Ay... mardita empanada!', 'homer3_empanada']],
    verity: [['Jai, its mi, is Verity', 'homer3_verity']],
    Piks: [["¡Piks, venite pa' acá!", 'homer3_piks']],
    Ganda: [['¡Ganda, mi niña!', 'homer3_ganda']],
    raspando: [['¡Verga, casi!', 'homer3_casi']],
    revivir: [['¡Reviví! ¡Sha fueee!', 'homer3_revivi']],
    victoria: [['¡Nojoda, por fin! Estaba mamado.', 'homer3_final']],
  },
};
export const TODAS = Object.values(VOCES).flatMap(m => Object.values(m).flat());
