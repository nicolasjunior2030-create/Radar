// Simulação estatística de partidas (para jogos que o usuário não joga em 3D).
import { autoLineup, teamStrength, POS_GROUP, FORMATIONS } from '../data/database.js';
import { clamp } from '../core/util.js';

function poisson(lambda, rng = Math.random) {
  const L = Math.exp(-lambda);
  let k = 0, p = 1;
  do { k++; p *= rng(); } while (p > L && k < 12);
  return k - 1;
}

const SCORE_W = { ST: 5, LW: 3.4, RW: 3.4, CAM: 3, LM: 1.8, RM: 1.8, CM: 1.4, CDM: 0.6, LB: 0.5, RB: 0.5, CB: 0.55, GK: 0 };
const ASSIST_W = { ST: 1.6, LW: 2.6, RW: 2.6, CAM: 3.2, LM: 2.4, RM: 2.4, CM: 2.2, CDM: 1.0, LB: 1.3, RB: 1.3, CB: 0.4, GK: 0.05 };

function weightedPick(items, wfn, exclude = null) {
  let tot = 0;
  const ws = items.map((it) => { const w = it === exclude ? 0 : Math.max(0, wfn(it)); tot += w; return w; });
  if (tot <= 0) return null;
  let r = Math.random() * tot;
  for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
}

/**
 * Simula uma partida. Retorna { hg, ag, goals:[{team, scorer, assist, minute}], players:{pid:{goals,assists,rating,team}}, pens }
 */
export function simulateMatch(world, home, away, { lineups = {}, neutral = false, knockout = false, proId = null } = {}) {
  const lh = lineups.home || autoLineup(world, home);
  const la = lineups.away || autoLineup(world, away);
  const sh = teamStrength(world, home, lh), sa = teamStrength(world, away, la);
  const A = (s) => 0.62 * s.att + 0.38 * s.mid;
  const D = (s) => 0.6 * s.def + 0.25 * s.mid + 0.15 * s.gk;
  const tacticK = (l) => (l.tactic === 'attacking' ? 1.12 : l.tactic === 'defensive' ? 0.85 : 1);
  const tacticD = (l) => (l.tactic === 'attacking' ? 1.1 : l.tactic === 'defensive' ? 0.86 : 1);
  const homeAdv = neutral ? 1 : 1.12;
  let lamH = 1.3 * Math.exp((A(sh) - D(sa)) / 16) * homeAdv * tacticK(lh) * tacticD(la);
  let lamA = 1.3 * Math.exp((A(sa) - D(sh)) / 16) / (neutral ? 1 : 1.06) * tacticK(la) * tacticD(lh);
  lamH = clamp(lamH, 0.15, 4.5); lamA = clamp(lamA, 0.15, 4.5);
  const hg = poisson(lamH), ag = poisson(lamA);
  const players = {};
  const xiH = lh.starters.map((id) => world.players[id]).filter(Boolean);
  const xiA = la.starters.map((id) => world.players[id]).filter(Boolean);
  const slotPos = (lu, i) => (FORMATIONS[lu.formation] || FORMATIONS['4-4-2'])[i]?.[0] || 'CM';
  const init = (xi, lu, team) => xi.forEach((p, i) => { players[p.id] = { goals: 0, assists: 0, rating: 6.3 + (Math.random() - 0.5) * 0.8, team, pos: slotPos(lu, i) }; });
  init(xiH, lh, 0); init(xiA, la, 1);
  const goals = [];
  const addGoals = (n, xi, team, lu) => {
    for (let k = 0; k < n; k++) {
      const scorer = weightedPick(xi, (p) => (SCORE_W[players[p.id].pos] ?? 1) * Math.pow(p.attrs.sho / 70, 2.2) * (p.id === proId ? 1.35 : 1));
      const assist = Math.random() < 0.78 ? weightedPick(xi, (p) => (ASSIST_W[players[p.id].pos] ?? 1) * Math.pow(p.attrs.pas / 70, 2) * (p.id === proId ? 1.3 : 1), scorer) : null;
      const minute = 1 + Math.floor(Math.random() * 90);
      goals.push({ team, scorer: scorer?.id, scorerName: scorer?.name, assist: assist?.id, minute });
      if (scorer) { players[scorer.id].goals++; players[scorer.id].rating += 0.9; }
      if (assist) { players[assist.id].assists++; players[assist.id].rating += 0.5; }
    }
  };
  addGoals(hg, xiH, 0, lh);
  addGoals(ag, xiA, 1, la);
  goals.sort((a, b) => a.minute - b.minute);
  // notas por resultado e posição
  for (const [pid, st] of Object.entries(players)) {
    const my = st.team === 0 ? hg : ag, their = st.team === 0 ? ag : hg;
    st.rating += (my - their) * 0.2;
    const grp = POS_GROUP[st.pos];
    if (grp === 'DEF' || grp === 'GK') st.rating += their === 0 ? 0.6 : -their * 0.25;
    const p = world.players[pid];
    st.rating += ((p?.ovr || 70) - 72) * 0.025;
    st.rating = clamp(Math.round(st.rating * 10) / 10, 4, 10);
  }
  let pens = null;
  if (knockout && hg === ag) {
    // disputa de pênaltis simulada
    let a = 0, b = 0, i = 0;
    const kick = (xi) => Math.random() < 0.72 + (xi[0]?.attrs?.sho || 70) * 0.001;
    while (i < 5 || a === b) {
      if (kick(xiH)) a++;
      if (kick(xiA)) b++;
      i++;
      if (i > 15) { a++; break; }
    }
    pens = [a, b];
  }
  return { home: home.id, away: away.id, hg, ag, goals, players, pens, played: true, sim: true };
}

export function winnerOf(res) {
  if (res.hg > res.ag) return res.home;
  if (res.ag > res.hg) return res.away;
  if (res.pens) return res.pens[0] > res.pens[1] ? res.home : res.away;
  if (res.shootout && res.shootout.winner != null) return res.shootout.winner === 0 ? res.home : res.away;
  return null;
}
