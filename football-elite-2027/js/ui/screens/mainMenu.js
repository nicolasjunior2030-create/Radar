// Menu principal: estádio 3D ao fundo + lista de modos + cartões em destaque.
import { el, pick } from '../../core/util.js';
import { audio } from '../../core/audio.js';
import { t } from '../../core/i18n.js';
import { getSettings } from '../../core/settings.js';
import { load } from '../../core/storage.js';
import { ui, button, ICONS, LOGO_BIG } from '../ui.js';
import { crestSVG } from '../crest.js';
import { clubList } from '../../data/database.js';
import { input } from '../../core/input.js';

const ITEMS = [
  { id: 'play', label: 'JOGAR', icon: ICONS.play, desc: 'Comece a jogar agora ou continue de onde parou' },
  { id: 'quick', label: 'PARTIDA RÁPIDA', icon: ICONS.ball, desc: 'Escolha times, estádio, uniformes e dificuldade' },
  { id: 'career', label: 'MODO CARREIRA', icon: ICONS.briefcase, desc: 'Gerencie um clube: elenco, transferências e títulos' },
  { id: 'pro', label: 'MODO JOGADOR', icon: ICONS.user, desc: 'Crie seu craque e construa sua carreira' },
  { id: 'cups', label: 'CAMPEONATOS', icon: ICONS.trophy, desc: 'Ligas, copas nacionais e a Copa Continental' },
  { id: 'custom', label: 'PERSONALIZAÇÃO', icon: ICONS.brush, desc: 'Uniformes, bola e time favorito' },
  { id: 'settings', label: 'CONFIGURAÇÕES', icon: ICONS.gear, desc: 'Gráficos, áudio, controles, câmera e idioma' },
];

export class MainMenu {
  constructor(app) {
    this.app = app;
    this.el = el('div', { class: 'screen main-menu' });
  }

  async enter() {
    const app = this.app;
    app.useMenuBg();
    audio.startMusic();
    const career = load('career');
    const pro = load('pro');
    const tour = load('tournament');
    this.el.appendChild(el('div', { class: 'mm-logo', html: LOGO_BIG }));
    this.list = el('nav', { class: 'mm-list' });
    ITEMS.forEach((it, i) => {
      const b = el('button', { class: 'mm-item ' + it.id + (i === 0 ? ' autofocus' : ''), style: { animationDelay: `${0.08 + i * 0.06}s` } },
        el('span', { class: 'mm-icon', html: it.icon }), el('span', {}, t(it.label)), el('span', { class: 'mm-desc' }, it.desc));
      b.addEventListener('click', () => { audio.unlock(); audio.play('select'); this.choose(it.id); });
      b.addEventListener('mouseenter', () => audio.play('ui', { vol: 0.4 }));
      b.addEventListener('focus', () => audio.play('ui', { vol: 0.3 }));
      this.list.appendChild(b);
    });
    this.el.appendChild(this.list);
    // cartões em destaque
    const feat = el('div', { class: 'mm-feature' });
    const world = app.world;
    if (career) {
      const c = world.clubs[career.clubId] || career.clubs?.[career.clubId];
      feat.appendChild(this.card('Modo Carreira', career.clubName || 'Carreira', `Temporada ${career.season} · ${career.managerName || ''}`, () => app.open('career'), c));
    }
    if (pro) feat.appendChild(this.card('Modo Jogador', pro.name, `${pro.clubName || ''} · Geral ${pro.ovr || ''}`, () => app.open('pro'), world.clubs[pro.clubId]));
    if (tour) feat.appendChild(this.card('Campeonato em andamento', tour.name, `${tour.clubName || ''}`, () => app.open('tournaments'), world.clubs[tour.clubId]));
    // clássico da semana
    const big = clubList(world).filter((c) => c.rep >= 80);
    const h = pick(big), a = pick(big.filter((c) => c !== h));
    feat.appendChild(this.card('Clássico da semana', `${h.short} x ${a.short}`, `${h.name} recebe ${a.name}`, () => {
      app.startMatch(app.matchConfig(h, a, { humanTeam: 0, onEnd: () => app.mainMenu(), title: 'Clássico da semana' }));
    }, h, a));
    this.el.appendChild(feat);
    // topo e rodapé
    const s = getSettings();
    const fav = world.clubs[s.favoriteTeam];
    this.el.appendChild(el('div', { class: 'mm-top' },
      fav ? el('span', { class: 'chip' }, el('span', { html: crestSVG(fav, 22) }), el('span', {}, fav.name)) : null,
      el('span', { class: 'chip' }, el('span', {}, input.lastDevice === 'gamepad' ? '🎮 Controle' : ('ontouchstart' in window ? '👆 Toque' : '⌨️ Teclado')))));
    const news = [
      'Kingsbridge United e Ravenshaw City fazem o clássico do fim de semana',
      'Real Valdoria lidera a Liga Ibérica com ataque mais positivo',
      'Atlético Serra Azul confirma reforço para a Copa Continental Elite',
      'Mercado aberto: clubes preparam propostas para jovens promessas',
      'Arena Aurora recebe a final da Copa Continental Elite 2027',
    ];
    this.el.appendChild(el('footer', { class: 'mm-footer' },
      el('span', {}, el('span', { class: 'kbd' }, '↑↓'), 'Navegar'),
      el('span', {}, el('span', { class: 'kbd' }, 'Enter'), 'Selecionar'),
      el('div', { class: 'mm-ticker' }, el('span', {}, news.join('   ✦   '))),
      el('span', {}, 'v1.0 · Edição 2027')));
  }

