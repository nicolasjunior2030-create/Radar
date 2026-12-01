// Banco de dados do mundo do jogo: ligas, clubes, estádios e elencos FICTÍCIOS.
// Nenhum clube, escudo ou atleta real é usado. Tudo é gerado de forma determinística.
import { makeRng, hashStr, clamp } from '../core/util.js';
import { NATIONS, randomName } from './names.js';
import { load } from '../core/storage.js';

// kit: [camisa, cor2, padrão, calção, meião]   padrões: 0 liso 1 listras 2 faixas 3 metades 4 diagonal 5 mangas 6 risca 7 xadrez
// crest: [forma, ícone]  formas: 0 escudo 1 círculo 2 diamante 3 escudo-coroa 4 hexágono
const CLUB_DEFS = {
  BRA: {
    name: 'Liga Nacional Elite', cup: 'Copa Nacional Elite', nation: 'BRA', short: 'LNE',
    clubs: [
      ['ASA', 'Atlético Serra Azul', 'Serra Azul', 84, ['#0b4fa8', '#ffffff', 1, '#ffffff', '#0b4fa8'], ['#ffffff', '#0b4fa8', 0, '#0b4fa8', '#ffffff'], [0, 'star'], 4],
      ['FFC', 'Fênix FC', 'Porto Rubro', 82, ['#b3121c', '#111111', 3, '#111111', '#b3121c'], ['#f2f2f2', '#b3121c', 5, '#f2f2f2', '#f2f2f2'], [3, 'phoenix'], 0],
      ['UVV', 'União Vale Verde', 'Vale Verde', 79, ['#0d7a3a', '#ffffff', 2, '#ffffff', '#0d7a3a'], ['#ffffff', '#0d7a3a', 4, '#0d7a3a', '#ffffff'], [1, 'leaf'], 1],
      ['RPD', 'Real Porto Dourado', 'Porto Dourado', 77, ['#f5c400', '#0a2a6b', 0, '#0a2a6b', '#f5c400'], ['#0a2a6b', '#f5c400', 5, '#0a2a6b', '#0a2a6b'], [3, 'crown'], 3],
      ['SMC', 'Sporting Monte Claro', 'Monte Claro', 75, ['#f4f4f4', '#141414', 4, '#141414', '#f4f4f4'], ['#141414', '#f4f4f4', 0, '#141414', '#141414'], [2, 'mountain'], 2],
      ['ENE', 'Estrela do Norte EC', 'Estrela', 73, ['#d11a2a', '#ffffff', 1, '#d11a2a', '#ffffff'], ['#ffffff', '#d11a2a', 6, '#ffffff', '#d11a2a'], [0, 'star'], 1],
      ['CDS', 'Corsários do Sul', 'Baía Sul', 71, ['#0d1b3e', '#d9a520', 0, '#0d1b3e', '#d9a520'], ['#d9a520', '#0d1b3e', 2, '#d9a520', '#0d1b3e'], [4, 'anchor'], 2],
      ['VEN', 'Ventania FC', 'Campos Altos', 69, ['#ff6a00', '#111111', 5, '#111111', '#ff6a00'], ['#111111', '#ff6a00', 0, '#111111', '#111111'], [1, 'bolt'], 4],
      ['IAU', 'Imperial Aurora', 'Aurora', 67, ['#5b2a86', '#ffffff', 0, '#ffffff', '#5b2a86'], ['#ffffff', '#5b2a86', 7, '#ffffff', '#ffffff'], [3, 'crown'], 3],
      ['LDC', 'Leões do Cerrado', 'Cerrado', 65, ['#145c2c', '#e0b220', 1, '#145c2c', '#e0b220'], ['#e0b220', '#145c2c', 0, '#145c2c', '#e0b220'], [0, 'lion'], 1],
    ],
  },
  ENG: {
    name: 'Premier Albion League', cup: 'Albion Cup', nation: 'ENG', short: 'PAL',
    clubs: [
      ['KBU', 'Kingsbridge United', 'Kingsbridge', 85, ['#c8102e', '#ffffff', 0, '#ffffff', '#c8102e'], ['#101820', '#c8102e', 0, '#101820', '#101820'], [3, 'lion'], 2],
      ['RAV', 'Ravenshaw City', 'Ravenshaw', 84, ['#6cabdd', '#ffffff', 0, '#ffffff', '#6cabdd'], ['#1c2c5b', '#6cabdd', 6, '#1c2c5b', '#1c2c5b'], [1, 'bird'], 0],
      ['NGR', 'Northgate Rovers', 'Northgate', 80, ['#0a3d91', '#ffffff', 3, '#ffffff', '#0a3d91'], ['#ffd100', '#0a3d91', 0, '#0a3d91', '#ffd100'], [0, 'tower'], 2],
      ['HTF', 'Harbor Town FC', 'Harbor Town', 77, ['#0c1f4a', '#ff7f11', 5, '#0c1f4a', '#ff7f11'], ['#ff7f11', '#0c1f4a', 0, '#ff7f11', '#ff7f11'], [4, 'anchor'], 2],
      ['ASH', 'Ashford Athletic', 'Ashford', 75, ['#7a1e3a', '#8fd3f5', 5, '#ffffff', '#7a1e3a'], ['#8fd3f5', '#7a1e3a', 0, '#7a1e3a', '#8fd3f5'], [0, 'tree'], 1],
      ['WMW', 'Westmoor Wanderers', 'Westmoor', 73, ['#f2b705', '#111111', 2, '#111111', '#f2b705'], ['#111111', '#f2b705', 0, '#111111', '#111111'], [1, 'wolf'], 2],
      ['BWF', 'Blackwater FC', 'Blackwater', 71, ['#111111', '#d0102a', 1, '#111111', '#111111'], ['#ffffff', '#111111', 0, '#ffffff', '#ffffff'], [2, 'wave'], 4],
      ['ELA', 'Elmstead Albion', 'Elmstead', 69, ['#ffffff', '#0b2265', 0, '#0b2265', '#ffffff'], ['#0b2265', '#ffffff', 0, '#0b2265', '#0b2265'], [0, 'tower'], 3],
      ['THF', 'Thornfield Forest', 'Thornfield', 67, ['#1f6f3a', '#ffffff', 4, '#ffffff', '#1f6f3a'], ['#ffffff', '#1f6f3a', 0, '#1f6f3a', '#ffffff'], [3, 'tree'], 1],
      ['CTR', 'Castleton Rangers', 'Castleton', 65, ['#1b49c7', '#e31b23', 0, '#ffffff', '#1b49c7'], ['#e31b23', '#1b49c7', 0, '#1b49c7', '#e31b23'], [4, 'tower'], 0],
    ],
  },
  ESP: {
    name: 'Liga Ibérica', cup: 'Copa Ibérica', nation: 'ESP', short: 'LIB',
    clubs: [
      ['RVC', 'Real Valdoria CF', 'Valdoria', 86, ['#ffffff', '#6a2c91', 0, '#ffffff', '#ffffff'], ['#6a2c91', '#ffffff', 0, '#6a2c91', '#6a2c91'], [3, 'crown'], 0],
      ['ASA2', 'Atlético Sierra Alta', 'Sierra Alta', 82, ['#d3122a', '#ffffff', 1, '#1a2f6b', '#d3122a'], ['#1a2f6b', '#d3122a', 0, '#1a2f6b', '#1a2f6b'], [0, 'mountain'], 3],
      ['DMA', 'Deportivo Montealto', 'Montealto', 79, ['#1d5fbf', '#ffffff', 3, '#ffffff', '#1d5fbf'], ['#ffffff', '#1d5fbf', 4, '#1d5fbf', '#ffffff'], [1, 'mountain'], 3],
      ['RPS', 'Racing Puerto Sol', 'Puerto Sol', 76, ['#0f8a4f', '#ffffff', 2, '#ffffff', '#0f8a4f'], ['#ffffff', '#0f8a4f', 0, '#0f8a4f', '#0f8a4f'], [2, 'sun'], 1],
      ['CDA', 'CD Almendral', 'Almendral', 74, ['#f7d417', '#1450a3', 0, '#1450a3', '#f7d417'], ['#1450a3', '#f7d417', 0, '#1450a3', '#1450a3'], [0, 'tree'], 1],
      ['UTO', 'Unión Tormenta', 'Tormenta', 72, ['#121212', '#19c3c3', 6, '#121212', '#121212'], ['#19c3c3', '#121212', 0, '#121212', '#19c3c3'], [4, 'bolt'], 4],
      ['SFN', 'Sociedad Faro Norte', 'Faro Norte', 70, ['#ff7a00', '#0c2340', 0, '#0c2340', '#ff7a00'], ['#0c2340', '#ff7a00', 0, '#0c2340', '#0c2340'], [1, 'tower'], 2],
      ['CCL', 'Club Ciudad Lumbre', 'Lumbre', 68, ['#7b1c2b', '#e2b04a', 0, '#7b1c2b', '#7b1c2b'], ['#e2b04a', '#7b1c2b', 0, '#e2b04a', '#e2b04a'], [3, 'sun'], 3],
      ['VRC', 'Villarocca CF', 'Villarocca', 66, ['#f2e400', '#0c7c3a', 5, '#0c7c3a', '#f2e400'], ['#0c7c3a', '#f2e400', 0, '#0c7c3a', '#0c7c3a'], [2, 'mountain'], 1],
      ['OMS', 'Olímpico Mirasol', 'Mirasol', 64, ['#7fc7ff', '#ffffff', 1, '#ffffff', '#7fc7ff'], ['#ffffff', '#7fc7ff', 0, '#7fc7ff', '#ffffff'], [1, 'sun'], 0],
    ],
  },
};

