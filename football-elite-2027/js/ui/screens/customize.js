// Personalização: editor de uniformes com prévia 3D, bola e time favorito.
import { el } from '../../core/util.js';
import { t } from '../../core/i18n.js';
import { getSettings, setSetting } from '../../core/settings.js';
import { load, save } from '../../core/storage.js';
import { audio } from '../../core/audio.js';
import { ui, header, button, selector, ICONS } from '../ui.js';
import { allClubOptions } from '../components.js';
import { crestSVG, kitSVG } from '../crest.js';
import { PlayerPreview } from '../preview.js';
import { PATTERNS, SKIN_TONES, HAIR_COLORS } from '../../render/playerModel.js';
import { BALL_DESIGNS } from '../../render/ballModel.js';

const PALETTE = ['#ffffff', '#f2f2f2', '#111111', '#2a2a2a', '#c8102e', '#e31b23', '#8b1e2b', '#ff6a00', '#ff7f11', '#f5c400', '#ffd200', '#e8ff3a',
  '#c8ff2e', '#1f8a3b', '#0d7a3a', '#145c2c', '#19c3c3', '#2bd9ff', '#6cabdd', '#1d5fbf', '#0b4fa8', '#0a2a6b', '#0c1f4a', '#5b2a86', '#7a1e3a', '#ff3d8b', '#d9a520', '#9aa3ad'];

export class Customize {
  constructor(app) {
    this.app = app;
    this.el = el('div', { class: 'screen panelled' });
    this.tab = 'kits';
    const s = getSettings();
    this.clubId = s.favoriteTeam || 'ASA';
    this.kitType = 'home';
  }

  async enter() { this.app.useMenuBg(); this.render(); }

  get club() { return this.app.world.clubs[this.clubId]; }

  look() {
    const k = this.club.kits[this.kitType];
    const gk = this.kitType === 'gk';
    return { skin: SKIN_TONES[2], hair: HAIR_COLORS[1], hairStyle: 0, shirt: k.shirt, shirt2: k.shirt2, pattern: k.pattern, shorts: k.shorts, socks: k.socks, socks2: k.shirt2,
      number: gk ? 1 : 10, numberColor: '#ffffff', boots: '#111111', boots2: '#c8ff2e', gloves: gk ? '#e8ff3a' : null, longSleeve: gk };
  }

  render() {
    this.preview?.dispose();
    this.el.innerHTML = '';
    const tabs = el('div', { class: 'tabs' }, [['kits', 'Uniformes'], ['ball', 'Bola'], ['fav', 'Time favorito']].map(([id, l]) => {
      const b = el('button', { class: 'tab' + (this.tab === id ? ' on' : '') }, el('span', {}, l));
      b.addEventListener('click', () => { this.tab = id; audio.play('ui', { hi: true }); this.render(); });
      return b;
    }));
    this.el.appendChild(header(t('PERSONALIZAÇÃO'), () => this.back(), tabs));
    const body = el('div', { class: 'screen-body' });
    const layout = el('div', { class: 'custom-layout' });
    const pv = el('div', { class: 'preview-3d' });
    layout.appendChild(pv);
    const side = el('div', { class: 'panel' });
    layout.appendChild(side);
    body.appendChild(layout);
    this.el.appendChild(body);
    this.preview = new PlayerPreview(this.app, pv, this.look(), { anim: this.tab === 'ball' ? 'dribble' : 'idle', ball: this.tab === 'ball' });
    if (this.tab === 'kits') this.kitsPanel(side);
    else if (this.tab === 'ball') this.ballPanel(side);
    else this.favPanel(side);
  }

