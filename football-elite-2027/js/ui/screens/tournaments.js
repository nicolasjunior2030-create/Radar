// Modo Campeonatos: ligas, copas nacionais e Copa Continental com tabela,
// chaveamento, artilharia, assistências, calendário e premiação.
import { el, pick } from '../../core/util.js';
import { t } from '../../core/i18n.js';
import { load, save, remove } from '../../core/storage.js';
import { audio } from '../../core/audio.js';
import { ui, header, button, selector, ICONS } from '../ui.js';
import { crestSVG } from '../crest.js';
import { clubCard } from '../components.js';
import * as C from '../../modes/competition.js';
import { simulateMatch } from '../../modes/sim.js';
import { compView, leadersView, fixturesView, nextMatchCard, clubCell } from '../compViews.js';
import { INTL_CUP, pickKits } from '../../data/database.js';

export class Tournaments {
  constructor(app) {
    this.app = app;
    this.el = el('div', { class: 'screen panelled' });
    this.tab = 'home';
  }

  async enter() {
    this.app.useMenuBg();
    this.save = load('tournament');
    this.render();
  }

  get world() { return this.app.world; }

  render() {
    this.el.innerHTML = '';
    if (!this.save) return this.renderNew();
    return this.renderHub();
  }

  // ---------------------------------------------------------------- novo
  renderNew() {
    const w = this.world;
    this.el.appendChild(header(t('CAMPEONATOS'), () => this.back()));
    const body = el('div', { class: 'screen-body' });
    const comps = [];
    for (const L of w.leagues) {
      comps.push({ id: `L-${L.id}`, kind: 'league', name: L.name, sub: '10 clubes · pontos corridos', clubs: L.clubs });
      comps.push({ id: `C-${L.id}`, kind: 'cup', name: L.cup, sub: 'Copa nacional · mata-mata com pênaltis', clubs: L.clubs });
    }
    const contClubs = [...w.leagues.flatMap((L) => [...L.clubs].sort((a, b) => w.clubs[b].rep - w.clubs[a].rep).slice(0, 4)), ...w.guests];
    comps.push({ id: 'CONT', kind: 'groups', name: INTL_CUP.name, sub: 'Internacional · 4 grupos + quartas, semi e final', clubs: contClubs });
    this.choice = this.choice || { comp: comps[comps.length - 1].id, club: null, format: 'double' };
    const comp = comps.find((c) => c.id === this.choice.comp);
    if (!comp.clubs.includes(this.choice.club)) this.choice.club = comp.clubs[0];
    const left = el('div', { class: 'panel' }, el('h3', {}, 'Escolha a competição'));
    const list = el('div', { class: 'grid', style: { gap: '8px' } });
    for (const c of comps) {
      const b = el('button', { class: 'btn' + (c.id === this.choice.comp ? ' primary' : ''), style: { justifyContent: 'space-between' } },
        el('span', {}, c.name), el('small', { class: 'btn-sub', style: c.id === this.choice.comp ? { color: '#071000' } : {} }, c.sub));
      b.addEventListener('click', () => { this.choice.comp = c.id; audio.play('ui', { hi: true }); this.render(); });
      list.appendChild(b);
    }
    left.appendChild(list);
    if (comp.kind === 'league') left.appendChild(el('div', { style: { marginTop: '10px' } }, selector('Formato', [{ value: 'double', label: 'Turno e returno (18 rodadas)' }, { value: 'single', label: 'Turno único (9 rodadas)' }], this.choice.format, (v) => { this.choice.format = v; })));
    const right = el('div', { class: 'panel' }, el('h3', {}, 'Escolha seu clube'),
      selector('Clube', comp.clubs.map((id) => ({ value: id, label: w.clubs[id].name, club: w.clubs[id] })), this.choice.club, (v) => { this.choice.club = v; this.render(); },
        { render: (o) => el('span', { style: { display: 'flex', alignItems: 'center', gap: '8px' } }, el('span', { html: crestSVG(o.club, 26) }), o.label) }),
      el('div', { style: { marginTop: '12px' } }, clubCard(w, w.clubs[this.choice.club])));
    body.appendChild(el('div', { class: 'grid cols-2' }, left, right));
    body.appendChild(el('div', { class: 'bottom-bar' }, button('Iniciar campeonato', () => this.create(comp), { primary: true, icon: ICONS.trophy, cls: 'autofocus' })));
    this.el.appendChild(body);
  }