// Clubes convidados para a competição continental (outras ligas não jogáveis)
const GUEST_CLUBS = [
  ['RHS', 'Rheinstadt 1899', 'Rheinstadt', 'GER', 83, ['#e2001a', '#ffffff', 0, '#ffffff', '#e2001a'], ['#ffffff', '#e2001a', 0, '#e2001a', '#ffffff'], [1, 'tower'], 2],
  ['OLU', 'Olympique Lumière', 'Lumière', 'FRA', 81, ['#0b1f4b', '#d7182a', 5, '#0b1f4b', '#0b1f4b'], ['#ffffff', '#0b1f4b', 0, '#ffffff', '#ffffff'], [0, 'sun'], 0],
  ['ACV', 'AC Valdorso', 'Valdorso', 'ITA', 80, ['#111111', '#1b6fdc', 1, '#111111', '#111111'], ['#ffffff', '#1b6fdc', 0, '#ffffff', '#ffffff'], [2, 'wolf'], 3],
  ['FCN', 'FC Noordhaven', 'Noordhaven', 'NED', 78, ['#ffffff', '#e30613', 5, '#ffffff', '#ffffff'], ['#e30613', '#ffffff', 0, '#e30613', '#e30613'], [1, 'anchor'], 2],
];

export const INTL_CUP = { id: 'CONT', name: 'Copa Continental Elite', short: 'CCE' };

