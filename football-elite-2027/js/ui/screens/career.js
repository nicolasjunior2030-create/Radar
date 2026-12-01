// Modo Carreira (UI): início, elenco, escalação, transferências, finanças,
// competições, calendário, estatísticas e troféus.
import { el, money, pick } from '../../core/util.js';
import { t } from '../../core/i18n.js';
import { remove } from '../../core/storage.js';
import { audio } from '../../core/audio.js';
import { ui, header, button, selector, slider, ICONS } from '../ui.js';
import { crestSVG, kitSVG } from '../crest.js';
import { clubPicker, playerRow, playerInfo, kpi, ovrBadge, clubCard } from '../components.js';
import { compView, leadersView, fixturesView, nextMatchCard, clubCell } from '../compViews.js';
import * as K from '../../modes/career.js';
import * as C from '../../modes/competition.js';
import { FORMATIONS, POS_PT, POSITIONS, effectiveRating, positionFit } from '../../data/database.js';

const TABS = [['home', 'Início'], ['squad', 'Elenco'], ['tactics', 'Escalação'], ['market', 'Transferências'], ['money', 'Finanças'], ['comps', 'Competições'], ['cal', 'Calendário'], ['stats', 'Estatísticas'], ['trophies', 'Troféus']];

export class CareerScreen {
  constructor(app) {
    this.app = app;
    this.el = el('div', { class: 'screen panelled' });
    this.tab = 'home';
    this.filters = { pos: 'ALL', minOvr: 60, maxValue: Infinity, query: '' };
  }

  async enter() {
    this.app.useMenuBg();
    this.c = K.loadCareer();
    if (this.c) this.app.menuBg?.setClub(this.c.world.clubs[this.c.clubId]);
    this.render();
  }

  persist() {
    if (!K.saveCareer(this.c)) ui.toast('Não foi possível salvar (armazenamento cheio ou bloqueado).', 'bad');
  }

  render() {
    this.el.innerHTML = '';
    if (!this.c) return this.renderNew();
    const c = this.c;
    const club = K.myClub(c);
    const tabs = el('div', { class: 'tabs' }, TABS.map(([id, l]) => {
      const b = el('button', { class: 'tab' + (this.tab === id ? ' on' : '') }, el('span', {}, t(l)));
      b.addEventListener('click', () => { this.tab = id; audio.play('ui', { hi: true }); this.render(); });
      return b;
    }));
    this.el.appendChild(header(t('MODO CARREIRA'), () => this.back(), tabs));
    const body = el('div', { class: 'screen-body' });
    body.appendChild(el('div', { class: 'row', style: { marginBottom: '14px' } },
      el('span', { html: crestSVG(club, 48) }),
      el('div', {}, el('div', { style: { fontFamily: 'var(--font-title)', fontStyle: 'italic', fontWeight: 900, fontSize: '24px', textTransform: 'uppercase' } }, club.name),
        el('div', { class: 'muted' }, `${c.managerName} · Temporada ${c.year} · ${C.roundLabel(c.season.comps.league)}`)),
      el('div', { class: 'spacer' }),
      kpi('Orçamento', money(c.budget)), kpi('Folha semanal', money(K.wageBill(c))), kpi('Força', K.strength(c).ovr)));
    const f = this['tab_' + this.tab];
    body.appendChild(f.call(this));
    this.el.appendChild(body);
  }

