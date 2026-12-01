// Componentes reutilizáveis: cartão de clube, seletor de clube, listas de jogadores.
import { el, money } from '../core/util.js';
import { t } from '../core/i18n.js';
import { crestSVG, kitSVG, flagSVG } from './crest.js';
import { statBar, selector, ICONS, ratingColor } from './ui.js';
import { teamStrength, autoLineup, POS_PT, clubList, STADIUMS } from '../data/database.js';
import { NATIONS } from '../data/names.js';

export function stars(ovr) {
  const n = Math.max(0.5, Math.min(5, (ovr - 55) / 6));
  const full = Math.floor(n), half = n - full >= 0.5;
  const wrap = el('div', { class: 'ts-stars' });
  for (let i = 0; i < 5; i++) {
    const s = el('span', { html: ICONS.star, style: { opacity: i < full ? 1 : i === full && half ? 0.55 : 0.18 } });
    wrap.appendChild(s);
  }
  return wrap;
}

export function ovrBadge(v) {
  return el('span', { class: 'ovr', style: { background: ratingColor(v) } }, String(v));
}

export function leagueOptions(world, includeGuests = true) {
  const opts = world.leagues.map((l) => ({ value: l.id, label: l.name }));
  if (includeGuests) opts.push({ value: 'INT', label: 'Convidados internacionais' });
  return opts;
}

export function clubsOfLeague(world, lid) {
  if (lid === 'INT') return world.guests.map((id) => world.clubs[id]);
  const L = world.leagues.find((l) => l.id === lid);
  return L ? L.clubs.map((id) => world.clubs[id]).sort((a, b) => b.rep - a.rep) : [];
}

/** Cartão completo do clube: escudo, nome, estrelas, forças por setor e uniformes. */
export function clubCard(world, club, { kitChoice = null, onKit = null, lineup = null } = {}) {
  const s = teamStrength(world, club, lineup || autoLineup(world, club));
  const card = el('div', { class: 'ts-card', style: { '--team': club.kits.home.shirt } });
  card.appendChild(el('div', { class: 'ts-top' },
    el('div', { class: 'ts-crest', html: crestSVG(club, 96) }),
    el('div', {},
      el('div', { class: 'ts-name' }, club.name),
      el('div', { class: 'ts-meta' }, `${club.city} · ${club.stadium.name} · ${club.stadium.capacity.toLocaleString('pt-BR')} lugares`),
      stars(s.ovr))));
  const ratings = el('div', { class: 'ts-ratings' },
    statBar(t('Ataque'), s.att), statBar(t('Meio-campo'), s.mid), statBar(t('Defesa'), s.def), statBar(t('Goleiro'), s.gk), statBar(t('Geral'), s.ovr));
  const kits = el('div', { class: 'ts-kits' });
  for (const k of ['home', 'away']) {
    const b = el('button', { class: 'ts-kit' + (kitChoice === k ? ' on' : ''), title: k === 'home' ? t('Titular') : t('Reserva') },
      el('span', { html: kitSVG(club.kits[k], 64) }), el('small', {}, k === 'home' ? t('Titular') : t('Reserva')));
    if (onKit) b.addEventListener('click', () => onKit(k)); else b.disabled = true;
    kits.appendChild(b);
  }
  card.appendChild(el('div', { class: 'ts-body' }, ratings, kits));
  // destaques do elenco
  const lu = lineup || autoLineup(world, club);
  const top = lu.starters.map((id) => world.players[id]).filter(Boolean).sort((a, b) => b.ovr - a.ovr).slice(0, 3);
  card.appendChild(el('div', { class: 'ts-key' }, el('span', { class: 'muted', style: { fontSize: '12px', alignSelf: 'center' } }, 'Destaques:'),
    ...top.map((p) => el('span', { class: 'tag' }, `${POS_PT[p.pos]} ${p.name} ${p.ovr}`)), el('span', { class: 'tag cyan' }, club.formation)));
  return card;
}

