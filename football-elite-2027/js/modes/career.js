// Lógica do Modo Carreira (técnico/gestor): elenco, escalação, mercado,
// contratos, finanças, temporadas, títulos e evolução do clube.
import { clamp, rand, pick, money } from '../core/util.js';
import { load, save } from '../core/storage.js';
import { autoLineup, assignNumbers, playerValue, playerWage, POS_PT, FORMATIONS, teamStrength } from '../data/database.js';
import { cloneWorld, createSeason, currentStep, myMatch, completeStep, finalStandings, developPlayers, seasonFinished } from './season.js';
import * as C from './competition.js';

export const SQUAD_MAX = 28;
export const SQUAD_MIN = 16;

export function newCareer(baseWorld, clubId, managerName) {
  const world = cloneWorld(baseWorld);
  const club = world.clubs[clubId];
  const c = {
    version: 1, managerName: managerName || 'Treinador', clubId, clubName: club.name, year: 2027, seasonNo: 1,
    budget: club.budget, world, lineup: autoLineup(world, club), tactic: 'balanced',
    news: [], trophies: [], history: [], offers: [], listed: [], finances: { income: 0, expenses: 0, log: [] },
    objectives: objectivesFor(world, club), results: [],
  };
  c.lineup.tactic = 'balanced';
  c.season = createSeason(world, clubId, c.year);
  addNews(c, 'Bem-vindo!', `${c.managerName} é o novo técnico do ${club.name}. A diretoria espera: ${c.objectives.map((o) => o.text).join('; ')}.`);
  return c;
}

export function loadCareer() { return load('career'); }
export function saveCareer(c) {
  const ok = save('career', c);
  return ok;
}

export function objectivesFor(world, club) {
  const league = world.leagues.find((l) => l.clubs.includes(club.id));
  const rank = [...league.clubs].sort((a, b) => world.clubs[b].rep - world.clubs[a].rep).indexOf(club.id);
  const target = rank <= 1 ? 1 : rank <= 3 ? 4 : rank <= 6 ? 6 : 8;
  return [
    { id: 'league', text: target === 1 ? 'Conquistar a liga' : `Terminar a liga até o ${target}º lugar`, target },
    { id: 'budget', text: 'Manter as finanças positivas', target: 0 },
  ];
}

export function addNews(c, title, text) {
  c.news.unshift({ title, text, year: c.year, step: c.season?.idx || 0 });
  c.news = c.news.slice(0, 40);
}

export function myClub(c) { return c.world.clubs[c.clubId]; }
export function squad(c) { return myClub(c).squad.map((id) => c.world.players[id]).filter(Boolean); }
export function wageBill(c) { return squad(c).reduce((s, p) => s + (p.wage || 0), 0); }

export function validLineup(c) {
  const ids = new Set(myClub(c).squad);
  const lu = c.lineup;
  if (!lu || !lu.starters || lu.starters.some((id) => !ids.has(id) || c.world.players[id]?.injured)) {
    c.lineup = { ...autoLineup(c.world, myClub(c), lu?.formation || myClub(c).formation), tactic: lu?.tactic || 'balanced' };
  }
  return c.lineup;
}

export function lineupFor(c) {
  return (clubId) => (clubId === c.clubId ? validLineup(c) : autoLineup(c.world, c.world.clubs[clubId]));
}

export function nextFixture(c) { return myMatch(c.season, c.clubId); }

