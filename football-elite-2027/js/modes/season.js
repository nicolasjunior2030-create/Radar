// Temporada: cria liga + copa nacional + Copa Continental (se classificado),
// monta o calendário intercalado e avança rodada a rodada.
import * as C from './competition.js';
import { simulateMatch } from './sim.js';
import { autoLineup, computeOvr, playerValue, playerWage, assignNumbers, generatePlayer, POS_GROUP } from '../data/database.js';
import { makeRng, clamp } from '../core/util.js';
import { INTL_CUP } from '../data/database.js';

/** Cópia profunda e independente do mundo (para carreiras salvas). */
export function cloneWorld(world) {
  return JSON.parse(JSON.stringify({ clubs: world.clubs, players: world.players, leagues: world.leagues, guests: world.guests, seed: world.seed }));
}

export function createSeason(world, clubId, year, prev = null) {
  const club = world.clubs[clubId];
  const league = world.leagues.find((l) => l.clubs.includes(clubId));
  const comps = {};
  comps.league = C.createLeague('league', league.name, league.clubs, { short: league.short });
  comps.cup = C.createCup('cup', league.cup, league.clubs);
  // classificados para a Copa Continental: 4 melhores de cada liga (temporada anterior ou reputação)
  const qualified = [];
  for (const L of world.leagues) {
    const order = prev?.standings?.[L.id] || [...L.clubs].sort((a, b) => world.clubs[b].rep - world.clubs[a].rep);
    qualified.push(...order.slice(0, 4));
  }
  qualified.push(...world.guests);
  if (qualified.includes(clubId) || true) comps.cont = C.createGroupsCup('cont', INTL_CUP.name, qualified, { short: INTL_CUP.short });
  // calendário: após cada rodada da liga, encaixa copa/continental
  const schedule = [];
  const L = comps.league.rounds.length;
  const cupAfter = new Set([2, 6, 10, 14]);
  const contAfter = [1, 3, 5, 7, 9, 11, 13, 15, 17];
  for (let r = 0; r < L; r++) {
    schedule.push({ comp: 'league' });
    if (cupAfter.has(r)) schedule.push({ comp: 'cup' });
    if (contAfter.includes(r)) schedule.push({ comp: 'cont' });
  }
  return { year, comps, schedule, idx: 0, clubId, qualifiedCont: qualified.includes(clubId) };
}

/** Passo atual do calendário (pulando competições já encerradas). */
export function currentStep(season) {
  while (season.idx < season.schedule.length) {
    const st = season.schedule[season.idx];
    const comp = season.comps[st.comp];
    if (comp && !comp.finished && C.currentFixtures(comp).length) return { ...st, compObj: comp };
    season.idx++;
  }
  return null;
}

/** Jogo do clube no passo atual (ou null se o clube não joga nesta rodada). */
export function myMatch(season, clubId) {
  const st = currentStep(season);
  if (!st) return null;
  const fx = C.myFixture(st.compObj, clubId);
  if (!fx) return null;
  return { ...fx, comp: st.comp, compObj: st.compObj };
}

/**
 * Conclui o passo atual. myResult: resultado do jogo do clube (3D ou simulado).
 * lineupFor(clubId) opcional para escalações personalizadas.
 */
export function completeStep(world, season, clubId, myResult = null, lineupFor = null) {
  const st = currentStep(season);
  if (!st) return null;
  const comp = st.compObj;
  const mine = C.myFixture(comp, clubId);
  if (mine && myResult) C.applyResult(comp, mine.ref, myResult);
  const others = C.simulateRound(world, comp, mine ? clubId : null, lineupFor ? (fx) => ({ home: lineupFor(fx.h), away: lineupFor(fx.a) }) : null);
  // se o clube tinha jogo e nenhum resultado foi passado, simula também
  if (mine && !myResult) {
    const res = simulateMatch(world, world.clubs[mine.h], world.clubs[mine.a], { knockout: !!mine.knockout, lineups: lineupFor ? { home: lineupFor(mine.h), away: lineupFor(mine.a) } : {} });
    C.applyResult(comp, mine.ref, res);
    others.push({ fx: mine, res, mine: true });
  }
  C.advance(comp);
  season.idx++;
  // aplica estatísticas acumuladas aos jogadores (gols/assistências na temporada)
  for (const { res } of others) applyPlayerStats(world, res);
  if (mine && myResult) applyPlayerStats(world, myResult);
  return { comp: st.comp, compObj: comp, results: others };
}