/** Seletor de liga + clube com cartão. state = { league, clubId } */
export function clubPicker(world, state, onChange, { includeGuests = true, kit = true } = {}) {
  const wrap = el('div', { class: 'ts-side' });
  const cardHolder = el('div');
  const redraw = () => {
    cardHolder.innerHTML = '';
    const club = world.clubs[state.clubId];
    cardHolder.appendChild(clubCard(world, club, kit ? { kitChoice: state.kit || 'home', onKit: (k) => { state.kit = k; redraw(); onChange(state); } } : {}));
  };
  let clubSel;
  const makeClubSel = () => {
    const clubs = clubsOfLeague(world, state.league);
    if (!clubs.find((c) => c.id === state.clubId)) state.clubId = clubs[0].id;
    const ns = selector('Clube', clubs.map((c) => ({ value: c.id, label: c.name, club: c })), state.clubId, (v) => { state.clubId = v; redraw(); onChange(state); },
      { render: (o) => el('span', { style: { display: 'flex', alignItems: 'center', gap: '8px' } }, el('span', { html: crestSVG(o.club, 26) }), o.label) });
    if (clubSel) clubSel.replaceWith(ns);
    clubSel = ns;
    return ns;
  };
  const leagueSel = selector('Liga', leagueOptions(world, includeGuests), state.league, (v) => { state.league = v; makeClubSel(); redraw(); onChange(state); });
  wrap.appendChild(el('div', { class: 'ts-nav' }, leagueSel, makeClubSel()));
  wrap.appendChild(cardHolder);
  redraw();
  wrap.refresh = redraw;
  return wrap;
}

export function playerRow(p, { onClick = null, extra = null, me = false } = {}) {
  const nat = NATIONS[p.nat];
  const row = el('tr', { class: (onClick ? 'click' : '') + (me ? ' me' : '') },
    el('td', { class: 'strong', style: { color: 'var(--cyan)' } }, POS_PT[p.pos] || p.pos),
    el('td', {}, el('span', { class: 'club-cell' }, nat ? el('span', { html: flagSVG(nat.flag, 18, 12) }) : null, el('b', {}, p.name), p.injured ? el('span', { class: 'tag hot' }, 'LES') : null)),
    el('td', { class: 'num' }, String(p.age)),
    el('td', { class: 'num' }, ovrBadge(p.ovr)),
    el('td', { class: 'num muted' }, String(p.pot)),
    ...(extra ? extra(p) : []));
  if (onClick) row.addEventListener('click', () => onClick(p));
  return row;
}

export function attrBars(p) {
  const a = p.attrs;
  if (p.pos === 'GK') return el('div', { class: 'ts-ratings' }, statBar('Goleiro', a.gk), statBar('Reflexo', Math.round((a.gk + a.phy) / 2)), statBar('Reposição', a.pas), statBar('Físico', a.phy));
  return el('div', { class: 'ts-ratings' },
    statBar('Ritmo', a.pac), statBar('Finalização', a.sho), statBar('Passe', a.pas), statBar('Drible', a.dri), statBar('Defesa', a.def), statBar('Físico', a.phy));
}

export function playerInfo(world, p) {
  const nat = NATIONS[p.nat];
  const club = world.clubs[p.clubId];
  return el('div', {},
    el('div', { class: 'row', style: { marginBottom: '12px' } },
      ovrBadge(p.ovr),
      el('div', {}, el('div', { style: { fontFamily: 'var(--font-title)', fontWeight: 800, fontStyle: 'italic', fontSize: '24px', textTransform: 'uppercase' } }, `${p.first} ${p.last}`),
        el('div', { class: 'muted' }, `${POS_PT[p.pos]} · ${p.age} anos · ${nat ? nat.name : ''} · ${club ? club.name : 'Sem clube'} · Pé ${p.foot === 'E' ? 'esquerdo' : 'direito'} · ${p.look.height.toFixed(2)} m`))),
    attrBars(p),
    el('div', { class: 'grid cols-3', style: { marginTop: '12px' } },
      kpi('Potencial', p.pot), kpi('Valor', money(p.value)), kpi('Salário/sem.', money(p.wage)), kpi('Contrato', `${p.contract} ano(s)`)));
}

export function kpi(label, value) { return el('div', { class: 'kpi' }, el('small', {}, label), el('b', {}, String(value))); }

export function stadiumOptions(world, home) {
  const opts = [{ value: -1, label: `Casa: ${home ? home.stadium.name : 'mandante'}` }];
  STADIUMS.forEach((s, i) => opts.push({ value: i, label: s.name }));
  return opts;
}

export function allClubOptions(world) {
  return clubList(world).sort((a, b) => a.name.localeCompare(b.name)).map((c) => ({ value: c.id, label: c.name, club: c }));
}
