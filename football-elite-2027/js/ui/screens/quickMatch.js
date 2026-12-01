// Partida rápida: seleção de times, uniformes, estádio, horário, dificuldade e duração.
import { el, pick } from '../../core/util.js';
import { t } from '../../core/i18n.js';
import { getSettings, setSetting, DIFFICULTIES } from '../../core/settings.js';
import { audio } from '../../core/audio.js';
import { ui, header, button, selector, ICONS } from '../ui.js';
import { clubPicker, stadiumOptions } from '../components.js';
import { STADIUMS, TIMES_OF_DAY, pickKits } from '../../data/database.js';

export class QuickMatch {
  constructor(app) {
    this.app = app;
    this.el = el('div', { class: 'screen panelled' });
    const s = getSettings();
    const w = app.world;
    const fav = w.clubs[s.favoriteTeam];
    this.home = { league: fav ? fav.league : 'ENG', clubId: fav ? fav.id : 'KBU', kit: 'home', human: true };
    this.away = { league: 'ESP', clubId: 'RVC', kit: 'away', human: false };
    this.opts = { stadium: -1, time: 'night', difficulty: s.difficulty, half: s.halfLength };
  }

  async enter() {
    this.app.useMenuBg();
    audio.startMusic();
    this.render();
  }

  render() {
    const w = this.app.world;
    this.el.innerHTML = '';
    this.el.appendChild(header(t('PARTIDA RÁPIDA'), () => this.back()));
    const body = el('div', { class: 'screen-body' });
    const sideLabel = (st, label) => {
      const ctl = el('span', { class: 'tag ' + (st.human ? 'volt' : '') }, st.human ? `🎮 ${t('Você')}` : `🤖 ${t('CPU')}`);
      const b = el('button', { class: 'btn small', onclick: () => {
        st.human = !st.human;
        const other = st === this.home ? this.away : this.home;
        if (st.human) other.human = false;
        audio.play('ui', { hi: true });
        this.render();
      } }, el('span', {}, t('Controle')));
      return el('div', { class: 'ts-side-label' }, label, ctl, b);
    };
    const hp = clubPicker(w, this.home, () => this.syncBg());
    hp.prepend(sideLabel(this.home, t('Mandante')));
    const ap = clubPicker(w, this.away, () => {});
    ap.prepend(sideLabel(this.away, t('Visitante')));
    const swap = button('⇄', () => { [this.home, this.away] = [this.away, this.home]; this.render(); this.syncBg(); }, { small: true, cls: 'ts-swap' });
    const randomBtn = button('🎲', () => {
      const ids = Object.keys(w.clubs);
      const a = pick(ids), b = pick(ids.filter((x) => x !== a));
      Object.assign(this.away, { clubId: b, league: w.clubs[b].league });
      if (!this.home.human || Math.random() < 0.5) Object.assign(this.home, { clubId: a, league: w.clubs[a].league });
      this.render();
    }, { small: true });
    body.appendChild(el('div', { class: 'team-select' }, hp, el('div', { class: 'ts-vs' }, 'VS', swap, randomBtn), ap));
    const homeClub = w.clubs[this.home.clubId];
    body.appendChild(el('div', { class: 'match-options' },
      selector(t('Estádio'), stadiumOptions(w, homeClub), this.opts.stadium, (v) => { this.opts.stadium = v; }),
      selector(t('Horário'), TIMES_OF_DAY.map((x) => ({ value: x.id, label: x.name })), this.opts.time, (v) => { this.opts.time = v; }),
      selector(t('Dificuldade'), DIFFICULTIES.map((d, i) => ({ value: i, label: t(d) })), this.opts.difficulty, (v) => { this.opts.difficulty = v; setSetting('difficulty', v); }),
      selector(t('Duração do tempo'), [2, 3, 4, 5, 6, 8, 10].map((m) => ({ value: m, label: `${m} min` })), this.opts.half, (v) => { this.opts.half = v; setSetting('halfLength', v); })));
    body.appendChild(el('div', { class: 'bottom-bar' }, button(t('Jogar partida'), () => this.start(), { primary: true, icon: ICONS.play, cls: 'autofocus' })));
    this.el.appendChild(body);
  }

  syncBg() {
    clearTimeout(this.bgT);
    this.bgT = setTimeout(() => this.app.menuBg?.setClub(this.app.world.clubs[this.home.clubId]), 700);
  }

  start() {
    const app = this.app, w = app.world;
    const home = w.clubs[this.home.clubId], away = w.clubs[this.away.clubId];
    if (home === away) { ui.toast('Escolha dois clubes diferentes', 'bad'); return; }
    let kits = pickKits(home, away, this.home.kit, this.away.kit);
    if (this.home.kit === this.away.kit && home.kits[this.home.kit].shirt === away.kits[this.away.kit].shirt) kits = pickKits(home, away, this.home.kit, 'auto');
    const st = this.opts.stadium;
    const humanTeam = this.home.human ? 0 : this.away.human ? 1 : null;
    const cfg = app.matchConfig(home, away, {
      stadiumIdx: st >= 0 ? st : home.stadium.style, stadiumName: st >= 0 ? STADIUMS[st].name : home.stadium.name,
      time: this.opts.time, difficulty: this.opts.difficulty, halfLength: this.opts.half, humanTeam,
      title: 'Partida rápida', onEnd: () => app.open('quickMatch'),
    });
    cfg.kits = kits;
    app.startMatch(cfg);
  }

  back() { this.app.mainMenu(); }
  update(dt) { this.app.menuBg?.update(dt); }
}