/** Processa o passo atual do calendário com (ou sem) o resultado do jogo do usuário. */
export function playStep(c, myResult = null) {
  const w = c.world;
  const fx = nextFixture(c);
  const out = completeStep(w, c.season, c.clubId, myResult, lineupFor(c));
  if (!out) return null;
  // resultado do usuário
  if (fx) {
    const ref = fx.ref;
    const h = 'h' in ref ? ref.h : ref.a, a = 'h' in ref ? ref.a : ref.b;
    const hg = 'h' in ref ? ref.hg : ref.ag, ag = 'h' in ref ? ref.ag : ref.bg;
    const mine = h === c.clubId ? hg : ag, theirs = h === c.clubId ? ag : hg;
    c.results.push({ comp: out.comp, label: out.compObj.name, h, a, hg, ag, pens: ref.pens || null, year: c.year });
    const opp = w.clubs[h === c.clubId ? a : h];
    const verdict = mine > theirs ? 'Vitória' : mine < theirs ? 'Derrota' : 'Empate';
    addNews(c, `${verdict}: ${w.clubs[h].short} ${hg} x ${ag} ${w.clubs[a].short}`, `${out.compObj.name}. ${mine > theirs ? 'A torcida comemora mais um resultado positivo.' : mine < theirs ? `Tropeço diante do ${opp.name}.` : 'Jogo equilibrado.'}`);
    // receita de bilheteria nos jogos em casa
    if (h === c.clubId) {
      const club = myClub(c);
      const occ = clamp(0.6 + club.rep / 250 + (mine >= theirs ? 0.05 : 0), 0.5, 1);
      const gate = Math.round(club.stadium.capacity * occ * 38);
      money_in(c, gate, 'Bilheteria');
    }
    // moral
    for (const p of squad(c)) p.morale = clamp((p.morale || 70) + (mine > theirs ? 3 : mine < theirs ? -3 : 0), 30, 99);
  }
  // salários e direitos de TV por rodada
  const tv = Math.round(myClub(c).rep * 9000);
  money_in(c, tv, 'Direitos de TV');
  money_out(c, Math.round(wageBill(c) * 1.4), 'Salários');
  // lesões aleatórias
  for (const p of squad(c)) {
    if (p.injured) p.injured = Math.max(0, p.injured - 1);
    else if (Math.random() < 0.012) {
      p.injured = 1 + Math.floor(Math.random() * 4);
      addNews(c, 'Lesão', `${p.name} sofreu uma lesão e desfalca o time por ${p.injured} jogo(s).`);
    }
  }
  validLineup(c);
  // mercado: propostas por jogadores listados e ocasionais
  aiOffers(c);
  if (seasonFinished(c.season)) c.seasonOver = true;
  return out;
}

function money_in(c, v, what) { c.budget += v; c.finances.income += v; c.finances.log.unshift({ what, v }); c.finances.log = c.finances.log.slice(0, 30); }
function money_out(c, v, what) { c.budget -= v; c.finances.expenses += v; c.finances.log.unshift({ what, v: -v }); c.finances.log = c.finances.log.slice(0, 30); }

// ---------------------------------------------------------------- mercado
export function marketList(c, { pos = 'ALL', minOvr = 0, maxValue = Infinity, maxAge = 40, query = '' } = {}) {
  const w = c.world;
  const q = query.trim().toLowerCase();
  return Object.values(w.players)
    .filter((p) => p.clubId !== c.clubId && (pos === 'ALL' || p.pos === pos) && p.ovr >= minOvr && p.value <= maxValue && p.age <= maxAge && (!q || p.name.toLowerCase().includes(q) || p.last.toLowerCase().includes(q)))
    .sort((a, b) => b.ovr - a.ovr)
    .slice(0, 80);
}

/** Valor que o clube vendedor exige. */
export function askingPrice(c, p) {
  const w = c.world;
  const seller = w.clubs[p.clubId];
  if (!seller) return Math.round(p.value * 0.5);
  const lu = autoLineup(w, seller);
  const key = lu.starters.includes(p.id) ? 1.3 : 1.05;
  const rival = seller.league === myClub(c).league ? 1.1 : 1;
  const contract = p.contract <= 1 ? 0.75 : 1;
  return Math.round((p.value * key * rival * contract) / 50000) * 50000;
}

export function wageDemand(c, p) {
  const prestige = clamp((myClub(c).rep - (c.world.clubs[p.clubId]?.rep || 60)) * 0.01, -0.15, 0.15);
  return Math.round((Math.max(p.wage, playerWage(p)) * (1.15 - prestige)) / 500) * 500;
}

export function makeOffer(c, p, fee) {
  const ask = askingPrice(c, p);
  if (fee > c.budget) return { ok: false, msg: 'Orçamento insuficiente para esta proposta.' };
  if (myClub(c).squad.length >= SQUAD_MAX) return { ok: false, msg: `Elenco cheio (máximo ${SQUAD_MAX}). Venda alguém antes.` };
  if (fee >= ask) return { ok: true, msg: 'Proposta aceita! Agora negocie o contrato com o jogador.' };
  if (fee >= ask * 0.9 && Math.random() < 0.35) return { ok: true, msg: 'Depois de conversas, o clube aceitou!' };
  return { ok: false, counter: ask, msg: `Proposta recusada. O clube pede ${money(ask)}.` };
}