  create(def) {
    let comp;
    if (def.kind === 'league') comp = C.createLeague(def.id, def.name, def.clubs, { double: this.choice.format === 'double' });
    else if (def.kind === 'cup') comp = C.createCup(def.id, def.name, def.clubs);
    else comp = C.createGroupsCup(def.id, def.name, def.clubs);
    const club = this.world.clubs[this.choice.club];
    this.save = { name: def.name, clubId: club.id, clubName: club.name, comp, created: Date.now(), results: [] };
    save('tournament', this.save);
    ui.toast(`${def.name} iniciado com ${club.name}!`);
    this.tab = 'home';
    this.render();
  }

  // ---------------------------------------------------------------- hub
  renderHub() {
    const w = this.world, sv = this.save, comp = sv.comp;
    const tabs = el('div', { class: 'tabs' }, [['home', 'Visão geral'], ['table', comp.type === 'league' ? 'Classificação' : 'Chaveamento'], ['leaders', 'Artilharia'], ['cal', 'Calendário']].map(([id, l]) => {
      const b = el('button', { class: 'tab' + (this.tab === id ? ' on' : '') }, el('span', {}, l));
      b.addEventListener('click', () => { this.tab = id; audio.play('ui', { hi: true }); this.render(); });
      return b;
    }));
    this.el.appendChild(header(sv.name, () => this.back(), tabs));
    const body = el('div', { class: 'screen-body' });
    if (this.tab === 'home') body.appendChild(this.overview());
    if (this.tab === 'table') body.appendChild(compView(w, comp, sv.clubId));
    if (this.tab === 'leaders') body.appendChild(leadersView(w, comp, sv.clubId));
    if (this.tab === 'cal') body.appendChild(el('div', { class: 'panel' }, el('h3', {}, 'Seus jogos'), fixturesView(w, comp, sv.clubId)));
    this.el.appendChild(body);
  }

  overview() {
    const w = this.world, sv = this.save, comp = sv.comp;
    const box = el('div', { class: 'hub-grid' });
    const left = el('div', { class: 'grid', style: { gap: '16px' } });
    const right = el('div', { class: 'grid', style: { gap: '16px', alignContent: 'start' } });
    if (comp.finished) left.appendChild(this.awards());
    else {
      const fx = C.myFixture(comp, sv.clubId);
      if (fx) {
        left.appendChild(nextMatchCard(w, fx, C.roundLabel(comp), {
          onPlay: button(t('Jogar'), () => this.play(fx), { primary: true, icon: ICONS.play, cls: 'autofocus' }),
          onSim: button(t('Simular'), () => this.finishRound(null)),
        }));
      } else {
        const elim = C.isEliminated(comp, sv.clubId);
        left.appendChild(el('div', { class: 'panel' }, el('h3', {}, elim ? 'Seu clube foi eliminado' : 'Seu clube não joga nesta rodada'),
          el('p', { class: 'muted' }, elim ? 'Acompanhe o restante da competição.' : 'Avance para a próxima rodada.'),
          el('div', { class: 'row' }, button(elim ? 'Simular até o fim' : 'Avançar rodada', () => elim ? this.simToEnd() : this.finishRound(null), { primary: true, cls: 'autofocus' }))));
      }
    }
    // resultados recentes
    const recent = (sv.results || []).slice(-6).reverse();
    left.appendChild(el('div', { class: 'panel' }, el('h3', {}, 'Resultados recentes'),
      recent.length ? el('table', { class: 'table' }, recent.map((r) => el('tr', {}, el('td', { class: 'muted' }, r.round), el('td', {}, clubCell(w, r.h, 18)), el('td', { class: 'num strong' }, `${r.hg} - ${r.ag}${r.pens ? ` (${r.pens[0]}-${r.pens[1]}p)` : ''}`), el('td', {}, clubCell(w, r.a, 18))))) : el('p', { class: 'muted' }, 'Nenhum jogo ainda.')));
    // mini tabela / posição
    if (comp.type === 'league') {
      const rows = C.standings(comp.clubs, comp.rounds);
      const pos = rows.findIndex((r) => r.id === sv.clubId) + 1;
      right.appendChild(el('div', { class: 'panel' }, el('h3', {}, 'Sua posição'), el('div', { class: 'kpi' }, el('small', {}, w.clubs[sv.clubId].name), el('b', {}, `${pos}º · ${rows[pos - 1].pts} pts`))));
    }
    const top = C.topList(comp.stats.goals, w, 3);
    right.appendChild(el('div', { class: 'panel' }, el('h3', {}, 'Artilheiros'), top.length ? el('div', {}, ...top.map((x, i) => el('div', { class: 'news-item' }, el('b', {}, `${i + 1}º `), `${x.p.name} (${w.clubs[x.p.clubId]?.short}) — ${x.v} gols`))) : el('p', { class: 'muted' }, '—')));
    right.appendChild(el('div', { class: 'panel' }, el('h3', {}, 'Opções'),
      button('Abandonar campeonato', async () => { if (await ui.confirm('Abandonar', 'Encerrar este campeonato e apagar o progresso?')) { remove('tournament'); this.save = null; this.render(); } }, { small: true })));
    box.append(left, right);
    return box;
  }

