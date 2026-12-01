// HUD da partida (DOM): placar, cronômetro, radar, barra de força,
// jogador controlado, faixas de eventos e mensagens de bola parada.
import { el } from '../core/util.js';
import { PITCH } from './constants.js';
import { getSettings } from '../core/settings.js';
import { crestSVG } from '../ui/crest.js';
import { t } from '../core/i18n.js';

export class Hud {
  constructor(root, match, control) {
    this.m = match;
    this.control = control;
    this.root = el('div', { class: 'hud' });
    root.appendChild(this.root);
    const [h, a] = match.teams;
    this.scoreH = el('span', { class: 'sb-score' }, '0');
    this.scoreA = el('span', { class: 'sb-score' }, '0');
    this.clock = el('div', { class: 'sb-clock' }, '00:00');
    this.added = el('div', { class: 'sb-added' }, '');
    this.half = el('div', { class: 'sb-half' }, '1º T');
    const tag = (team) => el('div', { class: 'sb-team' },
      el('span', { class: 'sb-crest', html: crestSVG(team.club, 28) }),
      el('span', { class: 'sb-abbr' }, team.club.short),
      el('span', { class: 'sb-color', style: { background: team.kit.shirt } }));
    this.scoreboard = el('div', { class: 'scoreboard' },
      el('div', { class: 'sb-logo' }, 'FE'),
      tag(h), el('div', { class: 'sb-scores' }, this.scoreH, el('span', { class: 'sb-dash' }, '-'), this.scoreA), tag(a),
      el('div', { class: 'sb-time' }, this.clock, this.added));
    this.root.appendChild(this.scoreboard);
    this.banner = el('div', { class: 'hud-banner' });
    this.root.appendChild(this.banner);
    this.goalFx = el('div', { class: 'goal-fx' });
    this.root.appendChild(this.goalFx);
    this.prompt = el('div', { class: 'hud-prompt' });
    this.root.appendChild(this.prompt);
    this.power = el('div', { class: 'power-bar' }, el('div', { class: 'power-fill' }), el('div', { class: 'power-mark' }));
    this.root.appendChild(this.power);
    this.playerTag = el('div', { class: 'player-tag' },
      el('div', { class: 'pt-num' }), el('div', { class: 'pt-name' }), el('div', { class: 'pt-stam' }, el('div', { class: 'pt-stam-fill' })));
    this.root.appendChild(this.playerTag);
    this.radar = el('canvas', { class: 'radar', width: 210, height: 136 });
    this.root.appendChild(this.radar);
    this.feed = el('div', { class: 'hud-feed' });
    this.root.appendChild(this.feed);
    this.radarT = 0;
    this.lastCtrl = null;
    this.radar.style.display = getSettings().showRadar ? '' : 'none';
  }

  showBanner(text, sub = '', kind = '') {
    this.banner.className = 'hud-banner ' + kind;
    this.banner.innerHTML = '';
    this.banner.appendChild(el('div', { class: 'hb-main' }, text));
    if (sub) this.banner.appendChild(el('div', { class: 'hb-sub' }, sub));
    void this.banner.offsetWidth;
    this.banner.classList.add('show');
    clearTimeout(this.bannerT);
    this.bannerT = setTimeout(() => this.banner.classList.remove('show'), kind === 'goal' ? 3800 : 2200);
  }

  showGoal(team, scorerName, assistName) {
    const col = team.kit.shirt;
    this.goalFx.innerHTML = '';
    this.goalFx.style.setProperty('--team', col);
    this.goalFx.appendChild(el('div', { class: 'gf-stripe' }));
    this.goalFx.appendChild(el('div', { class: 'gf-text' }, t('GOOOL!')));
    this.goalFx.appendChild(el('div', { class: 'gf-scorer' },
      el('span', { class: 'gf-crest', html: crestSVG(team.club, 40) }),
      el('span', {}, scorerName || ''),
      assistName ? el('small', {}, ` · ${t('assistência')}: ${assistName}`) : null));
    void this.goalFx.offsetWidth;
    this.goalFx.classList.add('show');
    clearTimeout(this.goalT);
    this.goalT = setTimeout(() => this.goalFx.classList.remove('show'), 3600);
  }

