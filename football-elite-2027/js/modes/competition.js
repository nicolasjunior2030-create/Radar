// Competições: liga (pontos corridos), copa (mata-mata), grupos + mata-mata.
// Estruturas 100% serializáveis (salvas no localStorage).
import { shuffle } from '../core/util.js';
import { simulateMatch, winnerOf } from './sim.js';

const ROUND_NAMES = { 2: 'Final', 4: 'Semifinal', 8: 'Quartas de final', 16: 'Oitavas de final', 32: '16-avos de final' };

/** Tabela de jogos ida e volta pelo método do círculo. */
export function roundRobin(ids, double = true) {
  const teams = [...ids];
  if (teams.length % 2) teams.push(null);
  const n = teams.length;
  const rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const fx = [];
    for (let i = 0; i < n / 2; i++) {
      const a = teams[i], b = teams[n - 1 - i];
      if (a && b) fx.push(r % 2 === 0 ? { h: a, a: b } : { h: b, a: a });
    }
    rounds.push(fx);
    teams.splice(1, 0, teams.pop());
  }
  if (double) {
    const second = rounds.map((r) => r.map((f) => ({ h: f.a, a: f.h })));
    rounds.push(...second);
  }
  return rounds.map((r) => r.map((f) => ({ ...f, played: false, hg: null, ag: null })));
}

export function createLeague(id, name, clubIds, { double = true, short = '' } = {}) {
  return { type: 'league', id, name, short, clubs: [...clubIds], rounds: roundRobin(clubIds, double), current: 0, stats: { goals: {}, assists: {}, ratings: {} }, finished: false };
}

export function createCup(id, name, clubIds, { short = '', seeded = false } = {}) {
  let ids = seeded ? [...clubIds] : shuffle([...clubIds]);
  let size = 1;
  while (size < ids.length) size *= 2;
  const byes = size - ids.length;
  // times com "bye" passam direto (os primeiros da lista)
  const first = [];
  const pairs = [];
  const direct = ids.slice(0, byes);
  const rest = ids.slice(byes);
  for (let i = 0; i < rest.length; i += 2) pairs.push({ a: rest[i], b: rest[i + 1], played: false });
  const cup = { type: 'cup', id, name, short, clubs: [...clubIds], rounds: [], current: 0, stats: { goals: {}, assists: {}, ratings: {} }, finished: false, winner: null };
  cup.rounds.push({ name: ROUND_NAMES[size] || `Fase de ${size}`, ties: pairs, byes: direct });
  return cup;
}

export function createGroupsCup(id, name, clubIds, { groups = 4, short = '' } = {}) {
  const ids = shuffle([...clubIds]);
  const per = Math.ceil(ids.length / groups);
  const gs = [];
  for (let g = 0; g < groups; g++) {
    const cl = ids.slice(g * per, (g + 1) * per);
    gs.push({ name: `Grupo ${String.fromCharCode(65 + g)}`, clubs: cl, rounds: roundRobin(cl, true) });
  }
  return { type: 'groups', id, name, short, clubs: [...clubIds], groups: gs, phase: 'groups', current: 0, ko: null, stats: { goals: {}, assists: {}, ratings: {} }, finished: false, winner: null };
}

// ---------------------------------------------------------------- consultas
export function standings(clubs, rounds) {
  const t = {};
  for (const c of clubs) t[c] = { id: c, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, form: [] };
  for (const r of rounds) for (const f of r) {
    if (!f.played) continue;
    const H = t[f.h], A = t[f.a];
    if (!H || !A) continue;
    H.p++; A.p++; H.gf += f.hg; H.ga += f.ag; A.gf += f.ag; A.ga += f.hg;
    if (f.hg > f.ag) { H.w++; A.l++; H.pts += 3; H.form.push('V'); A.form.push('D'); }
    else if (f.hg < f.ag) { A.w++; H.l++; A.pts += 3; A.form.push('V'); H.form.push('D'); }
    else { H.d++; A.d++; H.pts++; A.pts++; H.form.push('E'); A.form.push('E'); }
  }
  return Object.values(t).sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || a.id.localeCompare(b.id));
}