  card(kicker, title, sub, onClick, c1, c2) {
    const c = el('div', { class: 'feat-card focusable', tabindex: 0 },
      el('div', { class: 'fc-kicker' }, kicker),
      el('div', { class: 'fc-row' },
        c1 ? el('span', { html: crestSVG(c1, 44) }) : null,
        c2 ? el('span', { html: crestSVG(c2, 44) }) : null,
        el('div', {}, el('div', { class: 'fc-title' }, title), el('div', { class: 'fc-sub' }, sub))));
    c.addEventListener('click', () => { audio.unlock(); audio.play('select'); onClick(); });
    c.addEventListener('keydown', (e) => { if (e.code === 'Enter' || e.code === 'Space') onClick(); });
    return c;
  }

  choose(id) {
    const app = this.app;
    switch (id) {
      case 'play': this.playMenu(); break;
      case 'quick': app.open('quickMatch'); break;
      case 'career': app.open('career'); break;
      case 'pro': app.open('pro'); break;
      case 'cups': app.open('tournaments'); break;
      case 'custom': app.open('customize'); break;
      case 'settings': app.open('settings'); break;
      default: break;
    }
  }

  playMenu() {
    const app = this.app;
    if (this.sub) { this.sub.remove(); this.sub = null; }
    this.list.style.display = 'none';
    const close = () => { this.sub?.remove(); this.sub = null; this.list.style.display = ''; ui.focusFirst(); };
    const opts = [];
    opts.push(button(t('Jogo instantâneo'), () => this.instant(), { primary: true, cls: 'autofocus', icon: ICONS.bolt, sub: 'Seu time favorito contra um rival sorteado' }));
    if (load('career')) opts.push(button(t('Continuar carreira'), () => app.open('career'), { icon: ICONS.briefcase }));
    if (load('pro')) opts.push(button(t('Continuar Modo Jogador'), () => app.open('pro'), { icon: ICONS.user }));
    if (load('tournament')) opts.push(button(t('Continuar campeonato'), () => app.open('tournaments'), { icon: ICONS.trophy }));
    opts.push(button(t('Voltar'), close, { icon: ICONS.back }));
    this.sub = el('div', { class: 'sub-menu' }, el('h2', { style: { fontSize: '34px', marginBottom: '6px' } }, t('JOGAR')), ...opts);
    this.el.appendChild(this.sub);
    this.closeSub = close;
    ui.focusFirst();
  }

  instant() {
    const app = this.app;
    const world = app.world;
    const s = getSettings();
    const clubs = clubList(world);
    const home = world.clubs[s.favoriteTeam] || pick(clubs.filter((c) => c.rep >= 78));
    const away = pick(clubs.filter((c) => c !== home && Math.abs(c.rep - home.rep) < 10));
    app.startMatch(app.matchConfig(home, away, { humanTeam: 0, time: pick(['day', 'sunset', 'night']), onEnd: () => app.mainMenu(), title: 'Jogo instantâneo' }));
  }

  back() { if (this.sub) this.closeSub(); }

  update(dt) { this.app.menuBg?.update(dt); }
}
