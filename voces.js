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
    intro: [['¡Bana, dame mis marditos perros!', 'homer2_perros']],
    empezar: [['¡Ahí voy, cabrón!', 'homer2_voy']],
    tropiezo: [['¡Mierda!', 'homer2_mierda'], ['¡Coño!', 'homer2_cono'], ['¡Qué molleja!', 'homer_molleja']],
    choque: [['¡Dita sea!', 'homer2_dita']],
    monster: [["¡Qué mierda pa' buena!", 'homer2_monster']],
    empanada: [['¡Ay... mardita empanada!', 'homer2_empanada']],
    verity: [['Jai, its mi, is Verity', 'homer2_verity']],
    Piks: [["¡Piks, venite pa' acá!", 'homer_piks']],
    Ganda: [['¡Ganda, mi niña!', 'homer_ganda']],
    raspando: [['¡Verga, casi!', 'homer2_casi']],
    revivir: [['¡Reviví, Bana!', 'homer2_revivi']],
    victoria: [['¡Nojoda, por fin! Estaba mamado.', 'homer2_final']],
  },
};
export const TODAS = Object.values(VOCES).flatMap(m => Object.values(m).flat());
