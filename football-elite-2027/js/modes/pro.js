// Lógica do Modo Jogador: atleta criado pelo usuário, evolução por XP,
// propostas de clubes, transferências e carreira ao longo das temporadas.
import { clamp, pick, money } from '../core/util.js';
import { load, save } from '../core/storage.js';
import { autoLineup, computeOvr, playerValue, playerWage, assignNumbers, positionFit, FORMATIONS, POS_PT } from '../data/database.js';
import { cloneWorld, createSeason, myMatch, completeStep, finalStandings, developPlayers, seasonFinished } from './season.js';
import * as C from './competition.js';

export const PRO_ID = 'PRO';
export const PRO_POSITIONS = ['ST', 'LW', 'RW', 'CAM', 'CM', 'CDM', 'LM', 'RM', 'CB', 'LB', 'RB'];

const BASE = {
  ST: { pac: 68, sho: 66, pas: 52, dri: 62, def: 28, phy: 60 }, LW: { pac: 72, sho: 60, pas: 56, dri: 66, def: 28, phy: 52 },
  RW: { pac: 72, sho: 60, pas: 56, dri: 66, def: 28, phy: 52 }, CAM: { pac: 64, sho: 60, pas: 66, dri: 66, def: 34, phy: 50 },
  CM: { pac: 60, sho: 56, pas: 65, dri: 60, def: 52, phy: 58 }, CDM: { pac: 56, sho: 46, pas: 60, dri: 54, def: 64, phy: 64 },
  LM: { pac: 70, sho: 54, pas: 60, dri: 64, def: 40, phy: 54 }, RM: { pac: 70, sho: 54, pas: 60, dri: 64, def: 40, phy: 54 },
  CB: { pac: 56, sho: 30, pas: 50, dri: 44, def: 66, phy: 68 }, LB: { pac: 68, sho: 38, pas: 56, dri: 56, def: 62, phy: 58 },
  RB: { pac: 68, sho: 38, pas: 56, dri: 56, def: 62, phy: 58 },
};

export function newPro(baseWorld, opts, clubId) {
  const world = cloneWorld(baseWorld);
  const club = world.clubs[clubId];
  const attrs = { ...BASE[opts.pos], gk: 20 };
  // físico influencia atributos iniciais
  attrs.phy = clamp(attrs.phy + Math.round(opts.build * 6), 30, 90);
  attrs.pac = clamp(attrs.pac - Math.round(opts.build * 3) + Math.round((1.8 - opts.height) * 20), 30, 90);
  const p = {
    id: PRO_ID, first: opts.first, last: opts.last, name: `${opts.first[0]}. ${opts.last}`, nat: opts.nat, pos: opts.pos, age: 18,
    attrs, clubId, foot: opts.foot, contract: 3, morale: 80, form: 0, number: opts.number,
    look: { skin: opts.skin, hairStyle: opts.hairStyle, hair: opts.hair, height: opts.height, build: opts.build, boots: opts.boots, boots2: opts.boots2 },
  };
  p.ovr = computeOvr(p);
  p.pot = 92;
  p.value = playerValue(p);
  p.wage = Math.max(3000, playerWage(p));
  // número escolhido: quem usava troca
  for (const id of club.squad) if (world.players[id].number === opts.number) world.players[id].number = null;
  world.players[PRO_ID] = p;
  club.squad.push(PRO_ID);
  assignNumbers(world, club);
  p.number = opts.number;
  const s = {
    version: 1, proId: PRO_ID, world, clubId, clubName: club.name, year: 2027, xp: 0, points: 3, totalXp: 0,
    season: createSeason(world, clubId, 2027), news: [], trophies: [], history: [], offers: [], pendingMove: null, results: [], awards: [],
  };
  addNews(s, 'Começa a jornada!', `${p.first} ${p.last} assina o primeiro contrato profissional com o ${club.name}.`);
  syncSummary(s);
  return s;
}

export function loadPro() { return load('pro'); }
export function savePro(s) { syncSummary(s); return save('pro', s); }

function syncSummary(s) {
  const p = s.world.players[PRO_ID];
  s.name = `${p.first} ${p.last}`;
  s.ovr = p.ovr;
  s.clubName = s.world.clubs[s.clubId]?.name;
}