  kitsPanel(side) {
    const club = this.club;
    side.appendChild(el('h3', {}, 'Editor de uniformes'));
    side.appendChild(selector('Clube', allClubOptions(this.app.world), this.clubId, (v) => { this.clubId = v; this.render(); },
      { render: (o) => el('span', { style: { display: 'flex', alignItems: 'center', gap: '8px' } }, el('span', { html: crestSVG(o.club, 24) }), o.label) }));
    side.appendChild(selector('Uniforme', [['home', 'Titular'], ['away', 'Reserva'], ['gk', 'Goleiro']].map(([v, l]) => ({ value: v, label: l })), this.kitType, (v) => { this.kitType = v; this.render(); }));
    const kit = club.kits[this.kitType];
    const shirtPrev = el('div', { html: kitSVG(kit, 90, this.kitType === 'gk' ? 1 : 10), style: { textAlign: 'center' } });
    const refresh = () => { this.preview.setLook(this.look()); shirtPrev.innerHTML = kitSVG(kit, 90, this.kitType === 'gk' ? 1 : 10); };
    side.appendChild(shirtPrev);
    side.appendChild(selector('Padrão da camisa', PATTERNS.map((p, i) => ({ value: i, label: p })), kit.pattern || 0, (v) => { kit.pattern = v; refresh(); }));
    const colorRow = (label, key) => {
      const sw = el('div', { class: 'swatches' });
      const mark = () => sw.querySelectorAll('.swatch').forEach((x) => x.classList.toggle('on', x.dataset.c === kit[key]));
      for (const c of PALETTE) {
        const b = el('button', { class: 'swatch', style: { background: c }, 'data-c': c, title: c });
        b.addEventListener('click', () => { kit[key] = c; mark(); refresh(); audio.play('ui'); });
        sw.appendChild(b);
      }
      const custom = el('input', { type: 'color', value: kit[key], style: { width: '36px', height: '30px', padding: 0, border: 0, background: 'none' } });
      custom.addEventListener('input', () => { kit[key] = custom.value; mark(); refresh(); });
      sw.appendChild(custom);
      mark();
      return [el('div', { class: 'field-label' }, label), sw];
    };
    side.append(...colorRow('Cor principal', 'shirt'), ...colorRow('Cor secundária', 'shirt2'), ...colorRow('Calção', 'shorts'), ...colorRow('Meião', 'socks'));
    side.appendChild(el('div', { class: 'bottom-bar', style: { position: 'static', background: 'none' } },
      button('Restaurar original', () => {
        const orig = this.app.world.originalKits[club.id];
        club.kits[this.kitType] = JSON.parse(JSON.stringify(orig[this.kitType]));
        const custom = load('customKits', {});
        if (custom[club.id]) { delete custom[club.id][this.kitType]; save('customKits', custom); }
        this.render();
      }),
      button(t('Salvar'), () => {
        const custom = load('customKits', {});
        custom[club.id] = { ...(custom[club.id] || {}), [this.kitType]: { ...kit } };
        save('customKits', custom);
        ui.toast('Uniforme salvo! Ele será usado em todas as partidas.');
        if (getSettings().favoriteTeam === club.id) this.app.menuBg?.build(club);
      }, { primary: true })));
  }

  ballPanel(side) {
    side.appendChild(el('h3', {}, 'Bola oficial'));
    side.appendChild(selector('Modelo', BALL_DESIGNS.map((n, i) => ({ value: i, label: n })), getSettings().ball || 0, (v) => {
      setSetting('ball', v);
      this.preview.ball?.setDesign(v);
    }));
    side.appendChild(el('p', { class: 'muted' }, 'A bola escolhida é usada em todas as partidas e no menu. "Noite Laranja" tem melhor visibilidade em jogos noturnos.'));
  }

  favPanel(side) {
    const s = getSettings();
    side.appendChild(el('h3', {}, 'Time favorito'));
    side.appendChild(selector('Clube', allClubOptions(this.app.world), s.favoriteTeam || 'ASA', (v) => {
      setSetting('favoriteTeam', v);
      this.clubId = v;
      this.kitType = 'home';
      this.preview.setLook(this.look());
      clearTimeout(this.bgT);
      this.bgT = setTimeout(() => this.app.menuBg?.setClub(this.app.world.clubs[v]), 600);
    }, { render: (o) => el('span', { style: { display: 'flex', alignItems: 'center', gap: '8px' } }, el('span', { html: crestSVG(o.club, 26) }), o.label) }));
    side.appendChild(el('p', { class: 'muted' }, 'O time favorito aparece no menu principal, é o mandante padrão da Partida Rápida e joga o "Jogo instantâneo".'));
  }

  back() { this.preview?.dispose(); this.app.mainMenu(); }
  async exit() { this.preview?.dispose(); }
  update(dt) { this.app.menuBg?.update(dt); }
}