export function leagueTable(comp) {
  if (comp.type === 'league') return standings(comp.clubs, comp.rounds);
  if (comp.type === 'groups') return comp.groups.map((g) => ({ name: g.name, table: standings(g.clubs, g.rounds) }));
  return null;
}

/** Jogos da rodada atual de qualquer competição: [{h,a,ref}] */
export function currentFixtures(comp) {
  if (comp.finished) return [];
  if (comp.type === 'league') return (comp.rounds[comp.current] || []).map((f, i) => ({ h: f.h, a: f.a, ref: f }));
  if (comp.type === 'cup' || (comp.type === 'groups' && comp.phase === 'ko')) {
    const cup = comp.type === 'cup' ? comp : comp.ko;
    const r = cup.rounds[cup.current];
    return r ? r.ties.filter((t) => !t.played).map((t) => ({ h: t.a, a: t.b, ref: t, knockout: true })) : [];
  }
  if (comp.type === 'groups') {
    const out = [];
    for (const g of comp.groups) for (const f of g.rounds[comp.current] || []) out.push({ h: f.h, a: f.a, ref: f, group: g.name });
    return out;
  }
  return [];
}

export function roundLabel(comp) {
  if (comp.finished) return 'Encerrada';
  if (comp.type === 'league') return `Rodada ${comp.current + 1} de ${comp.rounds.length}`;
  if (comp.type === 'cup') return comp.rounds[comp.current]?.name || '';
  if (comp.type === 'groups') return comp.phase === 'groups' ? `Fase de grupos · Rodada ${comp.current + 1}` : comp.ko.rounds[comp.ko.current]?.name || '';
  return '';
}

export function totalRounds(comp) {
  if (comp.type === 'league') return comp.rounds.length;
  if (comp.type === 'cup') { let n = comp.clubs.length, r = 0; let s = 1; while (s < n) { s *= 2; r++; } return r; }
  if (comp.type === 'groups') return comp.groups[0].rounds.length + 3;
  return 0;
}

// ---------------------------------------------------------------- resultados
function addStats(comp, res) {
  for (const g of res.goals || []) {
    if (g.scorer && !g.own) comp.stats.goals[g.scorer] = (comp.stats.goals[g.scorer] || 0) + 1;
    if (g.assist) comp.stats.assists[g.assist] = (comp.stats.assists[g.assist] || 0) + 1;
  }
  for (const [pid, st] of Object.entries(res.players || {})) {
    const r = comp.stats.ratings[pid] || [0, 0];
    r[0] += st.rating || 6; r[1]++;
    comp.stats.ratings[pid] = r;
  }
}

/** Grava um resultado numa partida (liga/grupo) ou confronto (copa). */
export function applyResult(comp, ref, res) {
  if ('h' in ref) {
    ref.hg = res.hg; ref.ag = res.ag; ref.played = true;
    ref.goals = (res.goals || []).map((g) => ({ team: g.team, name: g.scorerName, minute: g.minute }));
  } else {
    ref.ag = res.hg; ref.bg = res.ag; ref.played = true;
    ref.pens = res.pens || (res.shootout ? [res.shootout.kicks[0].filter(Boolean).length, res.shootout.kicks[1].filter(Boolean).length] : null);
    ref.winner = winnerOf(res) || (Math.random() < 0.5 ? ref.a : ref.b);
  }
  addStats(comp, res);
}