export const STADIUMS = [
  { id: 0, name: 'Arena Elite', capacity: 62000, style: 'bowl', stand: '#1b2333', seat: '#20324f', roof: true, accent: '#c8ff2e' },
  { id: 1, name: 'Estádio Monumental do Vale', capacity: 48000, style: 'classic', stand: '#4a4f57', seat: '#8b1e2b', roof: false, accent: '#ffffff' },
  { id: 2, name: 'Kingsbridge Park', capacity: 38000, style: 'english', stand: '#2a2e35', seat: '#b3121c', roof: true, accent: '#ffd200' },
  { id: 3, name: 'Estadio Sierra Alta', capacity: 55000, style: 'steep', stand: '#3a3330', seat: '#1d4fa0', roof: true, accent: '#ff7a00' },
  { id: 4, name: 'Arena Aurora', capacity: 70000, style: 'futuristic', stand: '#12121c', seat: '#3c2a7a', roof: true, accent: '#2bd9ff' },
];

export const TIMES_OF_DAY = [
  { id: 'day', name: 'Tarde ensolarada' },
  { id: 'sunset', name: 'Pôr do sol' },
  { id: 'night', name: 'Noite' },
];

export const POSITIONS = ['GK', 'RB', 'CB', 'LB', 'CDM', 'CM', 'CAM', 'RM', 'LM', 'RW', 'LW', 'ST'];
export const POS_PT = { GK: 'GOL', RB: 'LD', CB: 'ZAG', LB: 'LE', CDM: 'VOL', CM: 'MC', CAM: 'MEI', RM: 'MD', LM: 'ME', RW: 'PD', LW: 'PE', ST: 'ATA' };
export const POS_GROUP = { GK: 'GK', RB: 'DEF', CB: 'DEF', LB: 'DEF', CDM: 'MID', CM: 'MID', CAM: 'MID', RM: 'MID', LM: 'MID', RW: 'FWD', LW: 'FWD', ST: 'FWD' };