export function applyPlayerStats(world, res) {
  for (const [pid, st] of Object.entries(res.players || {})) {
    const p = world.players[pid];
    if (!p) continue;
    p.season = p.season || { apps: 0, goals: 0, assists: 0, ratingSum: 0 };
    p.season.apps++;
    p.season.goals += st.goals || 0;
    p.season.assists += st.assists || 0;
    p.season.ratingSum += st.rating || 6;
    p.form = clamp((p.form || 0) * 0.7 + ((st.rating || 6) - 6.5) * 0.3, -2, 2);
  }
}

export function seasonFinished(season) { return !currentStep(season); }

export function finalStandings(world, season) {
  const out = {};
  for (const L of world.leagues) {
    if (season.comps.league.clubs.includes(L.clubs[0])) out[L.id] = C.standings(season.comps.league.clubs, season.comps.league.rounds).map((r) => r.id);
    else {
      // outras ligas: simuladas rapidamente para definir classificação
      const lg = C.createLeague('x', L.name, L.clubs);
      let n = 0;
      while (!lg.finished && n++ < 60) { C.simulateRound(world, lg); C.advance(lg); }
      out[L.id] = C.standings(lg.clubs, lg.rounds).map((r) => r.id);
    }
  }
  return out;
}

/** Evolução de fim de temporada: idade, desenvolvimento, aposentadoria, contratos e base. */
export function developPlayers(world, year, protectIds = []) {
  const rng = makeRng(year * 7919);
  const retired = [];
  for (const p of Object.values(world.players)) {
    if (protectIds.includes(p.id)) continue;
    p.age++;
    const avgR = p.season && p.season.apps ? p.season.ratingSum / p.season.apps : 6.4;
    let d;
    if (p.age <= 21) d = rng.int(1, 5);
    else if (p.age <= 25) d = rng.int(0, 3);
    else if (p.age <= 29) d = rng.int(-1, 2);
    else if (p.age <= 32) d = rng.int(-3, 0);
    else d = rng.int(-5, -1);
    if (p.ovr + d > p.pot) d = Math.max(0, p.pot - p.ovr);
    d += avgR > 7.2 ? 1 : avgR < 6.0 ? -1 : 0;
    for (const k of Object.keys(p.attrs)) if (k !== 'gk' || p.pos === 'GK') p.attrs[k] = clamp(p.attrs[k] + d + (k === 'pac' && p.age > 30 ? -1 : 0), 20, 98);
    p.ovr = computeOvr(p);
    p.value = playerValue(p);
    p.wage = Math.max(p.wage, playerWage(p) * 0.8);
    p.contract = Math.max(0, (p.contract || 1) - 1);
    p.season = { apps: 0, goals: 0, assists: 0, ratingSum: 0 };
    p.injured = 0;
    p.suspended = 0;
    if (p.age >= 35 && rng() < 0.55 || p.age >= 38) retired.push(p);
  }
  // aposentados saem; contratos vencidos renovam automaticamente nos clubes da IA
  for (const p of retired) {
    const club = world.clubs[p.clubId];
    if (club) club.squad = club.squad.filter((id) => id !== p.id);
    delete world.players[p.id];
  }
  // reposição com jovens da base
  for (const club of Object.values(world.clubs)) {
    const need = Math.max(0, 22 - club.squad.length);
    for (let i = 0; i < need; i++) {
      const counts = {};
      for (const id of club.squad) { const pp = world.players[id]; if (pp) counts[POS_GROUP[pp.pos]] = (counts[POS_GROUP[pp.pos]] || 0) + 1; }
      const pos = (counts.GK || 0) < 2 ? 'GK' : (counts.DEF || 0) < 7 ? rng.pick(['CB', 'LB', 'RB', 'CB']) : (counts.MID || 0) < 7 ? rng.pick(['CM', 'CDM', 'CAM', 'LM', 'RM']) : rng.pick(['ST', 'LW', 'RW']);
      const id = `${club.id}-y${year}-${i}`;
      const np = generatePlayer(rng, { pos, ovr: clamp(Math.round(club.rep - 14 + rng.gauss() * 4), 45, 80), age: rng.int(17, 19), nat: club.nation, clubId: club.id, id });
      np.pot = clamp(np.ovr + rng.int(8, 22), np.ovr, 94);
      np.value = playerValue(np);
      world.players[id] = np;
      club.squad.push(id);
    }
    assignNumbers(world, club);
  }
  return retired;
}