  awards() {
    const w = this.world, comp = this.save.comp;
    const champ = w.clubs[comp.winner];
    const scorer = C.topList(comp.stats.goals, w, 1)[0];
    const assist = C.topList(comp.stats.assists, w, 1)[0];
    const mvp = C.bestPlayer(comp, w, 2);
    const won = comp.winner === this.save.clubId;
    if (won && !this.celebrated) { this.celebrated = true; audio.play('roar', { amount: 1, dur: 5 }); audio.play('horn'); }
    return el('div', { class: 'panel celebrate' },
      el('div', { html: ICONS.trophy, style: { color: 'var(--gold)', transform: 'scale(2.4)', margin: '18px 0' } }),
      el('h2', {}, won ? 'CAMPEÃO!' : 'Competição encerrada'),
      el('div', { style: { margin: '12px 0' } }, el('span', { html: crestSVG(champ, 110) })),
      el('div', { style: { fontFamily: 'var(--font-title)', fontSize: '28px', fontStyle: 'italic', fontWeight: 900, textTransform: 'uppercase' } }, champ.name),
      el('div', { class: 'trophy-case', style: { justifyContent: 'center', marginTop: '18px' } },
        scorer ? el('div', { class: 'trophy' }, el('b', {}, 'Artilheiro'), `${scorer.p.name}`, el('small', {}, `${scorer.v} gols`)) : null,
        assist ? el('div', { class: 'trophy' }, el('b', {}, 'Rei das assistências'), `${assist.p.name}`, el('small', {}, `${assist.v} assist.`)) : null,
        mvp ? el('div', { class: 'trophy' }, el('b', {}, 'Melhor jogador'), `${mvp.p.name}`, el('small', {}, `nota ${mvp.avg.toFixed(2)}`)) : null),
      el('div', { class: 'row', style: { justifyContent: 'center', marginTop: '18px' } },
        button('Novo campeonato', () => { remove('tournament'); this.save = null; this.render(); }, { primary: true })));
  }

  play(fx) {
    const app = this.app, w = this.world;
    const home = w.clubs[fx.h], away = w.clubs[fx.a];
    const human = fx.h === this.save.clubId ? 0 : 1;
    const cfg = app.matchConfig(home, away, {
      humanTeam: human, knockout: !!fx.knockout, title: `${this.save.name} · ${C.roundLabel(this.save.comp)}`,
      time: pick(['day', 'sunset', 'night', 'night']),
      onEnd: (res) => { this.finishRound(res); app.open('tournaments'); },
      onQuit: () => app.open('tournaments'),
    });
    app.startMatch(cfg);
  }

  finishRound(myRes) {
    const w = this.world, sv = this.save, comp = sv.comp;
    const label = C.roundLabel(comp);
    const fx = C.myFixture(comp, sv.clubId);
    if (fx) {
      const res = myRes || simulateMatch(w, w.clubs[fx.h], w.clubs[fx.a], { knockout: !!fx.knockout });
      C.applyResult(comp, fx.ref, res);
      sv.results.push({ round: label, h: fx.h, a: fx.a, hg: res.hg, ag: res.ag, pens: res.pens || (res.shootout ? [res.shootout.kicks[0].filter(Boolean).length, res.shootout.kicks[1].filter(Boolean).length] : null) });
    }
    C.simulateRound(w, comp, sv.clubId);
    C.advance(comp);
    save('tournament', sv);
    if (this.el.isConnected) this.render();
  }

  simToEnd() {
    let n = 0;
    while (!this.save.comp.finished && n++ < 60) this.finishRound(null);
    this.render();
  }

  back() { this.app.mainMenu(); }
  update(dt) { this.app.menuBg?.update(dt); }
}