const OVR_W = {
  ST: { sho: 0.42, pac: 0.2, dri: 0.18, phy: 0.12, pas: 0.08 },
  LW: { pac: 0.3, dri: 0.32, pas: 0.16, sho: 0.18, phy: 0.04 },
  RW: { pac: 0.3, dri: 0.32, pas: 0.16, sho: 0.18, phy: 0.04 },
  LM: { pac: 0.28, dri: 0.26, pas: 0.26, sho: 0.1, phy: 0.05, def: 0.05 },
  RM: { pac: 0.28, dri: 0.26, pas: 0.26, sho: 0.1, phy: 0.05, def: 0.05 },
  CAM: { pas: 0.36, dri: 0.3, sho: 0.2, pac: 0.09, phy: 0.05 },
  CM: { pas: 0.36, dri: 0.2, def: 0.18, phy: 0.14, sho: 0.12 },
  CDM: { def: 0.4, pas: 0.25, phy: 0.25, dri: 0.1 },
  LB: { def: 0.36, pac: 0.3, pas: 0.16, phy: 0.12, dri: 0.06 },
  RB: { def: 0.36, pac: 0.3, pas: 0.16, phy: 0.12, dri: 0.06 },
  CB: { def: 0.56, phy: 0.3, pas: 0.09, pac: 0.05 },
};

// Perfil de atributos por posição (desvio relativo ao overall)
const PROFILE = {
  GK: { pac: -25, sho: -45, pas: -18, dri: -30, def: -30, phy: -8 },
  CB: { pac: -10, sho: -35, pas: -10, dri: -18, def: 4, phy: 3 },
  LB: { pac: 4, sho: -28, pas: -4, dri: -6, def: 0, phy: -4 },
  RB: { pac: 4, sho: -28, pas: -4, dri: -6, def: 0, phy: -4 },
  CDM: { pac: -10, sho: -16, pas: 0, dri: -6, def: 2, phy: 2 },
  CM: { pac: -6, sho: -8, pas: 3, dri: 0, def: -8, phy: -4 },
  CAM: { pac: -2, sho: 0, pas: 4, dri: 4, def: -30, phy: -12 },
  LM: { pac: 4, sho: -8, pas: 0, dri: 2, def: -22, phy: -10 },
  RM: { pac: 4, sho: -8, pas: 0, dri: 2, def: -22, phy: -10 },
  LW: { pac: 5, sho: -2, pas: -4, dri: 4, def: -36, phy: -12 },
  RW: { pac: 5, sho: -2, pas: -4, dri: 4, def: -36, phy: -12 },
  ST: { pac: 2, sho: 4, pas: -10, dri: -2, def: -40, phy: 0 },
};

export function computeOvr(p) {
  if (p.pos === 'GK') return Math.round(p.attrs.gk);
  const w = OVR_W[p.pos];
  let s = 0, tw = 0;
  for (const k in w) { s += p.attrs[k] * w[k]; tw += w[k]; }
  return Math.round(s / tw);
}