  // ---------------------------------------------------------------- nova carreira
  renderNew() {
    const w = this.app.world;
    this.el.appendChild(header(t('MODO CARREIRA'), () => this.back()));
    const body = el('div', { class: 'screen-body' });
    const st = this.newState = this.newState || { league: 'BRA', clubId: 'ASA', name: 'Treinador' };
    const nameIn = el('input', { type: 'text', value: st.name, maxlength: 24, placeholder: 'Seu nome' });
    nameIn.addEventListener('input', () => { st.name = nameIn.value; });
    const left = el('div', { class: 'panel' },
      el('h3', {}, 'Nova carreira de técnico'),
      el('p', { class: 'muted' }, 'Assuma um clube, monte o elenco, negocie contratos, administre o orçamento e dispute liga, copa nacional e a Copa Continental Elite temporada após temporada.'),
      el('div', { class: 'field-label' }, 'Nome do treinador'), nameIn);
    const right = clubPicker(w, st, () => {}, { includeGuests: false, kit: false });
    body.appendChild(el('div', { class: 'grid cols-2' }, left, right));
    body.appendChild(el('div', { class: 'bottom-bar' }, button('Começar carreira', () => {
      this.c = K.newCareer(w, st.clubId, st.name.trim() || 'Treinador');
      this.c.clubName = this.c.world.clubs[st.clubId].name;
      this.persist();
      this.app.menuBg?.setClub(this.c.world.clubs[st.clubId]);
      ui.toast('Carreira criada!');
      this.render();
    }, { primary: true, icon: ICONS.briefcase, cls: 'autofocus' })));
    this.el.appendChild(body);
  }

  // ---------------------------------------------------------------- início
  tab_home() {
    const c = this.c, w = c.world;
    const box = el('div', { class: 'hub-grid' });
    const left = el('div', { class: 'grid', style: { gap: '16px', alignContent: 'start' } });
    const right = el('div', { class: 'grid', style: { gap: '16px', alignContent: 'start' } });
    if (c.seasonOver) {
      left.appendChild(el('div', { class: 'panel celebrate' }, el('h2', {}, 'Fim de temporada'), el('p', {}, 'Todas as competições terminaram.'),
        button('Encerrar temporada e começar a próxima', () => this.endSeason(), { primary: true, cls: 'autofocus' })));
    } else {
      const fx = K.nextFixture(c);
      const step = this.stepLabel();
      if (fx) {
        left.appendChild(nextMatchCard(w, fx, step, {
          onPlay: button(t('Jogar'), () => this.play(fx), { primary: true, icon: ICONS.play, cls: 'autofocus' }),
          onSim: button(t('Simular'), () => this.advance(null)),
          extra: el('div', { class: 'row', style: { justifyContent: 'center', marginBottom: '10px' } }, el('span', { class: 'tag' }, `Formação ${K.validLineup(c).formation}`), el('span', { class: 'tag' }, `Estilo: ${{ balanced: 'Equilibrado', attacking: 'Ofensivo', defensive: 'Defensivo' }[c.lineup.tactic || 'balanced']}`)),
        }));
      } else {
        left.appendChild(el('div', { class: 'panel' }, el('h3', {}, step || 'Rodada'), el('p', { class: 'muted' }, 'Seu clube não joga nesta rodada (ou já foi eliminado desta competição).'),
          button('Avançar', () => this.advance(null), { primary: true, cls: 'autofocus' })));
      }
    }
    left.appendChild(el('div', { class: 'panel' }, el('h3', {}, t('Notícias')), ...c.news.slice(0, 8).map((n) => el('div', { class: 'news-item' }, el('b', {}, n.title), el('div', {}, n.text)))));
    const lg = c.season.comps.league;
    const rows = C.standings(lg.clubs, lg.rounds);
    const pos = rows.findIndex((r) => r.id === c.clubId) + 1;
    right.appendChild(el('div', { class: 'panel' }, el('h3', {}, 'Objetivos da diretoria'), ...c.objectives.map((o) => el('div', { class: 'news-item' }, o.text)),
      el('div', { class: 'kpi', style: { marginTop: '8px' } }, el('small', {}, 'Posição atual'), el('b', {}, `${pos}º · ${rows[pos - 1].pts} pts`))));
    if (c.offers.length) right.appendChild(el('div', { class: 'panel' }, el('h3', {}, 'Propostas recebidas'), this.offersList()));
    const recent = c.results.slice(-5).reverse();
    right.appendChild(el('div', { class: 'panel' }, el('h3', {}, 'Últimos jogos'), recent.length ? el('table', { class: 'table' }, recent.map((r) => el('tr', {}, el('td', {}, clubCell(w, r.h, 18)), el('td', { class: 'num strong' }, `${r.hg}-${r.ag}`), el('td', {}, clubCell(w, r.a, 18))))) : el('p', { class: 'muted' }, '—')));
    right.appendChild(el('div', { class: 'panel' }, el('h3', {}, 'Opções'), button('Abandonar carreira', async () => {
      if (await ui.confirm('Abandonar carreira', 'Apagar esta carreira? Esta ação não pode ser desfeita.')) { remove('career'); this.c = null; this.render(); }
    }, { small: true })));
    box.append(left, right);
    return box;
  }