/** Avança rodada se todos os jogos dela terminaram. Retorna true se avançou. */
export function advance(comp) {
  if (comp.finished) return false;
  if (comp.type === 'league') {
    if (comp.rounds[comp.current].every((f) => f.played)) {
      comp.current++;
      if (comp.current >= comp.rounds.length) { comp.finished = true; comp.winner = standings(comp.clubs, comp.rounds)[0].id; }
      return true;
    }
    return false;
  }
  if (comp.type === 'groups' && comp.phase === 'groups') {
    if (comp.groups.every((g) => (g.rounds[comp.current] || []).every((f) => f.played))) {
      comp.current++;
      if (comp.current >= comp.groups[0].rounds.length) {
        // classifica os 2 primeiros de cada grupo (1º A x 2º B ...)
        const tables = comp.groups.map((g) => standings(g.clubs, g.rounds));
        const ids = [];
        for (let i = 0; i < tables.length; i += 2) {
          const A = tables[i], B = tables[i + 1] || tables[0];
          ids.push(A[0].id, B[1].id, B[0].id, A[1].id);
        }
        comp.ko = createCup(comp.id + '-ko', comp.name, ids, { seeded: true });
        comp.phase = 'ko';
      }
      return true;
    }
    return false;
  }
  const cup = comp.type === 'cup' ? comp : comp.ko;
  const r = cup.rounds[cup.current];
  if (!r || !r.ties.every((t) => t.played)) return false;
  const winners = [...(r.byes || []), ...r.ties.map((t) => t.winner)];
  if (winners.length <= 1) {
    cup.finished = true; cup.winner = winners[0];
    if (comp !== cup) { comp.finished = true; comp.winner = winners[0]; }
    return true;
  }
  const ties = [];
  for (let i = 0; i < winners.length; i += 2) ties.push({ a: winners[i], b: winners[i + 1], played: false });
  cup.rounds.push({ name: ROUND_NAMES[winners.length] || `Fase de ${winners.length}`, ties, byes: [] });
  cup.current++;
  return true;
}

/** Simula todos os jogos pendentes da rodada atual, exceto o do clube informado. */
export function simulateRound(world, comp, skipClub = null, lineupsFor = null) {
  const results = [];
  for (const fx of currentFixtures(comp)) {
    if (skipClub && (fx.h === skipClub || fx.a === skipClub)) continue;
    if (fx.ref.played) continue;
    const res = simulateMatch(world, world.clubs[fx.h], world.clubs[fx.a], { knockout: !!fx.knockout, neutral: comp.type === 'cup' && cupRoundIsFinal(comp), lineups: lineupsFor ? lineupsFor(fx) : {} });
    applyResult(comp, fx.ref, res);
    results.push({ fx, res });
  }
  return results;
}

function cupRoundIsFinal(comp) {
  const cup = comp.type === 'cup' ? comp : comp.ko;
  return cup && cup.rounds[cup.current]?.ties.length === 1;
}

export function myFixture(comp, clubId) {
  return currentFixtures(comp).find((f) => f.h === clubId || f.a === clubId) || null;
}

export function isEliminated(comp, clubId) {
  if (comp.type === 'league') return false;
  if (comp.type === 'groups' && comp.phase === 'groups') return false;
  const cup = comp.type === 'cup' ? comp : comp.ko;
  if (!cup) return false;
  const r = cup.rounds[cup.current];
  if (cup.finished) return cup.winner !== clubId;
  if (!r) return true;
  return !r.ties.some((t) => t.a === clubId || t.b === clubId) && !(r.byes || []).includes(clubId);
}

export function topList(map, world, n = 10) {
  return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, n).map(([pid, v]) => ({ p: world.players[pid], pid, v })).filter((x) => x.p);
}

export function bestPlayer(comp, world, minGames = 3) {
  let best = null, bv = 0;
  for (const [pid, [sum, n]] of Object.entries(comp.stats.ratings)) {
    if (n < minGames) continue;
    const g = (comp.stats.goals[pid] || 0) * 0.08 + (comp.stats.assists[pid] || 0) * 0.05;
    const v = sum / n + g;
    if (v > bv && world.players[pid]) { bv = v; best = { p: world.players[pid], avg: sum / n }; }
  }
  return best;
}