export function playerValue(p) {
  const ageF = p.age < 21 ? 1.6 : p.age < 24 ? 1.35 : p.age < 28 ? 1.15 : p.age < 31 ? 0.9 : p.age < 33 ? 0.55 : 0.3;
  const potF = 1 + Math.max(0, (p.pot || p.ovr) - p.ovr) * 0.03;
  const v = 1e6 * Math.exp((p.ovr - 60) / 7.5) * ageF * potF;
  return Math.round(v / 50000) * 50000;
}

export function playerWage(p) { return Math.round(playerValue(p) * 0.0019 / 500) * 500 + 2000; }

const SQUAD_TEMPLATE = ['GK', 'GK', 'CB', 'CB', 'CB', 'LB', 'RB', 'LB', 'CDM', 'CM', 'CM', 'CAM', 'LM', 'RM', 'CDM', 'ST', 'ST', 'LW', 'RW', 'CB', 'CM', 'ST'];

function natMixFor(nation, rng) {
  const r = rng();
  const foreign = { BRA: ['ARG', 'URU', 'COL', 'POR'], ENG: ['FRA', 'NGA', 'SEN', 'NED', 'ESP', 'BRA', 'GER'], ESP: ['ARG', 'BRA', 'POR', 'FRA', 'URU', 'COL', 'JPN'], GER: ['NED', 'FRA', 'JPN', 'NGA'], FRA: ['SEN', 'NGA', 'BRA', 'POR'], ITA: ['ARG', 'BRA', 'FRA', 'NED'], NED: ['BRA', 'NGA', 'GER', 'JPN'] };
  if (r < 0.68) return nation;
  return rng.pick(foreign[nation] || ['BRA']);
}

export function generatePlayer(rng, { pos, ovr, age, nat, clubId, id }) {
  const name = randomName(nat, rng);
  const prof = PROFILE[pos];
  const attrs = {};
  for (const k of ['pac', 'sho', 'pas', 'dri', 'def', 'phy']) {
    attrs[k] = clamp(Math.round(ovr + prof[k] + rng.gauss() * 4.5), 20, 97);
  }
  attrs.gk = pos === 'GK' ? clamp(Math.round(ovr + rng.gauss() * 1.5), 30, 96) : clamp(Math.round(18 + rng() * 14), 10, 40);
  const p = {
    id, first: name.first, last: name.last, nat, pos, age, attrs, clubId,
    foot: rng() < 0.75 ? 'D' : 'E',
    look: {
      skin: rng.pick(NATIONS[nat]?.skin || [1, 2, 3]),
      hairStyle: rng.int(0, 7),
      hair: rng.pick(NATIONS[nat]?.hair || [0, 1]),
      height: clamp(+(pos === 'GK' || pos === 'CB' ? 1.86 + rng.gauss() * 0.04 : 1.79 + rng.gauss() * 0.055).toFixed(2), 1.64, 1.99),
      build: clamp(+(rng.gauss() * 0.45 + (pos === 'CB' || pos === 'ST' ? 0.25 : 0)).toFixed(2), -1, 1),
    },
    contract: rng.int(1, 5),
    morale: 70,
    form: 0,
  };
  if (p.look.skin >= 5 && rng() < 0.4) p.look.hairStyle = rng.pick([2, 6, 1]);
  // força o overall final para perto do desejado
  p.ovr = computeOvr(p);
  const delta = ovr - p.ovr;
  if (pos !== 'GK') for (const k of Object.keys(OVR_W[pos])) attrs[k] = clamp(attrs[k] + delta, 20, 98);
  p.ovr = computeOvr(p);
  p.pot = clamp(p.ovr + Math.max(0, Math.round((27 - age) * (1.2 + rng() * 1.6))), p.ovr, 95);
  p.value = playerValue(p);
  p.wage = playerWage(p);
  p.name = `${p.first[0]}. ${p.last}`;
  return p;
}