  stepLabel() {
    const st = this.c.season.schedule[this.c.season.idx];
    if (!st) return '';
    const comp = this.c.season.comps[st.comp];
    return `${comp.name} · ${C.roundLabel(comp)}`;
  }

  play(fx) {
    const app = this.app, c = this.c, w = c.world;
    const home = w.clubs[fx.h], away = w.clubs[fx.a];
    const human = fx.h === c.clubId ? 0 : 1;
    const lu = K.validLineup(c);
    const luFor = K.lineupFor(c);
    const cfg = app.matchConfig(home, away, {
      world: w, humanTeam: human, knockout: !!fx.knockout, title: this.stepLabel(),
      lineups: { home: luFor(home.id), away: luFor(away.id) },
      stadiumIdx: home.stadium.style, stadiumName: home.stadium.name, time: pick(['day', 'sunset', 'night', 'night']),
      onEnd: (res) => { this.advance(res); app.open('career'); },
      onQuit: () => app.open('career'),
    });
    cfg.lineups[human ? 'away' : 'home'] = { ...lu, tactic: c.lineup.tactic };
    app.startMatch(cfg);
  }

  advance(res) {
    const c = this.c;
    K.playStep(c, res);
    this.persist();
    if (this.el.isConnected) this.render();
  }

  endSeason() {
    const sum = K.endSeason(this.c);
    this.persist();
    ui.modal({
      title: `Temporada ${sum.year} encerrada`,
      body: el('div', {},
        el('p', {}, `Posição final na liga: ${sum.pos}º lugar.`),
        sum.titles.length ? el('p', { style: { color: 'var(--gold)', fontWeight: 800 } }, `🏆 Títulos: ${sum.titles.join(', ')}`) : el('p', { class: 'muted' }, 'Nenhum título nesta temporada.'),
        el('p', {}, `Objetivo da diretoria: ${sum.met ? '✅ cumprido' : '❌ não cumprido'}.`),
        el('p', {}, `Premiação recebida: ${money(sum.prize)}.`),
        sum.scorer ? el('p', { class: 'muted' }, `Artilheiro da liga: ${sum.scorer.p.name} (${sum.scorer.v} gols).`) : null),
      actions: [{ label: 'Começar nova temporada', primary: true }],
    });
    if (sum.titles.length) { audio.play('roar', { amount: 1.2, dur: 5 }); audio.play('horn'); }
    this.render();
  }

  offersList() {
    const c = this.c, w = c.world;
    return el('div', {}, ...c.offers.map((o) => {
      const p = w.players[o.pid];
      if (!p) return null;
      return el('div', { class: 'news-item' }, el('b', {}, w.clubs[o.club]?.name), ` oferece ${money(o.fee)} por ${p.name} (valor ${money(p.value)})`,
        el('div', { class: 'row', style: { marginTop: '6px' } },
          button('Aceitar', () => { const r = K.acceptOffer(c, o); ui.toast(r.msg, r.ok ? '' : 'bad'); this.persist(); this.render(); }, { small: true, primary: true }),
          button('Recusar', () => { K.rejectOffer(c, o); this.persist(); this.render(); }, { small: true })));
    }));
  }