export function signPlayer(c, p, fee, wage, years) {
  const w = c.world;
  const demand = wageDemand(c, p);
  if (fee > c.budget) return { ok: false, msg: 'Orçamento insuficiente.' };
  if (wage < demand * 0.95) return { ok: false, msg: `${p.name} quer pelo menos ${money(demand)} por semana.` };
  const seller = w.clubs[p.clubId];
  if (seller) { seller.squad = seller.squad.filter((id) => id !== p.id); seller.budget = (seller.budget || 0) + fee; }
  const club = myClub(c);
  club.squad.push(p.id);
  p.clubId = c.clubId;
  p.wage = wage; p.contract = years; p.number = null; p.morale = 80;
  assignNumbers(w, club);
  if (seller) assignNumbers(w, seller);
  money_out(c, fee, `Contratação de ${p.name}`);
  addNews(c, 'Reforço contratado', `${p.name} (${POS_PT[p.pos]}, ${p.ovr}) assina por ${years} ano(s). Valor: ${money(fee)}.`);
  validLineup(c);
  return { ok: true, msg: `${p.name} é o novo reforço!` };
}

export function renewContract(c, p, wage, years) {
  const demand = Math.round(Math.max(p.wage, playerWage(p)) * (p.ovr >= 80 ? 1.25 : 1.1) / 500) * 500;
  if (wage < demand * 0.95) return { ok: false, msg: `${p.name} pede ${money(demand)} por semana.`, demand };
  p.wage = wage; p.contract = years; p.morale = clamp((p.morale || 70) + 8, 0, 99);
  addNews(c, 'Renovação', `${p.name} renova contrato por ${years} ano(s).`);
  return { ok: true, msg: 'Contrato renovado!' };
}

export function renewDemand(p) { return Math.round(Math.max(p.wage, playerWage(p)) * (p.ovr >= 80 ? 1.25 : 1.1) / 500) * 500; }

export function toggleListed(c, p) {
  const i = c.listed.indexOf(p.id);
  if (i >= 0) c.listed.splice(i, 1); else c.listed.push(p.id);
}

function aiOffers(c) {
  const w = c.world;
  // ofertas por jogadores listados (e às vezes por destaques)
  for (const pid of [...c.listed, ...(Math.random() < 0.15 ? [pick(myClub(c).squad)] : [])]) {
    const p = w.players[pid];
    if (!p || p.clubId !== c.clubId) continue;
    if (c.offers.some((o) => o.pid === pid)) continue;
    if (Math.random() > (c.listed.includes(pid) ? 0.4 : 1)) continue;
    const buyers = Object.values(w.clubs).filter((cl) => cl.id !== c.clubId && Math.abs(cl.rep - p.ovr) < 14);
    if (!buyers.length) continue;
    const buyer = pick(buyers);
    const fee = Math.round((p.value * rand(0.75, 1.25)) / 50000) * 50000;
    c.offers.push({ pid, club: buyer.id, fee });
    addNews(c, 'Proposta recebida', `${buyer.name} oferece ${money(fee)} por ${p.name}.`);
  }
}

export function acceptOffer(c, offer) {
  const w = c.world;
  const p = w.players[offer.pid];
  const buyer = w.clubs[offer.club];
  if (!p || !buyer || p.clubId !== c.clubId) { c.offers = c.offers.filter((o) => o !== offer); return { ok: false, msg: 'Proposta expirada.' }; }
  if (myClub(c).squad.length <= SQUAD_MIN) return { ok: false, msg: `O elenco precisa de pelo menos ${SQUAD_MIN} jogadores.` };
  const club = myClub(c);
  club.squad = club.squad.filter((id) => id !== p.id);
  buyer.squad.push(p.id);
  p.clubId = buyer.id; p.number = null;
  assignNumbers(w, buyer);
  money_in(c, offer.fee, `Venda de ${p.name}`);
  c.offers = c.offers.filter((o) => o.pid !== offer.pid);
  c.listed = c.listed.filter((id) => id !== p.id);
  addNews(c, 'Jogador vendido', `${p.name} foi vendido ao ${buyer.name} por ${money(offer.fee)}.`);
  validLineup(c);
  return { ok: true, msg: `${p.name} vendido por ${money(offer.fee)}.` };
}