export function addNews(s, title, text) {
  s.news.unshift({ title, text, year: s.year });
  s.news = s.news.slice(0, 40);
}

export function proPlayer(s) { return s.world.players[PRO_ID]; }

/** Escalação do clube garantindo o jogador do usuário entre os titulares. */
export function lineupWithPro(world, club) {
  const lu = autoLineup(world, club);
  if (lu.starters.includes(PRO_ID)) return lu;
  const slots = FORMATIONS[lu.formation];
  const p = world.players[PRO_ID];
  let best = -1, bv = -1;
  slots.forEach((sl, i) => { if (sl[0] === 'GK') return; const v = positionFit(p, sl[0]); if (v > bv) { bv = v; best = i; } });
  const out = lu.starters[best];
  lu.starters[best] = PRO_ID;
  lu.bench = [out, ...lu.bench.filter((id) => id !== PRO_ID)].slice(0, 9);
  return lu;
}

export function lineupFor(s) {
  return (cid) => (cid === s.clubId ? lineupWithPro(s.world, s.world.clubs[cid]) : autoLineup(s.world, s.world.clubs[cid]));
}

export function nextFixture(s) { return myMatch(s.season, s.clubId); }

export function playStep(s, myResult = null) {
  const fx = nextFixture(s);
  const out = completeStep(s.world, s.season, s.clubId, myResult, lineupFor(s));
  if (!out) return null;
  let perf = null;
  if (fx) {
    const res = myResult || out.results.find((r) => r.mine)?.res;
    const st = res?.players?.[PRO_ID];
    if (st) {
      perf = { rating: st.rating, goals: st.goals || 0, assists: st.assists || 0 };
      const xp = Math.round(st.rating * 70 + perf.goals * 140 + perf.assists * 90);
      gainXp(s, xp);
      perf.xp = xp;
      const ref = fx.ref;
      const h = 'h' in ref ? ref.h : ref.a, a = 'h' in ref ? ref.a : ref.b;
      const hg = 'h' in ref ? ref.hg : ref.ag, ag = 'h' in ref ? ref.ag : ref.bg;
      s.results.push({ h, a, hg, ag, rating: st.rating, goals: perf.goals, assists: perf.assists, comp: out.compObj.name, year: s.year });
      if (perf.goals >= 2) addNews(s, perf.goals >= 3 ? 'HAT-TRICK!' : 'Dois gols!', `${proPlayer(s).name} marcou ${perf.goals} vezes contra o ${s.world.clubs[h === s.clubId ? a : h].name}. Nota ${st.rating.toFixed(1)}.`);
      else if (st.rating >= 8) addNews(s, 'Atuação de gala', `Nota ${st.rating.toFixed(1)}! A imprensa elogia o desempenho de ${proPlayer(s).name}.`);
    }
  }
  // propostas a cada 8 rodadas para quem está bem
  if (s.season.idx % 8 === 0) maybeOffers(s);
  if (seasonFinished(s.season)) s.seasonOver = true;
  return { out, perf };
}

export function gainXp(s, xp) {
  s.xp += xp; s.totalXp += xp;
  while (s.xp >= 600) { s.xp -= 600; s.points++; }
}

export function upgradeCost(v) { return v >= 85 ? 3 : v >= 75 ? 2 : 1; }

export function upgrade(s, key) {
  const p = proPlayer(s);
  const cost = upgradeCost(p.attrs[key]);
  if (s.points < cost || p.attrs[key] >= 99) return false;
  s.points -= cost;
  p.attrs[key]++;
  p.ovr = computeOvr(p);
  p.value = playerValue(p);
  return true;
}

function seasonAvg(p) { return p.season && p.season.apps ? p.season.ratingSum / p.season.apps : 6.4; }

function maybeOffers(s) {
  const p = proPlayer(s);
  const avg = seasonAvg(p);
  if (avg < 6.8 || s.pendingMove) return;
  const cur = s.world.clubs[s.clubId].rep;
  const cands = Object.values(s.world.clubs).filter((c) => c.id !== s.clubId && c.rep >= cur - 1 && c.rep <= Math.max(cur + 10, p.ovr + 6) && !s.offers.some((o) => o.club === c.id));
  if (!cands.length) return;
  const n = avg > 7.6 ? 2 : 1;
  for (let i = 0; i < n && cands.length; i++) {
    const c = cands.splice(Math.floor(Math.random() * cands.length), 1)[0];
    const wage = Math.round(Math.max(p.wage * 1.4, playerWage(p) * 1.2) / 500) * 500;
    s.offers.push({ club: c.id, wage, years: 3 + Math.floor(Math.random() * 2) });
    addNews(s, 'Proposta!', `${c.name} quer contratar ${p.name}: ${money(wage)}/semana.`);
  }
}