  // ---------------------------------------------------------------- elenco
  tab_squad() {
    const c = this.c;
    const lu = K.validLineup(c);
    const list = K.squad(c).sort((a, b) => POSITIONS.indexOf(a.pos) - POSITIONS.indexOf(b.pos) || b.ovr - a.ovr);
    const table = el('table', { class: 'table' }, el('tr', {}, ...['Pos', 'Nome', 'Idade', 'GER', 'POT', 'Valor', 'Salário', 'Contrato', 'Jogos', 'Gols', 'Status'].map((h) => el('th', {}, h))));
    for (const p of list) {
      table.appendChild(playerRow(p, {
        onClick: (pl) => this.playerModal(pl),
        me: lu.starters.includes(p.id),
        extra: (pl) => [el('td', {}, money(pl.value)), el('td', {}, money(pl.wage)), el('td', { class: 'num' }, `${pl.contract}a`),
          el('td', { class: 'num' }, String(pl.season?.apps || 0)), el('td', { class: 'num' }, String(pl.season?.goals || 0)),
          el('td', {}, lu.starters.includes(pl.id) ? el('span', { class: 'tag volt' }, 'Titular') : lu.bench.includes(pl.id) ? el('span', { class: 'tag' }, 'Banco') : null, c.listed.includes(pl.id) ? el('span', { class: 'tag hot' }, 'À venda') : null)],
      }));
    }
    return el('div', { class: 'panel' }, el('h3', {}, `Elenco (${list.length}/${K.SQUAD_MAX})`), el('div', { class: 'table-wrap' }, table));
  }

  playerModal(p) {
    const c = this.c;
    const mine = p.clubId === c.clubId;
    const actions = [];
    if (mine) {
      actions.push({ label: c.listed.includes(p.id) ? 'Tirar da lista de venda' : 'Colocar à venda', onClick: () => { K.toggleListed(c, p); this.persist(); this.render(); } });
      actions.push({ label: 'Renovar contrato', onClick: () => { setTimeout(() => this.renewModal(p), 250); } });
    } else {
      actions.push({ label: 'Fazer proposta', primary: true, onClick: () => { setTimeout(() => this.offerModal(p), 250); } });
    }
    actions.push({ label: 'Fechar' });
    ui.modal({ title: p.name, body: playerInfo(c.world, p), actions, wide: true });
  }

  renewModal(p) {
    const c = this.c;
    const demand = K.renewDemand(p);
    let wage = demand, years = 3;
    ui.modal({
      title: `Renovar com ${p.name}`,
      body: el('div', { class: 'grid', style: { gap: '10px' } },
        el('p', {}, `Salário atual: ${money(p.wage)}/sem. O jogador espera algo perto de ${money(demand)}.`),
        slider('Salário semanal', wage, Math.round(demand * 0.6), Math.round(demand * 1.6), 500, (v) => { wage = v; }, (v) => money(v)),
        selector('Duração', [1, 2, 3, 4, 5].map((y) => ({ value: y, label: `${y} ano(s)` })), years, (v) => { years = v; })),
      actions: [{ label: t('Cancelar') }, { label: 'Propor', primary: true, onClick: () => {
        const r = K.renewContract(c, p, wage, years); ui.toast(r.msg, r.ok ? '' : 'bad'); if (r.ok) { this.persist(); this.render(); } else return false;
      } }],
    });
  }

  offerModal(p) {
    const c = this.c;
    const ask = K.askingPrice(c, p);
    let fee = Math.round(p.value / 50000) * 50000;
    const msg = el('p', { class: 'muted' }, `Valor de mercado: ${money(p.value)}. Seu orçamento: ${money(c.budget)}.`);
    ui.modal({
      title: `Proposta por ${p.name}`,
      body: el('div', { class: 'grid', style: { gap: '10px' } }, playerInfo(c.world, p), msg,
        slider('Valor oferecido', fee, Math.round(p.value * 0.5), Math.round(Math.max(p.value * 2, ask * 1.2)), 50000, (v) => { fee = v; }, (v) => money(v))),
      wide: true,
      actions: [{ label: t('Cancelar') }, { label: 'Enviar proposta', primary: true, onClick: () => {
        const r = K.makeOffer(c, p, fee);
        ui.toast(r.msg, r.ok ? '' : 'bad');
        if (!r.ok) return false;
        setTimeout(() => this.contractModal(p, fee), 250);
      } }],
    });
  }