function makeClub(def, leagueId, nation, rng, stadiumStyle) {
  const [id, name, city, rep, home, away, crest, stad] = def;
  const kit = (k) => ({ shirt: k[0], shirt2: k[1], pattern: k[2], shorts: k[3], socks: k[4] });
  const gkColors = ['#1fd17a', '#ff8a00', '#e6ff00', '#7d3cff', '#00b3ff', '#ff3d8b'];
  const gk = rng.pick(gkColors.filter((c) => c !== home[0]));
  return {
    id, name, city, league: leagueId, nation, rep,
    short: id.slice(0, 3),
    kits: {
      home: kit(home),
      away: kit(away),
      gk: { shirt: gk, shirt2: '#111111', pattern: 0, shorts: '#111111', socks: gk },
    },
    crest: { shape: crest[0], icon: crest[1], c1: home[0], c2: home[1] === home[0] ? away[0] : home[1] },
    stadium: {
      style: stadiumStyle ?? stad,
      name: STADIUM_NAMES[hashStr(id) % STADIUM_NAMES.length].replace('%', city),
      capacity: 18000 + Math.round((rep - 60) * 1800 + rng() * 8000),
    },
    budget: Math.round(Math.exp((rep - 60) / 9) * 3e6 / 1e5) * 1e5,
    squad: [],
    formation: rng.pick(['4-3-3', '4-4-2', '4-2-3-1', '4-3-3', '4-1-2-1-2', '3-5-2']),
  };
}

const STADIUM_NAMES = ['Estádio %', 'Arena %', '% Stadium', 'Parque %', 'Estádio Municipal de %', '% Arena', 'Campo de %'];

function buildSquad(world, club, rng) {
  const ids = [];
  SQUAD_TEMPLATE.forEach((pos, i) => {
    const star = i < 11 ? 1 : 0;
    const age = clamp(Math.round(26 + rng.gauss() * 4.2), 17, 37);
    const ovr = clamp(Math.round(club.rep - 6 + star * 3 + rng.gauss() * 3.5 - (i >= 15 ? 3 : 0)), 48, 92);
    const nat = natMixFor(club.nation, rng);
    const pid = `${club.id}-${i}`;
    const p = generatePlayer(rng, { pos, ovr, age, nat, clubId: club.id, id: pid });
    world.players[pid] = p;
    ids.push(pid);
  });
  club.squad = ids;
  assignNumbers(world, club);
}

export function assignNumbers(world, club) {
  const used = new Set();
  const pref = { GK: [1, 12, 23], CB: [4, 3, 5, 15, 13], LB: [6, 16, 22], RB: [2, 22, 24], CDM: [5, 8, 14], CM: [8, 6, 16, 18], CAM: [10, 20], LM: [11, 17], RM: [7, 19], LW: [11, 7, 17], RW: [7, 11, 19], ST: [9, 19, 21, 99] };
  for (const pid of club.squad) {
    const p = world.players[pid];
    if (p.number && !used.has(p.number)) { used.add(p.number); continue; }
    let n = (pref[p.pos] || []).find((x) => !used.has(x));
    if (!n) { n = 2; while (used.has(n)) n++; }
    p.number = n;
    used.add(n);
  }
}

let cachedWorld = null;

/** Mundo base (imutável) — usado por partidas rápidas e como semente de carreiras. */
export function getWorld() {
  if (cachedWorld) return cachedWorld;
  cachedWorld = buildWorld(20270);
  cachedWorld.originalKits = {};
  for (const c of Object.values(cachedWorld.clubs)) cachedWorld.originalKits[c.id] = JSON.parse(JSON.stringify(c.kits));
  applyCustomKits(cachedWorld);
  return cachedWorld;
}

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const world = { clubs: {}, players: {}, leagues: [], guests: [], seed };
  for (const [lid, L] of Object.entries(CLUB_DEFS)) {
    const league = { id: lid, name: L.name, cup: L.cup, nation: L.nation, short: L.short, clubs: [] };
    for (const def of L.clubs) {
      const c = makeClub(def, lid, L.nation, rng);
      world.clubs[c.id] = c;
      league.clubs.push(c.id);
      buildSquad(world, c, rng);
    }
    world.leagues.push(league);
  }
  for (const g of GUEST_CLUBS) {
    const [id, name, city, nat, rep, home, away, crest, stad] = g;
    const c = makeClub([id, name, city, rep, home, away, crest, stad], 'INT', nat, rng);
    world.clubs[c.id] = c;
    world.guests.push(c.id);
    buildSquad(world, c, rng);
  }
  return world;
}