export function rejectOffer(c, offer) { c.offers = c.offers.filter((o) => o !== offer); }

// ---------------------------------------------------------------- fim de temporada
export function endSeason(c) {
  const w = c.world, s = c.season;
  const titles = [];
  const lg = s.comps.league;
  const table = C.standings(lg.clubs, lg.rounds);
  const pos = table.findIndex((r) => r.id === c.clubId) + 1;
  if (lg.winner === c.clubId) titles.push(lg.name);
  if (s.comps.cup.winner === c.clubId) titles.push(s.comps.cup.name);
  if (s.comps.cont?.winner === c.clubId) titles.push(s.comps.cont.name);
  for (const tt of titles) c.trophies.push({ name: tt, year: c.year });
  const scorer = C.topList(lg.stats.goals, w, 1)[0];
  const obj = c.objectives.find((o) => o.id === 'league');
  const met = pos <= obj.target;
  // premiação em dinheiro
  const prize = Math.round((11 - pos) * 1.6e6 + titles.length * 6e6);
  money_in(c, prize, 'Premiação da temporada');
  c.history.push({ year: c.year, pos, titles: [...titles], cup: roundReached(s.comps.cup, c.clubId), cont: s.comps.cont ? roundReached(s.comps.cont, c.clubId) : '—', scorer: scorer ? `${scorer.p.name} (${scorer.v})` : '—', objective: met });
  const summary = { year: c.year, pos, titles, prize, met, scorer, leagueWinner: lg.winner };
  // reputação do clube
  const club = myClub(c);
  club.rep = clamp(club.rep + (met ? 2 : -1) + titles.length * 2, 55, 92);
  // nova temporada
  // contratos vencidos saem do clube do usuário
  for (const p of squad(c)) {
    if (p.contract <= 1) {
      club.squad = club.squad.filter((id) => id !== p.id);
      const dest = pick(Object.values(w.clubs).filter((cl) => cl.id !== c.clubId));
      dest.squad.push(p.id); p.clubId = dest.id; p.contract = 2; p.number = null;
      assignNumbers(w, dest);
      addNews(c, 'Fim de contrato', `${p.name} deixou o clube ao fim do contrato e foi para o ${dest.name}.`);
    }
  }
  const prev = { standings: finalStandings(w, s) };
  const retired = developPlayers(w, c.year);
  const mine = retired.filter((p) => p.clubId === c.clubId);
  if (mine.length) addNews(c, 'Aposentadorias', `${mine.map((p) => p.name).join(', ')} encerraram a carreira.`);
  assignNumbers(w, club);
  c.year++;
  c.seasonNo++;
  c.season = createSeason(w, c.clubId, c.year, prev);
  c.objectives = objectivesFor(w, club);
  c.offers = [];
  c.seasonOver = false;
  c.finances = { income: 0, expenses: 0, log: c.finances.log.slice(0, 10) };
  validLineup(c);
  addNews(c, `Temporada ${c.year}`, `Nova temporada! Objetivos: ${c.objectives.map((o) => o.text).join('; ')}.`);
  return summary;
}

export function roundReached(comp, clubId) {
  if (comp.winner === clubId) return 'Campeão';
  const cup = comp.type === 'groups' ? comp.ko : comp;
  if (!cup) return comp.clubs.includes(clubId) ? 'Fase de grupos' : 'Não disputou';
  let last = comp.type === 'groups' && comp.clubs.includes(clubId) ? 'Fase de grupos' : '—';
  for (const r of cup.rounds) if (r.ties.some((t) => t.a === clubId || t.b === clubId) || (r.byes || []).includes(clubId)) last = r.name;
  return last;
}

export function setFormation(c, f) {
  const club = myClub(c);
  c.lineup = { ...autoLineup(c.world, club, f), tactic: c.lineup?.tactic || 'balanced' };
}

export function swapLineup(c, slotIdx, playerId) {
  const lu = validLineup(c);
  const cur = lu.starters[slotIdx];
  const other = lu.starters.indexOf(playerId);
  if (other >= 0) lu.starters[other] = cur;
  else {
    lu.bench = lu.bench.filter((id) => id !== playerId);
    if (cur) lu.bench.unshift(cur);
  }
  lu.starters[slotIdx] = playerId;
}

export function strength(c) { return teamStrength(c.world, myClub(c), validLineup(c)); }