  contractModal(p, fee) {
    const c = this.c;
    const demand = K.wageDemand(c, p);
    let wage = demand, years = 3;
    ui.modal({
      title: `Contrato de ${p.name}`,
      body: el('div', { class: 'grid', style: { gap: '10px' } },
        el('p', {}, `Taxa de transferência acertada: ${money(fee)}. O jogador pede cerca de ${money(demand)} por semana.`),
        slider('Salário semanal', wage, Math.round(demand * 0.6), Math.round(demand * 1.6), 500, (v) => { wage = v; }, (v) => money(v)),
        selector('Duração', [1, 2, 3, 4, 5].map((y) => ({ value: y, label: `${y} ano(s)` })), years, (v) => { years = v; })),
      actions: [{ label: 'Desistir' }, { label: 'Assinar contrato', primary: true, onClick: () => {
        const r = K.signPlayer(c, p, fee, wage, years); ui.toast(r.msg, r.ok ? '' : 'bad');
        if (!r.ok) return false;
        audio.play('horn'); this.persist(); this.render();
      } }],
    });
  }

  // ---------------------------------------------------------------- escalação
  tab_tactics() {
    const c = this.c, w = c.world;
    const lu = K.validLineup(c);
    const slots = FORMATIONS[lu.formation];
    const kit = K.myClub(c).kits.home;
    const board = el('div', { class: 'pitch-board' });
    slots.forEach((s, i) => {
      const p = w.players[lu.starters[i]];
      const x = 50 + s[2] * 42, y = 96 - s[1] * 130;
      const fit = p ? positionFit(p, s[0]) : 0;
      const slot = el('div', { class: 'pb-slot' + (this.selSlot === i ? ' sel' : ''), tabindex: 0, style: { left: `${x}%`, top: `${Math.max(6, y)}%` } },
        el('div', { class: 'pb-shirt', style: { background: kit.shirt, color: kit.shirt2 } }, p ? String(p.number) : '?'),
        el('div', { class: 'pb-name' }, p ? `${p.name} ${p.ovr}` : '—'),
        el('div', { class: 'pb-name', style: { color: fit >= 0.95 ? 'var(--volt)' : fit >= 0.8 ? 'var(--gold)' : 'var(--hot)' } }, POS_PT[s[0]]));
      slot.addEventListener('click', () => { this.selSlot = i; audio.play('ui'); this.render(); });
      board.appendChild(slot);
    });
    const left = el('div', { class: 'panel' }, el('h3', {}, 'Escalação'), board);
    const right = el('div', { class: 'grid', style: { gap: '12px', alignContent: 'start' } });
    right.appendChild(el('div', { class: 'panel grid', style: { gap: '10px' } },
      selector(t('Formação'), Object.keys(FORMATIONS).map((f) => ({ value: f, label: f })), lu.formation, (v) => { K.setFormation(c, v); this.persist(); this.render(); }),
      selector(t('Estilo'), [['balanced', 'Equilibrado'], ['attacking', 'Ofensivo'], ['defensive', 'Defensivo']].map(([v, l]) => ({ value: v, label: t(l) })), lu.tactic || 'balanced', (v) => { lu.tactic = v; c.lineup.tactic = v; this.persist(); }),
      button('Escalação automática', () => { K.setFormation(c, lu.formation); this.persist(); this.render(); }, { small: true }),
      el('div', { class: 'row' }, kpi('Ataque', K.strength(c).att), kpi('Meio', K.strength(c).mid), kpi('Defesa', K.strength(c).def))));
    if (this.selSlot != null) {
      const sp = slots[this.selSlot][0];
      const cands = K.squad(c).filter((p) => !p.injured).sort((a, b) => effectiveRating(b, sp) - effectiveRating(a, sp));
      const list = el('div', { class: 'grid', style: { gap: '6px', maxHeight: '50vh', overflow: 'auto' } });
      for (const p of cands) {
        const card = el('div', { class: 'pcard', tabindex: 0 },
          el('span', { class: 'pc-pos' }, POS_PT[p.pos]),
          el('div', {}, el('div', { class: 'pc-name' }, p.name), el('div', { class: 'pc-sub' }, `${lu.starters.includes(p.id) ? 'Titular' : 'Reserva'} · aptidão ${Math.round(positionFit(p, sp) * 100)}%`)),
          ovrBadge(Math.round(effectiveRating(p, sp))));
        card.addEventListener('click', () => { K.swapLineup(c, this.selSlot, p.id); this.selSlot = null; this.persist(); audio.play('select'); this.render(); });
        list.appendChild(card);
      }
      right.appendChild(el('div', { class: 'panel' }, el('h3', {}, `Escolher ${POS_PT[sp]}`), list));
    } else right.appendChild(el('div', { class: 'panel muted' }, 'Toque numa posição do campo para trocar o jogador.'));
    return el('div', { class: 'grid cols-2' }, left, right);
  }