  feedItem(html) {
    const it = el('div', { class: 'feed-item', html });
    this.feed.prepend(it);
    setTimeout(() => it.classList.add('out'), 4200);
    setTimeout(() => it.remove(), 4800);
    while (this.feed.children.length > 4) this.feed.lastChild.remove();
  }

  update(dt) {
    const m = this.m;
    this.scoreH.textContent = m.teams[0].score;
    this.scoreA.textContent = m.teams[1].score;
    this.clock.textContent = m.state === 'shootout' || m.shootout ? t('Pênaltis') : m.clockText();
    const add = m.added[m.half - 1];
    this.added.textContent = add && m.addedSet ? `+${add}` : '';
    // jogador controlado
    const human = m.teams.find((tm) => tm.human);
    const c = m.pro || human?.controlled;
    if (c) {
      if (c !== this.lastCtrl) {
        this.lastCtrl = c;
        this.playerTag.querySelector('.pt-num').textContent = c.number;
        this.playerTag.querySelector('.pt-name').textContent = c.name;
      }
      this.playerTag.querySelector('.pt-stam-fill').style.width = `${Math.round(c.stamina * 100)}%`;
      this.playerTag.style.display = getSettings().showNames ? '' : 'none';
    } else this.playerTag.style.display = 'none';
    // barra de força
    const ch = this.control?.charge;
    if (ch) {
      this.power.classList.add('show');
      const pw = Math.min(1, 0.2 + ch.t / 0.9 * 0.8);
      this.power.firstChild.style.width = `${pw * 100}%`;
      this.power.firstChild.style.background = pw > 0.88 ? '#ff3d6e' : 'linear-gradient(90deg,#c8ff2e,#2bd9ff)';
    } else this.power.classList.remove('show');
    // instruções de bola parada
    const pr = this.control?.prompt || '';
    if (pr !== this.lastPrompt) {
      this.lastPrompt = pr;
      this.prompt.textContent = t(pr);
      this.prompt.classList.toggle('show', !!pr);
    }
    this.radarT += dt;
    if (this.radarT > 1 / 15 && getSettings().showRadar) { this.radarT = 0; this.drawRadar(); }
  }

  drawRadar() {
    const c = this.radar, g = c.getContext('2d');
    const W = c.width, H = c.height;
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(6,12,24,0.55)';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,255,255,0.35)';
    g.lineWidth = 1;
    const pad = 6;
    const sx = (W - pad * 2) / PITCH.L, sz = (H - pad * 2) / PITCH.W;
    const X = (x) => pad + (x + PITCH.HL) * sx, Z = (z) => pad + (z + PITCH.HW) * sz;
    g.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
    g.beginPath(); g.moveTo(W / 2, pad); g.lineTo(W / 2, H - pad); g.stroke();
    g.beginPath(); g.arc(W / 2, H / 2, PITCH.CIRCLE_R * sx, 0, Math.PI * 2); g.stroke();
    g.strokeRect(pad, Z(-PITCH.BOX_HW), PITCH.BOX_D * sx, PITCH.BOX_HW * 2 * sz);
    g.strokeRect(W - pad - PITCH.BOX_D * sx, Z(-PITCH.BOX_HW), PITCH.BOX_D * sx, PITCH.BOX_HW * 2 * sz);
    const m = this.m;
    for (const t of m.teams) {
      for (const p of t.players) {
        if (p.sentOff) continue;
        g.fillStyle = t.kit.shirt;
        g.strokeStyle = t.idx === 0 ? '#ffffff' : '#000000';
        g.beginPath();
        g.arc(X(p.pos.x), Z(p.pos.z), p.controlled ? 4.6 : 3.4, 0, Math.PI * 2);
        g.fill(); g.stroke();
        if (p.controlled && t.human) {
          g.strokeStyle = '#c8ff2e'; g.lineWidth = 2;
          g.beginPath(); g.arc(X(p.pos.x), Z(p.pos.z), 7, 0, Math.PI * 2); g.stroke(); g.lineWidth = 1;
        }
      }
    }
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(X(m.ball.pos.x), Z(m.ball.pos.z), 2.6, 0, Math.PI * 2); g.fill();
  }

  dispose() { this.root.remove(); clearTimeout(this.bannerT); clearTimeout(this.goalT); }
}
