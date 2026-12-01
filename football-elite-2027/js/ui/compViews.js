// Visualizações de competições: tabela, chaveamento, artilharia, calendário, premiação.
import { el } from '../core/util.js';
import * as C from '../modes/competition.js';
import { crestSVG } from './crest.js';
import { ICONS } from './ui.js';
import { POS_PT } from '../data/database.js';

export function clubCell(world, id, size = 22) {
  const c = world.clubs[id];
  if (!c) return el('span', {}, id || '—');
  return el('span', { class: 'club-cell' }, el('span', { html: crestSVG(c, size) }), el('span', {}, c.name));
}

export function tableView(world, rows, myId, { zones = null } = {}) {
  const t = el('table', { class: 'table' },
    el('tr', {}, ...['#', 'Clube', 'J', 'V', 'E', 'D', 'GP', 'GC', 'SG', 'PTS', 'Forma'].map((h, i) => el('th', { class: i > 1 ? 'num' : '' }, h))));
  rows.forEach((r, i) => {
    let zc = '';
    if (zones) zc = i < zones.a ? 'zone-a' : i < zones.b ? 'zone-b' : i >= rows.length - (zones.c || 0) ? 'zone-c' : '';
    t.appendChild(el('tr', { class: (r.id === myId ? 'me ' : '') + zc },
      el('td', { class: 'num strong' }, String(i + 1)),
      el('td', {}, clubCell(world, r.id)),
      ...[r.p, r.w, r.d, r.l, r.gf, r.ga, r.gf - r.ga].map((v) => el('td', { class: 'num' }, String(v))),
      el('td', { class: 'num strong' }, String(r.pts)),
      el('td', { class: 'num' }, el('span', { style: { display: 'inline-flex', gap: '3px' } }, ...r.form.slice(-5).map((f) => el('i', { style: { display: 'inline-block', width: '9px', height: '9px', borderRadius: '50%', background: f === 'V' ? 'var(--volt)' : f === 'E' ? '#8f9bb3' : 'var(--hot)' } }))))));
  });
  return el('div', { class: 'table-wrap' }, t);
}

export function bracketView(world, cup, myId) {
  const wrap = el('div', { class: 'bracket' });
  for (const r of cup.rounds) {
    const col = el('div', { class: 'br-round' }, el('h4', {}, r.name));
    for (const tie of r.ties) {
      const line = (id, g, win) => el('div', { class: win ? 'win' : '', style: id === myId ? { background: 'rgba(200,255,46,0.1)' } : {} }, clubCell(world, id, 18), el('b', {}, g == null ? '' : String(g)));
      const pens = tie.pens ? ` (${tie.pens[0]}-${tie.pens[1]} pên.)` : '';
      col.appendChild(el('div', { class: 'br-tie' }, line(tie.a, tie.ag, tie.winner === tie.a), line(tie.b, tie.bg, tie.winner === tie.b), pens ? el('div', { class: 'muted', style: { fontSize: '11px' } }, pens) : null));
    }
    if (r.byes && r.byes.length) col.appendChild(el('div', { class: 'muted', style: { fontSize: '12px' } }, `Classificados direto: ${r.byes.map((id) => world.clubs[id]?.short).join(', ')}`));
    wrap.appendChild(col);
  }
  if (cup.winner) wrap.appendChild(el('div', { class: 'br-round' }, el('h4', {}, 'Campeão'), el('div', { class: 'trophy' }, el('span', { html: ICONS.trophy }), clubCell(world, cup.winner, 30))));
  return wrap;
}

export function compView(world, comp, myId) {
  const box = el('div', { class: 'grid', style: { gap: '14px' } });
  box.appendChild(el('div', { class: 'row' }, el('h3', { style: { margin: 0 } }, comp.name), el('span', { class: 'tag cyan' }, C.roundLabel(comp))));
  if (comp.type === 'league') box.appendChild(tableView(world, C.standings(comp.clubs, comp.rounds), myId, { zones: { a: 1, b: 4, c: 2 } }));
  else if (comp.type === 'cup') box.appendChild(bracketView(world, comp, myId));
  else if (comp.type === 'groups') {
    const g = el('div', { class: 'grid cols-2' });
    for (const grp of comp.groups) {
      g.appendChild(el('div', { class: 'panel' }, el('h3', {}, grp.name), tableView(world, C.standings(grp.clubs, grp.rounds), myId, { zones: { a: 0, b: 2 } })));
    }
    box.appendChild(g);
    if (comp.ko) box.appendChild(el('div', { class: 'panel' }, el('h3', {}, 'Mata-mata'), bracketView(world, comp.ko, myId)));
  }
  return box;
}