export function acceptOffer(s, offer) {
  s.pendingMove = offer;
  s.offers = [];
  addNews(s, 'Pré-contrato assinado', `${proPlayer(s).name} se transfere para o ${s.world.clubs[offer.club].name} ao fim da temporada.`);
}

export function endSeason(s) {
  const w = s.world, se = s.season, p = proPlayer(s);
  const titles = [];
  for (const comp of Object.values(se.comps)) if (comp.winner === s.clubId) titles.push(comp.name);
  for (const tt of titles) s.trophies.push({ name: tt, year: s.year });
  const lg = se.comps.league;
  const pos = C.standings(lg.clubs, lg.rounds).findIndex((r) => r.id === s.clubId) + 1;
  const top = C.topList(lg.stats.goals, w, 1)[0];
  const awards = [];
  if (top && top.pid === PRO_ID) awards.push('Artilheiro da liga');
  const best = C.bestPlayer(lg, w, 6);
  if (best && best.p.id === PRO_ID) awards.push('Melhor jogador da liga');
  const st = p.season || { apps: 0, goals: 0, assists: 0, ratingSum: 0 };
  if (st.apps >= 10 && st.ratingSum / st.apps >= 7.2 && p.age <= 21) awards.push('Revelação do ano');
  for (const a of awards) s.awards.push({ name: a, year: s.year });
  s.history.push({ year: s.year, club: w.clubs[s.clubId].name, apps: st.apps, goals: st.goals, assists: st.assists, avg: st.apps ? (st.ratingSum / st.apps).toFixed(2) : '—', pos, titles, awards, ovr: p.ovr });
  const summary = { year: s.year, titles, awards, pos, stats: { ...st }, ovr: p.ovr };
  // evolução natural do atleta (jovem cresce)
  const growth = p.age < 22 ? 3 : p.age < 27 ? 1 : p.age < 31 ? 0 : -2;
  for (const k of ['pac', 'sho', 'pas', 'dri', 'def', 'phy']) p.attrs[k] = clamp(p.attrs[k] + growth - (k === 'pac' && p.age > 30 ? 1 : 0), 20, 99);
  p.age++;
  p.ovr = computeOvr(p);
  p.value = playerValue(p);
  const prev = { standings: finalStandings(w, se) };
  developPlayers(w, s.year, [PRO_ID]);
  p.season = { apps: 0, goals: 0, assists: 0, ratingSum: 0 };
  // transferência combinada
  if (s.pendingMove) {
    const old = w.clubs[s.clubId], nw = w.clubs[s.pendingMove.club];
    old.squad = old.squad.filter((id) => id !== PRO_ID);
    nw.squad.push(PRO_ID);
    p.clubId = nw.id; p.wage = s.pendingMove.wage; p.contract = s.pendingMove.years;
    const keep = p.number;
    for (const id of nw.squad) if (id !== PRO_ID && w.players[id].number === keep) w.players[id].number = null;
    assignNumbers(w, nw); p.number = keep;
    s.clubId = nw.id;
    addNews(s, 'Novo clube', `${p.name} é apresentado oficialmente pelo ${nw.name}!`);
    s.pendingMove = null;
  } else {
    p.contract = Math.max(1, p.contract - 1);
  }
  s.year++;
  s.season = createSeason(w, s.clubId, s.year, prev);
  s.seasonOver = false;
  s.offers = [];
  addNews(s, `Temporada ${s.year}`, 'Nova temporada começando. Hora de mostrar serviço!');
  return summary;
}

export function objectiveText(s) {
  const p = proPlayer(s);
  const g = { ST: 15, LW: 10, RW: 10, CAM: 8, CM: 4, LM: 6, RM: 6, CDM: 2, CB: 1, LB: 1, RB: 1 }[p.pos] || 3;
  return `Meta da temporada: ${g} gols ou nota média acima de 7.0`;
}