  // ---------------------------------------------------------------- mercado
  tab_market() {
    const c = this.c;
    const f = this.filters;
    const q = el('input', { type: 'text', value: f.query, placeholder: 'Buscar por nome' });
    q.addEventListener('change', () => { f.query = q.value; this.render(); });
    const filters = el('div', { class: 'match-options', style: { marginTop: 0 } },
      selector('Posição', [{ value: 'ALL', label: 'Todas' }, ...POSITIONS.map((p) => ({ value: p, label: POS_PT[p] }))], f.pos, (v) => { f.pos = v; this.render(); }),
      selector('Geral mínimo', [50, 60, 65, 70, 75, 80, 85].map((v) => ({ value: v, label: String(v) })), f.minOvr, (v) => { f.minOvr = v; this.render(); }),
      selector('Valor máximo', [{ value: Infinity, label: 'Sem limite' }, ...[2e6, 5e6, 10e6, 20e6, 40e6, 80e6].map((v) => ({ value: v, label: money(v) }))], f.maxValue, (v) => { f.maxValue = v; this.render(); }),
      el('div', { class: 'selector' }, el('div', { class: 'sel-label' }, 'Nome'), q));
    const list = K.marketList(c, f);
    const table = el('table', { class: 'table' }, el('tr', {}, ...['Pos', 'Nome', 'Idade', 'GER', 'POT', 'Clube', 'Valor', 'Pedida'].map((h) => el('th', {}, h))));
    for (const p of list) table.appendChild(playerRow(p, { onClick: (pl) => this.playerModal(pl), extra: (pl) => [el('td', {}, clubCell(c.world, pl.clubId, 18)), el('td', {}, money(pl.value)), el('td', { class: 'muted' }, money(K.askingPrice(c, pl)))] }));
    const box = el('div', { class: 'grid', style: { gap: '14px' } },
      el('div', { class: 'panel' }, el('h3', {}, 'Mercado de transferências'), filters),
      c.offers.length ? el('div', { class: 'panel' }, el('h3', {}, 'Propostas recebidas'), this.offersList()) : null,
      el('div', { class: 'panel' }, el('div', { class: 'table-wrap' }, table)));
    return box;
  }

  // ---------------------------------------------------------------- finanças
  tab_money() {
    const c = this.c;
    const bill = K.wageBill(c);
    return el('div', { class: 'grid cols-2' },
      el('div', { class: 'panel grid', style: { gap: '10px' } }, el('h3', {}, 'Resumo financeiro'),
        el('div', { class: 'grid cols-2', style: { gap: '10px' } },
          kpi('Orçamento atual', money(c.budget)), kpi('Folha salarial / semana', money(bill)),
          kpi('Receitas na temporada', money(c.finances.income)), kpi('Despesas na temporada', money(c.finances.expenses)),
          kpi('Valor do elenco', money(K.squad(c).reduce((s, p) => s + p.value, 0))), kpi('Capacidade do estádio', K.myClub(c).stadium.capacity.toLocaleString('pt-BR')))),
      el('div', { class: 'panel' }, el('h3', {}, 'Movimentações recentes'),
        el('table', { class: 'table' }, c.finances.log.slice(0, 16).map((l) => el('tr', {}, el('td', {}, l.what), el('td', { class: 'num strong', style: { color: l.v >= 0 ? 'var(--volt)' : 'var(--hot)' } }, money(l.v)))))));
  }

