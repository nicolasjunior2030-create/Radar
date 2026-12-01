// Frases de narração (pt/en/es), faladas pela síntese de voz do navegador.
import { pick } from '../core/util.js';
import { getSettings } from '../core/settings.js';

const P = {
  pt: {
    goal: ['Goooool! {p} balança a rede!', 'É gol! Que finalização de {p}!', 'Gooool do {t}! {p} não perdoa!', 'Gol! Explode a torcida do {t}!'],
    ownGoal: ['Gol contra! Que azar para a defesa!'],
    save: ['Que defesa de {p}!', 'Defendeu! {p} salva o time!', 'Espalmou o goleiro!'],
    post: ['Na trave!', 'Explodiu no travessão!', 'Por muito pouco! Na trave!'],
    miss: ['Pra fora!', 'Passou raspando!', 'Chutou mal, pra fora.'],
    corner: ['Escanteio.', 'Vai ter escanteio.'],
    foul: ['Falta marcada.', 'O árbitro marca a falta.'],
    penalty: ['Pênalti! O árbitro aponta a marca da cal!'],
    yellow: ['Cartão amarelo para {p}.'],
    red: ['Cartão vermelho! {p} está expulso!'],
    offside: ['Impedimento.', 'Bandeira levantada, impedimento.'],
    halftime: ['Fim do primeiro tempo.'],
    fulltime: ['Fim de jogo!', 'Apita o árbitro, acabou a partida!'],
    kickoff: ['Rola a bola!', 'Começa a partida!'],
    added: ['{n} minutos de acréscimo.'],
    shootout: ['Vamos para a disputa de pênaltis!'],
  },
  en: {
    goal: ['Goal! {p} finds the net!', 'What a finish from {p}!', 'It\'s in! {t} score!'],
    ownGoal: ['Own goal! Disaster for the defence!'],
    save: ['Great save by {p}!', 'Denied! {p} keeps it out!'],
    post: ['Off the post!', 'Crashes against the bar!'],
    miss: ['Wide!', 'Just over the bar!'],
    corner: ['Corner kick.'], foul: ['Free kick given.'], penalty: ['Penalty! The referee points to the spot!'],
    yellow: ['Yellow card for {p}.'], red: ['Red card! {p} is sent off!'], offside: ['Offside.'],
    halftime: ['That\'s half time.'], fulltime: ['Full time!'], kickoff: ['And we\'re underway!'], added: ['{n} minutes added on.'],
    shootout: ['It goes to penalties!'],
  },
  es: {
    goal: ['¡Goooool! ¡{p} la manda a la red!', '¡Golazo de {p}!', '¡Gol del {t}!'],
    ownGoal: ['¡Gol en propia puerta!'],
    save: ['¡Paradón de {p}!', '¡La saca el portero!'],
    post: ['¡Al palo!', '¡Larguero!'],
    miss: ['¡Fuera!', '¡Por encima del travesaño!'],
    corner: ['Saque de esquina.'], foul: ['Falta.'], penalty: ['¡Penalti!'],
    yellow: ['Amarilla para {p}.'], red: ['¡Roja! ¡{p} expulsado!'], offside: ['Fuera de juego.'],
    halftime: ['Final de la primera parte.'], fulltime: ['¡Final del partido!'], kickoff: ['¡Rueda el balón!'], added: ['{n} minutos de añadido.'],
    shootout: ['¡Nos vamos a los penaltis!'],
  },
};

export function phrase(key, vars = {}) {
  const lang = getSettings().lang;
  const set = (P[lang] || P.pt)[key] || P.pt[key];
  if (!set) return '';
  return pick(set).replace(/\{(\w)\}/g, (_, k) => vars[k] ?? '');
}