export function leadersView(world, comp, myId) {
  const list = (title, map) => {
    const rows = C.topList(map, world, 10);
    return el('div', { class: 'panel' }, el('h3', {}, title),
      rows.length ? el('table', { class: 'table' }, rows.map((r, i) => el('tr', { class: r.p.clubId === myId ? 'me' : '' },
        el('td', { class: 'num strong' }, String(i + 1)),
        el('td', {}, el('b', {}, r.p.name), el('span', { class: 'muted' }, ` · ${POS_PT[r.p.pos]}`)),
        el('td', {}, clubCell(world, r.p.clubId, 18)),
        el('td', { class: 'num strong' }, String(r.v))))) : el('p', { class: 'muted' }, 'Nenhum jogo disputado ainda.'));
  };
  return el('div', { class: 'grid cols-2' }, list('Artilharia', comp.stats.goals), list('Assistências', comp.stats.assists));
}

/** Lista de jogos do clube na competição (calendário). */
export function fixturesView(world, comp, myId) {
  const rows = [];
  if (comp.type === 'league') comp.rounds.forEach((r, i) => r.forEach((f) => { if (f.h === myId || f.a === myId) rows.push({ label: `Rodada ${i + 1}`, f }); }));
  else {
    const cups = comp.type === 'cup' ? [comp] : [comp.ko].filter(Boolean);
    if (comp.type === 'groups') comp.groups.forEach((g) => g.rounds.forEach((r, i) => r.forEach((f) => { if (f.h === myId || f.a === myId) rows.push({ label: `${g.name} · R${i + 1}`, f }); })));
    for (const cup of cups) cup.rounds.forEach((r) => r.ties.forEach((t) => { if (t.a === myId || t.b === myId) rows.push({ label: r.name, f: { h: t.a, a: t.b, hg: t.ag, ag: t.bg, played: t.played, pens: t.pens } }); }));
  }
  if (!rows.length) return el('p', { class: 'muted' }, 'Sem jogos nesta competição.');
  return el('div', { class: 'table-wrap' }, el('table', { class: 'table' }, rows.map(({ label, f }) => {
    let res = 'x';
    let color = '';
    if (f.played) {
      res = `${f.hg} - ${f.ag}${f.pens ? ` (${f.pens[0]}-${f.pens[1]}p)` : ''}`;
      const my = f.h === myId ? f.hg : f.ag, their = f.h === myId ? f.ag : f.hg;
      color = my > their ? 'var(--volt)' : my < their ? 'var(--hot)' : '#8f9bb3';
      if (my === their && f.pens) color = (f.h === myId ? f.pens[0] > f.pens[1] : f.pens[1] > f.pens[0]) ? 'var(--volt)' : 'var(--hot)';
    }
    return el('tr', {}, el('td', { class: 'muted' }, label), el('td', {}, clubCell(world, f.h, 18)), el('td', { class: 'num strong', style: { color } }, res), el('td', {}, clubCell(world, f.a, 18)));
  })));
}

export function nextMatchCard(world, fx, compName, { onPlay, onSim, extra = null } = {}) {
  const h = world.clubs[fx.h], a = world.clubs[fx.a];
  return el('div', { class: 'panel' },
    el('div', { class: 'row' }, el('h3', { style: { margin: 0 } }, 'Próximo jogo'), el('span', { class: 'tag cyan' }, compName)),
    el('div', { class: 'next-match', style: { margin: '14px 0' } },
      el('div', { class: 'nm-team' }, el('span', { html: crestSVG(h, 84) }), h.name),
      el('div', { class: 'nm-vs' }, 'VS'),
      el('div', { class: 'nm-team' }, el('span', { html: crestSVG(a, 84) }), a.name)),
    el('div', { class: 'muted', style: { textAlign: 'center', marginBottom: '12px' } }, `${h.stadium.name}`),
    extra,
    el('div', { class: 'row', style: { justifyContent: 'center' } }, ...(onPlay ? [onPlay] : []), ...(onSim ? [onSim] : [])));
}