export function applyCustomKits(world) {
  const custom = load('customKits', {});
  for (const [cid, kits] of Object.entries(custom)) {
    if (world.clubs[cid]) Object.assign(world.clubs[cid].kits, kits);
  }
}

export function refreshWorldCustomization() {
  if (cachedWorld) applyCustomKits(cachedWorld);
}

// ---------------- Formações e escalação ---------------------------------------
// coordenadas no referencial do time: x 0 = própria linha de fundo, 1 = linha adversária;
// z: -1 = lado esquerdo, +1 = lado direito (olhando para o ataque)
export const FORMATIONS = {
  '4-4-2': [['GK', 0.02, 0], ['RB', 0.22, 0.72], ['CB', 0.18, 0.24], ['CB', 0.18, -0.24], ['LB', 0.22, -0.72], ['RM', 0.42, 0.7], ['CM', 0.38, 0.2], ['CM', 0.38, -0.2], ['LM', 0.42, -0.7], ['ST', 0.6, 0.16], ['ST', 0.6, -0.16]],
  '4-3-3': [['GK', 0.02, 0], ['RB', 0.22, 0.72], ['CB', 0.18, 0.24], ['CB', 0.18, -0.24], ['LB', 0.22, -0.72], ['CDM', 0.32, 0], ['CM', 0.42, 0.34], ['CM', 0.42, -0.34], ['RW', 0.6, 0.68], ['ST', 0.64, 0], ['LW', 0.6, -0.68]],
  '4-2-3-1': [['GK', 0.02, 0], ['RB', 0.22, 0.72], ['CB', 0.18, 0.24], ['CB', 0.18, -0.24], ['LB', 0.22, -0.72], ['CDM', 0.32, 0.2], ['CDM', 0.32, -0.2], ['RM', 0.5, 0.66], ['CAM', 0.5, 0], ['LM', 0.5, -0.66], ['ST', 0.64, 0]],
  '4-1-2-1-2': [['GK', 0.02, 0], ['RB', 0.22, 0.72], ['CB', 0.18, 0.24], ['CB', 0.18, -0.24], ['LB', 0.22, -0.72], ['CDM', 0.3, 0], ['CM', 0.4, 0.4], ['CM', 0.4, -0.4], ['CAM', 0.5, 0], ['ST', 0.63, 0.18], ['ST', 0.63, -0.18]],
  '3-5-2': [['GK', 0.02, 0], ['CB', 0.19, 0.4], ['CB', 0.17, 0], ['CB', 0.19, -0.4], ['RM', 0.4, 0.78], ['CDM', 0.33, 0], ['CM', 0.42, 0.3], ['CM', 0.42, -0.3], ['LM', 0.4, -0.78], ['ST', 0.62, 0.16], ['ST', 0.62, -0.16]],
  '5-3-2': [['GK', 0.02, 0], ['RB', 0.24, 0.8], ['CB', 0.18, 0.38], ['CB', 0.16, 0], ['CB', 0.18, -0.38], ['LB', 0.24, -0.8], ['CM', 0.38, 0.34], ['CDM', 0.34, 0], ['CM', 0.38, -0.34], ['ST', 0.6, 0.16], ['ST', 0.6, -0.16]],
};

const POS_COMPAT = {
  GK: ['GK'], CB: ['CB', 'CDM', 'RB', 'LB'], RB: ['RB', 'RM', 'CB', 'LB', 'RW'], LB: ['LB', 'LM', 'CB', 'RB', 'LW'],
  CDM: ['CDM', 'CM', 'CB'], CM: ['CM', 'CDM', 'CAM', 'RM', 'LM'], CAM: ['CAM', 'CM', 'ST', 'LW', 'RW'],
  RM: ['RM', 'RW', 'CM', 'RB', 'LM'], LM: ['LM', 'LW', 'CM', 'LB', 'RM'], RW: ['RW', 'RM', 'LW', 'ST', 'CAM'],
  LW: ['LW', 'LM', 'RW', 'ST', 'CAM'], ST: ['ST', 'CAM', 'LW', 'RW'],
};

