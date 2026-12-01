// Modo Jogador (UI): criação do atleta com prévia 3D, escolha de clube,
// partidas controlando só o seu jogador, evolução, propostas e troféus.
import { el, money, pick } from '../../core/util.js';
import { t } from '../../core/i18n.js';
import { remove } from '../../core/storage.js';
import { audio } from '../../core/audio.js';
import { ui, header, button, selector, slider, statBar, ICONS } from '../ui.js';
import { crestSVG } from '../crest.js';
import { kpi, ovrBadge, clubCard, attrBars } from '../components.js';
import { compView, leadersView, fixturesView, nextMatchCard, clubCell } from '../compViews.js';
import { PlayerPreview } from '../preview.js';
import { SKIN_TONES, HAIR_COLORS, HAIR_STYLES } from '../../render/playerModel.js';
import { NATIONS } from '../../data/names.js';
import { POS_PT, clubList } from '../../data/database.js';
import * as P from '../../modes/pro.js';
import * as C from '../../modes/competition.js';

const BOOTS = [['#111111', '#c8ff2e'], ['#f5f5f5', '#ff3d6e'], ['#1e3a8a', '#ffd200'], ['#b91c1c', '#ffffff'], ['#ff7a00', '#111111'], ['#2bd9ff', '#0b1a33'], ['#c8ff2e', '#111111'], ['#d4af37', '#111111']];
const HAIR_NAMES = ['Curto', 'Raspado', 'Black power', 'Médio', 'Moicano', 'Coque', 'Cacheado', 'Careca'];
const TABS = [['home', 'Início'], ['grow', 'Evolução'], ['club', 'Clube'], ['comps', 'Competições'], ['stats', 'Estatísticas'], ['trophies', 'Troféus']];

export class ProScreen {
  constructor(app) {
    this.app = app;
    this.el = el('div', { class: 'screen panelled' });
    this.tab = 'home';
  }

  async enter() {
    this.app.useMenuBg();
    this.s = P.loadPro();
    if (this.s) this.app.menuBg?.setClub(this.s.world.clubs[this.s.clubId]);
    this.render();
  }

  persist() { if (!P.savePro(this.s)) ui.toast('Não foi possível salvar.', 'bad'); }

  render() {
    this.preview?.dispose();
    this.preview = null;
    this.el.innerHTML = '';
    if (!this.s) return this.step === 'club' ? this.renderClubChoice() : this.renderCreate();
    const s = this.s, p = P.proPlayer(s), club = s.world.clubs[s.clubId];
    const tabs = el('div', { class: 'tabs' }, TABS.map(([id, l]) => {
      const b = el('button', { class: 'tab' + (this.tab === id ? ' on' : '') }, el('span', {}, l));
      b.addEventListener('click', () => { this.tab = id; audio.play('ui', { hi: true }); this.render(); });
      return b;
    }));
    this.el.appendChild(header(t('MODO JOGADOR'), () => this.back(), tabs));
    const body = el('div', { class: 'screen-body' });
    body.appendChild(el('div', { class: 'row', style: { marginBottom: '14px' } },
      ovrBadge(p.ovr),
      el('div', {}, el('div', { style: { fontFamily: 'var(--font-title)', fontStyle: 'italic', fontWeight: 900, fontSize: '26px', textTransform: 'uppercase' } }, `${p.first} ${p.last}`),
        el('div', { class: 'muted' }, `${POS_PT[p.pos]} · nº ${p.number} · ${p.age} anos · ${club.name} · Temporada ${s.year}`)),
      el('div', { class: 'spacer' }),
      el('span', { html: crestSVG(club, 48) }),
      kpi('Pontos de evolução', s.points), kpi('Valor', money(p.value)), kpi('Salário', money(p.wage))));
    body.appendChild(this['tab_' + this.tab]());
    this.el.appendChild(body);
  }