  tab_comps() {
    const c = this.c, w = c.world;
    this.compTab = this.compTab || 'league';
    const sub = el('div', { class: 'tabs', style: { marginBottom: '12px' } }, Object.entries(c.season.comps).map(([k, comp]) => {
      const b = el('button', { class: 'tab' + (this.compTab === k ? ' on' : '') }, el('span', {}, comp.name));
      b.addEventListener('click', () => { this.compTab = k; this.render(); });
      return b;
    }));
    const comp = c.season.comps[this.compTab];
    return el('div', {}, sub, el('div', { class: 'panel' }, compView(w, comp, c.clubId)), el('div', { style: { marginTop: '14px' } }, leadersView(w, comp, c.clubId)));
  }

  tab_cal() {
    const c = this.c, w = c.world;
    return el('div', { class: 'grid', style: { gap: '14px' } }, ...Object.values(c.season.comps).map((comp) => el('div', { class: 'panel' }, el('h3', {}, comp.name), fixturesView(w, comp, c.clubId))));
  }

  tab_stats() {
    const c = this.c;
    const list = K.squad(c).filter((p) => p.season?.apps).sort((a, b) => (b.season.goals - a.season.goals) || (b.season.assists - a.season.assists));
    const table = el('table', { class: 'table' }, el('tr', {}, ...['Jogador', 'Pos', 'Jogos', 'Gols', 'Assist.', 'Nota média'].map((h) => el('th', {}, h))),
      ...list.map((p) => el('tr', {}, el('td', {}, el('b', {}, p.name)), el('td', {}, POS_PT[p.pos]), el('td', { class: 'num' }, String(p.season.apps)), el('td', { class: 'num strong' }, String(p.season.goals)), el('td', { class: 'num' }, String(p.season.assists)), el('td', { class: 'num' }, (p.season.ratingSum / p.season.apps).toFixed(2)))));
    const hist = el('table', { class: 'table' }, el('tr', {}, ...['Ano', 'Liga', 'Copa', 'Continental', 'Artilheiro', 'Objetivo'].map((h) => el('th', {}, h))),
      ...c.history.map((h) => el('tr', {}, el('td', {}, String(h.year)), el('td', {}, `${h.pos}º`), el('td', {}, h.cup), el('td', {}, h.cont), el('td', {}, h.scorer), el('td', {}, h.objective ? '✅' : '❌'))));
    return el('div', { class: 'grid', style: { gap: '14px' } },
      el('div', { class: 'panel' }, el('h3', {}, `Estatísticas da temporada ${c.year}`), list.length ? el('div', { class: 'table-wrap' }, table) : el('p', { class: 'muted' }, 'Nenhum jogo disputado ainda.')),
      el('div', { class: 'panel' }, el('h3', {}, 'Histórico do clube'), c.history.length ? el('div', { class: 'table-wrap' }, hist) : el('p', { class: 'muted' }, 'Termine a primeira temporada para ver o histórico.')));
  }

  tab_trophies() {
    const c = this.c;
    return el('div', { class: 'panel' }, el('h3', {}, 'Sala de troféus'),
      c.trophies.length ? el('div', { class: 'trophy-case' }, ...c.trophies.map((tr) => el('div', { class: 'trophy' }, el('span', { html: ICONS.trophy }), el('b', {}, tr.name), el('small', {}, String(tr.year))))) : el('p', { class: 'muted' }, 'Ainda sem títulos. Vença a liga, a copa nacional ou a Copa Continental Elite!'));
  }

  back() { this.app.mainMenu(); }
  update(dt) { this.app.menuBg?.update(dt); }
}