export function positionFit(player, slotPos) {
  if (player.pos === slotPos) return 1;
  const comp = POS_COMPAT[slotPos] || [];
  const i = comp.indexOf(player.pos);
  if (slotPos === 'GK' || player.pos === 'GK') return 0.35;
  return i < 0 ? 0.75 : 1 - i * 0.05;
}

export function effectiveRating(player, slotPos) {
  return player.ovr * positionFit(player, slotPos) - (player.injured ? 50 : 0);
}

/** Escolhe automaticamente os 11 titulares para uma formação. */
export function autoLineup(world, club, formation = club.formation) {
  const slots = FORMATIONS[formation] || FORMATIONS['4-4-2'];
  const avail = club.squad.map((id) => world.players[id]).filter((p) => p && !p.injured && !p.suspended);
  const used = new Set();
  const lineup = new Array(slots.length).fill(null);
  // ordem de preenchimento: GK primeiro, depois posições mais específicas
  const order = slots.map((s, i) => i).sort((a, b) => (slots[a][0] === 'GK' ? -1 : slots[b][0] === 'GK' ? 1 : 0));
  for (const i of order) {
    let best = null, bv = -1e9;
    for (const p of avail) {
      if (used.has(p.id)) continue;
      const v = effectiveRating(p, slots[i][0]);
      if (v > bv) { bv = v; best = p; }
    }
    if (best) { lineup[i] = best.id; used.add(best.id); }
  }
  const bench = avail.filter((p) => !used.has(p.id)).sort((a, b) => b.ovr - a.ovr).slice(0, 9).map((p) => p.id);
  return { formation, starters: lineup, bench };
}

/** Força por setor (0-100) a partir de uma escalação. */
export function teamStrength(world, club, lineup = null) {
  lineup = lineup || autoLineup(world, club);
  const slots = FORMATIONS[lineup.formation] || FORMATIONS['4-4-2'];
  const groups = { GK: [], DEF: [], MID: [], FWD: [] };
  lineup.starters.forEach((pid, i) => {
    const p = world.players[pid];
    if (!p) return;
    groups[POS_GROUP[slots[i][0]]].push(effectiveRating(p, slots[i][0]));
  });
  const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 40);
  const res = { gk: Math.round(avg(groups.GK)), def: Math.round(avg(groups.DEF)), mid: Math.round(avg(groups.MID)), att: Math.round(avg(groups.FWD)) };
  res.ovr = Math.round(res.gk * 0.1 + res.def * 0.3 + res.mid * 0.3 + res.att * 0.3);
  return res;
}

export function clubList(world) { return Object.values(world.clubs); }
export function leagueOf(world, clubId) { return world.leagues.find((l) => l.clubs.includes(clubId)); }

/** Cores do uniforme para jogo, escolhendo o reserva se houver conflito de cores. */
export function pickKits(homeClub, awayClub, homeChoice = 'home', awayChoice = 'auto') {
  const hk = homeClub.kits[homeChoice] || homeClub.kits.home;
  let ak = awayClub.kits[awayChoice === 'auto' ? 'home' : awayChoice] || awayClub.kits.home;
  if (awayChoice === 'auto') {
    const d = colorDist(hk.shirt, ak.shirt);
    const d2 = colorDist(hk.shirt, awayClub.kits.away.shirt);
    if (d < 0.32 && d2 > d) ak = awayClub.kits.away;
  }
  return { home: hk, away: ak };
}

function colorDist(a, b) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = ((pa >> 16) & 255) - ((pb >> 16) & 255), g = ((pa >> 8) & 255) - ((pb >> 8) & 255), bl = (pa & 255) - (pb & 255);
  return Math.sqrt(r * r + g * g + bl * bl) / 441;
}