  // ---------------------------------------------------------------- criação
  renderCreate() {
    const o = this.opts = this.opts || { first: 'Rafael', last: 'Moreno', nat: 'BRA', pos: 'ST', number: 9, height: 1.8, build: 0, skin: 3, hairStyle: 0, hair: 1, boots: 0, foot: 'D' };
    this.el.appendChild(header('CRIAR JOGADOR', () => this.back()));
    const body = el('div', { class: 'screen-body' });
    const layout = el('div', { class: 'custom-layout' });
    const pv = el('div', { class: 'preview-3d' });
    const form = el('div', { class: 'panel grid', style: { gap: '10px' } });
    layout.append(pv, form);
    body.appendChild(layout);
    this.el.appendChild(body);
    const look = () => ({
      skin: SKIN_TONES[o.skin], hair: HAIR_COLORS[o.hair], hairStyle: o.hairStyle, height: o.height, build: o.build,
      shirt: '#0b0f19', shirt2: '#c8ff2e', pattern: 5, shorts: '#0b0f19', socks: '#0b0f19', socks2: '#c8ff2e', number: o.number, numberColor: '#c8ff2e',
      boots: BOOTS[o.boots][0], boots2: BOOTS[o.boots][1],
    });
    this.preview = new PlayerPreview(this.app, pv, look(), { anim: 'idle' });
    const upd = () => this.preview.setLook(look());
    const txt = (label, key) => {
      const i = el('input', { type: 'text', value: o[key], maxlength: 16 });
      i.addEventListener('input', () => { o[key] = i.value.replace(/[^\p{L}\s'-]/gu, ''); });
      return el('div', {}, el('div', { class: 'field-label' }, label), i);
    };
    form.appendChild(el('h3', {}, 'Seu craque'));
    form.appendChild(el('div', { class: 'grid cols-2', style: { gap: '10px' } }, txt('Nome', 'first'), txt('Sobrenome', 'last')));
    form.appendChild(el('div', { class: 'grid cols-2', style: { gap: '10px' } },
      selector('Nacionalidade', Object.entries(NATIONS).map(([k, v]) => ({ value: k, label: v.name })), o.nat, (v) => { o.nat = v; }),
      selector('Posição', P.PRO_POSITIONS.map((x) => ({ value: x, label: `${POS_PT[x]} · ${x}` })), o.pos, (v) => { o.pos = v; }),
      selector('Número da camisa', Array.from({ length: 99 }, (_, i) => ({ value: i + 1, label: String(i + 1) })), o.number, (v) => { o.number = v; upd(); }),
      selector('Pé preferido', [{ value: 'D', label: 'Direito' }, { value: 'E', label: 'Esquerdo' }], o.foot, (v) => { o.foot = v; })));
    form.appendChild(el('div', { class: 'field-label' }, 'Aparência'));
    form.appendChild(el('div', { class: 'grid cols-2', style: { gap: '10px' } },
      selector('Tom de pele', SKIN_TONES.map((c, i) => ({ value: i, label: c })), o.skin, (v) => { o.skin = v; upd(); }, { render: (x) => el('span', { style: { display: 'inline-block', width: '60px', height: '18px', background: x.label, transform: 'skewX(-12deg)' } }) }),
      selector('Cabelo', HAIR_STYLES.map((h, i) => ({ value: i, label: HAIR_NAMES[i] })), o.hairStyle, (v) => { o.hairStyle = v; upd(); }),
      selector('Cor do cabelo', HAIR_COLORS.map((c, i) => ({ value: i, label: c })), o.hair, (v) => { o.hair = v; upd(); }, { render: (x) => el('span', { style: { display: 'inline-block', width: '60px', height: '18px', background: x.label, transform: 'skewX(-12deg)' } }) }),
      selector('Chuteiras', BOOTS.map((b, i) => ({ value: i, label: b.join() })), o.boots, (v) => { o.boots = v; upd(); }, { render: (x) => el('span', { style: { display: 'inline-flex', gap: '4px' } }, ...x.label.split(',').map((c) => el('span', { style: { display: 'inline-block', width: '28px', height: '18px', background: c, transform: 'skewX(-12deg)' } }))) })));
    form.appendChild(slider('Altura', o.height, 1.65, 1.98, 0.01, (v) => { o.height = v; upd(); }, (v) => `${v.toFixed(2)} m`));
    form.appendChild(slider('Físico (magro ↔ forte)', o.build, -1, 1, 0.1, (v) => { o.build = v; upd(); }, (v) => v.toFixed(1)));
    form.appendChild(el('p', { class: 'muted', style: { fontSize: '13px' } }, 'Jogadores mais altos ganham força física e perdem um pouco de velocidade; físico mais forte aumenta o atributo Físico.'));
    form.appendChild(el('div', { class: 'bottom-bar', style: { position: 'static', background: 'none' } }, button('Escolher clube', () => {
      if (!o.first.trim() || !o.last.trim()) { ui.toast('Preencha nome e sobrenome.', 'bad'); return; }
      this.step = 'club'; this.render();
    }, { primary: true, cls: 'autofocus' })));
  }

  renderClubChoice() {
    const w = this.app.world;
    this.el.appendChild(header('ESCOLHA SEU CLUBE', () => { this.step = null; this.render(); }));
    const body = el('div', { class: 'screen-body' });
    this.offers = this.offers || [...clubList(w).filter((c) => c.rep <= 73 && c.league !== 'INT')].sort(() => Math.random() - 0.5).slice(0, 3).map((c) => c.id);
    body.appendChild(el('p', { class: 'muted' }, 'Três clubes fizeram propostas para o seu primeiro contrato profissional. Você também pode escolher qualquer outro clube.'));
    const grid = el('div', { class: 'grid cols-3' });
    for (const id of this.offers) {
      const c = w.clubs[id];
      grid.appendChild(el('div', { class: 'grid', style: { gap: '8px' } }, clubCard(w, c), button(`Assinar com ${c.short}`, () => this.create(id), { primary: true })));
    }
    body.appendChild(grid);
    const all = clubList(w).filter((c) => c.league !== 'INT').sort((a, b) => a.name.localeCompare(b.name));
    this.anyClub = this.anyClub || all[0].id;
    body.appendChild(el('div', { class: 'panel', style: { marginTop: '16px' } }, el('h3', {}, 'Qualquer clube'),
      el('div', { class: 'row' }, el('div', { style: { flex: 1 } }, selector('Clube', all.map((c) => ({ value: c.id, label: c.name, club: c })), this.anyClub, (v) => { this.anyClub = v; },
        { render: (o) => el('span', { style: { display: 'flex', alignItems: 'center', gap: '8px' } }, el('span', { html: crestSVG(o.club, 24) }), o.label) })),
        button('Assinar', () => this.create(this.anyClub)))));
    this.el.appendChild(body);
  }

  create(clubId) {
    const o = this.opts;
    this.s = P.newPro(this.app.world, { ...o, first: o.first.trim(), last: o.last.trim(), boots: BOOTS[o.boots][0], boots2: BOOTS[o.boots][1] }, clubId);
    this.persist();
    this.step = null;
    this.app.menuBg?.setClub(this.s.world.clubs[clubId]);
    audio.play('horn');
    ui.toast('Contrato assinado! Bem-vindo ao futebol profissional.');
    this.render();
  }

  // ---------------------------------------------------------------- hub
  tab_home() {
    const s = this.s, w = s.world, p = P.proPlayer(s);
    const box = el('div', { class: 'hub-grid' });
    const left = el('div', { class: 'grid', style: { gap: '16px', alignContent: 'start' } });
    const right = el('div', { class: 'grid', style: { gap: '16px', alignContent: 'start' } });
    if (s.seasonOver) {
      left.appendChild(el('div', { class: 'panel celebrate' }, el('h2', {}, 'Fim de temporada'), button('Encerrar temporada', () => this.endSeason(), { primary: true, cls: 'autofocus' })));
    } else {
      const fx = P.nextFixture(s);
      const st = s.season.schedule[s.season.idx];
      const comp = st ? s.season.comps[st.comp] : null;
      if (fx) left.appendChild(nextMatchCard(w, fx, comp ? `${comp.name} · ${C.roundLabel(comp)}` : '', {
        onPlay: button(t('Jogar'), () => this.play(fx), { primary: true, icon: ICONS.play, cls: 'autofocus' }),
        onSim: button(t('Simular'), () => this.advance(null)),
        extra: el('p', { class: 'muted', style: { textAlign: 'center' } }, 'Em campo você controla apenas o seu jogador. Peça a bola com Passe (J/A) ou Lançamento (I/Y).'),
      }));
      else left.appendChild(el('div', { class: 'panel' }, el('h3', {}, 'Sem jogo nesta rodada'), button('Avançar', () => this.advance(null), { primary: true, cls: 'autofocus' })));
    }
    if (s.offers.length && !s.pendingMove) {
      left.appendChild(el('div', { class: 'panel' }, el('h3', {}, 'Propostas de clubes'), ...s.offers.map((o) => el('div', { class: 'news-item' },
        el('span', { class: 'club-cell' }, el('span', { html: crestSVG(w.clubs[o.club], 30) }), el('b', {}, w.clubs[o.club].name)),
        ` · ${money(o.wage)}/semana · ${o.years} anos (transferência ao fim da temporada)`,
        el('div', { class: 'row', style: { marginTop: '6px' } },
          button('Aceitar', () => { P.acceptOffer(s, o); this.persist(); this.render(); }, { small: true, primary: true }),
          button('Recusar', () => { s.offers = s.offers.filter((x) => x !== o); this.persist(); this.render(); }, { small: true }))))));
    }
    if (s.pendingMove) left.appendChild(el('div', { class: 'panel' }, el('h3', {}, 'Transferência acertada'), el('p', {}, `Você jogará pelo ${w.clubs[s.pendingMove.club].name} na próxima temporada.`)));
    left.appendChild(el('div', { class: 'panel' }, el('h3', {}, t('Notícias')), ...s.news.slice(0, 8).map((n) => el('div', { class: 'news-item' }, el('b', {}, n.title), el('div', {}, n.text)))));
    const st = p.season || { apps: 0, goals: 0, assists: 0, ratingSum: 0 };
    right.appendChild(el('div', { class: 'panel grid', style: { gap: '10px' } }, el('h3', {}, `Temporada ${s.year}`),
      el('div', { class: 'grid cols-2', style: { gap: '8px' } }, kpi('Jogos', st.apps), kpi('Gols', st.goals), kpi('Assistências', st.assists), kpi('Nota média', st.apps ? (st.ratingSum / st.apps).toFixed(2) : '—')),
      el('p', { class: 'muted' }, P.objectiveText(s)),
      el('div', {}, el('div', { class: 'field-label' }, `XP para o próximo ponto: ${s.xp}/600`), el('div', { class: 'stb-track' }, el('div', { class: 'stb-fill', style: { width: `${(s.xp / 600) * 100}%`, background: 'linear-gradient(90deg,var(--cyan),var(--volt))' } })))));
    const recent = s.results.slice(-5).reverse();
    right.appendChild(el('div', { class: 'panel' }, el('h3', {}, 'Últimas atuações'), recent.length ? el('table', { class: 'table' }, recent.map((r) => el('tr', {}, el('td', {}, `${w.clubs[r.h].short} ${r.hg}-${r.ag} ${w.clubs[r.a].short}`), el('td', { class: 'num strong' }, r.rating.toFixed(1)), el('td', { class: 'num' }, `${r.goals}G ${r.assists}A`)))) : el('p', { class: 'muted' }, '—')));
    right.appendChild(el('div', { class: 'panel' }, el('h3', {}, 'Opções'), button('Aposentar (apagar carreira)', async () => {
      if (await ui.confirm('Encerrar carreira', 'Apagar o Modo Jogador atual?')) { remove('pro'); this.s = null; this.opts = null; this.offers = null; this.render(); }
    }, { small: true })));
    box.append(left, right);
    return box;
  }

  play(fx) {
    const app = this.app, s = this.s, w = s.world;
    const home = w.clubs[fx.h], away = w.clubs[fx.a];
    const lf = P.lineupFor(s);
    const st = s.season.schedule[s.season.idx];
    const comp = st ? s.season.comps[st.comp] : null;
    app.startMatch(app.matchConfig(home, away, {
      world: w, humanTeam: fx.h === s.clubId ? 0 : 1, proId: P.PRO_ID, knockout: !!fx.knockout,
      lineups: { home: lf(home.id), away: lf(away.id) }, stadiumIdx: home.stadium.style, stadiumName: home.stadium.name,
      title: comp ? `${comp.name} · ${C.roundLabel(comp)}` : '', time: pick(['day', 'sunset', 'night']),
      onEnd: (res) => { this.advance(res); app.open('pro'); },
      onQuit: () => app.open('pro'),
    }));
  }

  advance(res) {
    const r = P.playStep(this.s, res);
    this.persist();
    if (r?.perf && this.el.isConnected) ui.toast(`Sua nota: ${r.perf.rating.toFixed(1)} · +${r.perf.xp} XP`);
    if (this.el.isConnected) this.render();
  }

  endSeason() {
    const sum = P.endSeason(this.s);
    this.persist();
    ui.modal({
      title: `Temporada ${sum.year}`,
      body: el('div', {},
        el('p', {}, `${sum.stats.apps} jogos · ${sum.stats.goals} gols · ${sum.stats.assists} assistências.`),
        el('p', {}, `Clube terminou a liga em ${sum.pos}º.`),
        sum.titles.length ? el('p', { style: { color: 'var(--gold)', fontWeight: 800 } }, `🏆 ${sum.titles.join(', ')}`) : null,
        sum.awards.length ? el('p', { style: { color: 'var(--volt)', fontWeight: 800 } }, `⭐ ${sum.awards.join(', ')}`) : null),
      actions: [{ label: 'Próxima temporada', primary: true }],
    });
    this.render();
  }

  tab_grow() {
    const s = this.s, p = P.proPlayer(s);
    const names = { pac: 'Ritmo', sho: 'Finalização', pas: 'Passe', dri: 'Drible', def: 'Defesa', phy: 'Físico' };
    const list = el('div', { class: 'grid', style: { gap: '8px' } });
    for (const [k, n] of Object.entries(names)) {
      const cost = P.upgradeCost(p.attrs[k]);
      list.appendChild(el('div', { class: 'row' }, el('div', { style: { flex: 1 } }, statBar(n, p.attrs[k])),
        button(`+1 (${cost})`, () => { if (P.upgrade(s, k)) { audio.play('select'); this.persist(); this.render(); } else ui.toast('Pontos insuficientes.', 'bad'); }, { small: true, disabled: s.points < cost })));
    }
    return el('div', { class: 'grid cols-2' },
      el('div', { class: 'panel' }, el('h3', {}, `Evoluir atributos · ${s.points} ponto(s)`), list,
        el('p', { class: 'muted', style: { fontSize: '13px' } }, 'Ganhe XP jogando bem (nota, gols e assistências). A cada 600 XP você recebe 1 ponto. Atributos acima de 75 custam mais.')),
      el('div', { class: 'panel' }, el('h3', {}, 'Ficha'), el('div', { class: 'row', style: { marginBottom: '10px' } }, ovrBadge(p.ovr), el('span', { class: 'muted' }, `Potencial ${p.pot} · Valor ${money(p.value)}`)), attrBars(p)));
  }

  tab_club() {
    const s = this.s, w = s.world;
    const club = w.clubs[s.clubId];
    const lu = P.lineupWithPro(w, club);
    const rows = club.squad.map((id) => w.players[id]).filter(Boolean).sort((a, b) => b.ovr - a.ovr);
    return el('div', { class: 'grid cols-2' },
      clubCard(w, club, { lineup: lu }),
      el('div', { class: 'panel' }, el('h3', {}, 'Elenco'), el('table', { class: 'table' }, rows.map((p) => el('tr', { class: p.id === P.PRO_ID ? 'me' : '' },
        el('td', { class: 'strong', style: { color: 'var(--cyan)' } }, POS_PT[p.pos]), el('td', {}, el('b', {}, p.name)), el('td', { class: 'num' }, ovrBadge(p.ovr)), el('td', {}, lu.starters.includes(p.id) ? el('span', { class: 'tag volt' }, 'Titular') : ''))))));
  }

  tab_comps() {
    const s = this.s, w = s.world;
    this.compTab = this.compTab || 'league';
    const sub = el('div', { class: 'tabs', style: { marginBottom: '12px' } }, Object.entries(s.season.comps).map(([k, comp]) => {
      const b = el('button', { class: 'tab' + (this.compTab === k ? ' on' : '') }, el('span', {}, comp.name));
      b.addEventListener('click', () => { this.compTab = k; this.render(); });
      return b;
    }));
    const comp = s.season.comps[this.compTab];
    return el('div', {}, sub, el('div', { class: 'panel' }, compView(w, comp, s.clubId)), el('div', { style: { marginTop: '14px' } }, leadersView(w, comp, s.clubId)),
      el('div', { class: 'panel', style: { marginTop: '14px' } }, el('h3', {}, 'Seus jogos'), fixturesView(w, comp, s.clubId)));
  }

  tab_stats() {
    const s = this.s;
    return el('div', { class: 'panel' }, el('h3', {}, 'Carreira'),
      s.history.length ? el('table', { class: 'table' }, el('tr', {}, ...['Ano', 'Clube', 'Jogos', 'Gols', 'Assist.', 'Nota', 'Geral', 'Títulos'].map((h) => el('th', {}, h))),
        ...s.history.map((h) => el('tr', {}, el('td', {}, String(h.year)), el('td', {}, h.club), el('td', { class: 'num' }, String(h.apps)), el('td', { class: 'num strong' }, String(h.goals)), el('td', { class: 'num' }, String(h.assists)), el('td', { class: 'num' }, String(h.avg)), el('td', { class: 'num' }, String(h.ovr)), el('td', {}, [...h.titles, ...h.awards].join(', ') || '—'))))
        : el('p', { class: 'muted' }, 'Complete sua primeira temporada para ver o histórico.'));
  }

  tab_trophies() {
    const s = this.s;
    const all = [...s.trophies.map((x) => ({ ...x, kind: 'Título' })), ...s.awards.map((x) => ({ ...x, kind: 'Prêmio' }))];
    return el('div', { class: 'panel' }, el('h3', {}, 'Conquistas'),
      all.length ? el('div', { class: 'trophy-case' }, ...all.map((tr) => el('div', { class: 'trophy' }, el('span', { html: tr.kind === 'Título' ? ICONS.trophy : ICONS.star }), el('b', {}, tr.name), el('small', {}, `${tr.kind} · ${tr.year}`)))) : el('p', { class: 'muted' }, 'Nenhuma conquista ainda.'));
  }

  back() {
    if (!this.s && this.step === 'club') { this.step = null; this.render(); return; }
    this.preview?.dispose();
    this.app.mainMenu();
  }
  async exit() { this.preview?.dispose(); }
  update(dt) { this.app.menuBg?.update(dt); }
}
