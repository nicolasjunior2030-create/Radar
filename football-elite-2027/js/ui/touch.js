// Controles de toque estilo "mobile de futebol": analógico no canto inferior
// esquerdo e grupo de botões circulares no lado direito (Correr no canto).
// Os botões trocam de função entre ataque e defesa. Multitoque completo.
import { el } from '../core/util.js';
import { input } from '../core/input.js';
import { getSettings, setSetting } from '../core/settings.js';
import { t } from '../core/i18n.js';

// Ícones brancos (traço), viewBox 32x32
const IC = {
  shoot: '<path d="M6 22 L20 10" stroke-width="2.6"/><path d="M15 9 L21 9 L21 15" stroke-width="2.6"/><circle cx="24" cy="24" r="4.5" stroke-width="2.2"/><path d="M4 15 L9 15 M3 19 L7 19" stroke-width="2" opacity="0.7"/>',
  pass: '<circle cx="7" cy="16" r="3.2" stroke-width="2.2"/><path d="M12 16 H25" stroke-width="2.6"/><path d="M20 11 L26 16 L20 21" stroke-width="2.6"/>',
  through: '<circle cx="6" cy="24" r="3" stroke-width="2.2"/><path d="M10 21 Q16 6 27 8" stroke-width="2.4" stroke-dasharray="3 3"/><path d="M22 4 L27.5 8 L22.5 12.5" stroke-width="2.4"/>',
  cross: '<circle cx="6" cy="24" r="3" stroke-width="2.2"/><path d="M9 20 Q16 2 26 20" stroke-width="2.4"/><path d="M21.5 17 L26 21.5 L28 15.5" stroke-width="2.4"/>',
  skill: '<path d="M4 24 L10 14 L16 22 L22 10 L27 16" stroke-width="2.6"/><circle cx="27" cy="23" r="3" stroke-width="2.2"/>',
  slide: '<path d="M3 23 H17" stroke-width="2.8"/><path d="M8 23 L14 14 L20 12" stroke-width="2.6"/><circle cx="25" cy="21" r="3.6" stroke-width="2.2"/><path d="M3 27 H12" stroke-width="1.8" opacity="0.6"/>',
  sprint: '<path d="M6 8 L14 16 L6 24" stroke-width="3"/><path d="M15 8 L23 16 L15 24" stroke-width="3"/><path d="M24 10 L28 16 L24 22" stroke-width="2.2" opacity="0.6"/>',
  tackle: '<path d="M5 25 L13 17" stroke-width="2.8"/><path d="M13 17 L19 18" stroke-width="2.8"/><circle cx="24" cy="18" r="4" stroke-width="2.2"/><path d="M20 9 L23 4 M25 10 L29 7" stroke-width="2" opacity="0.7"/>',
  switch: '<path d="M7 12 A9 9 0 0 1 24 10" stroke-width="2.4"/><path d="M24 5 L25 11 L19 11.5" stroke-width="2.4"/><path d="M25 20 A9 9 0 0 1 8 22" stroke-width="2.4"/><path d="M8 27 L7 21 L13 20.5" stroke-width="2.4"/>',
  press: '<path d="M4 9 L12 16 L4 23" stroke-width="2.6"/><path d="M28 9 L20 16 L28 23" stroke-width="2.6"/><circle cx="16" cy="16" r="2.6" stroke-width="2"/>',
  contain: '<path d="M16 4 L26 8 V15 C26 22 21 26 16 28 C11 26 6 22 6 15 V8 Z" stroke-width="2.4"/><path d="M11 16 L15 20 L21 12" stroke-width="2.4"/>',
};

/**
 * Botões: posição do CENTRO em px (escala 1) medida a partir da borda direita (x) e inferior (y).
 * atk/def: ação enviada ao jogo em cada contexto.
 */
export const TOUCH_BUTTONS = [
  { id: 'sprint', x: 58, y: 54, s: 74, atk: ['sprint', 'Correr', 'sprint'], def: ['sprint', 'Correr', 'sprint'] },
  { id: 'shoot', x: 152, y: 120, s: 106, main: true, atk: ['shoot', 'Chutar', 'shoot'], def: ['tackle', 'Desarme', 'tackle'] },
  { id: 'pass', x: 266, y: 62, s: 80, atk: ['pass', 'Passe', 'pass'], def: ['switch', 'Trocar', 'switch'] },
  { id: 'cross', x: 304, y: 166, s: 66, atk: ['lob', 'Cruzamento', 'cross'], def: ['lob', 'Marcação', 'contain'] },
  { id: 'through', x: 208, y: 236, s: 68, atk: ['through', 'Lançamento', 'through'], def: ['through', 'Pressão', 'press'] },
  { id: 'skill', x: 62, y: 196, s: 62, atk: ['skill', 'Drible', 'skill'], def: ['skill', 'Drible', 'skill'], dimDef: true },
  { id: 'slide', x: 376, y: 64, s: 64, atk: ['slide', 'Carrinho', 'slide'], def: ['slide', 'Carrinho', 'slide'], dimAtk: true },
];
export const STICK = { x: 104, y: 104, s: 150 }; // centro a partir da borda esquerda/inferior
const LAYOUT_KEY = 'touchLayout2';

function svgIcon(name) {
  return `<svg viewBox="0 0 32 32" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round">${IC[name] || ''}</svg>`;
}

/** Escala dos controles conforme o tamanho da tela (celular ↔ tablet). */
export function touchScale() {
  const W = window.innerWidth, H = window.innerHeight;
  const base = Math.min(W / 844, H / 390);
  return Math.max(0.72, Math.min(1.35, base)) * (getSettings().touchScale || 1);
}

export class TouchControls {
  constructor(root, { editor = false } = {}) {
    this.root = el('div', { class: 'touch-layer' + (editor ? ' editing' : '') });
    root.appendChild(this.root);
    document.body.classList.add('touch-ui');
    this.editor = editor;
    this.attack = true;
    this.active = new Map();     // touchId -> { action, btn }
    this.stickId = null;
    // analógico fixo no canto inferior esquerdo
    this.stickBase = el('div', { class: 'tc-stick' }, el('div', { class: 'tc-stick-ring' }), el('div', { class: 'tc-stick-arrow' }), el('div', { class: 'tc-knob' }));
    this.root.appendChild(this.stickBase);
    this.buttons = TOUCH_BUTTONS.map((def) => {
      const b = el('div', { class: 'tc-btn' + (def.main ? ' main' : '') + (def.id === 'sprint' ? ' sprint' : ''), 'data-id': def.id },
        el('span', { class: 'tc-icon', html: svgIcon(def.atk[2]) }), el('span', { class: 'tc-label' }, t(def.atk[1])));
      this.root.appendChild(b);
      return { el: b, def };
    });
    this.root.style.opacity = getSettings().touchOpacity;
    this.layout();
    this.setContext(true, true);
    this.onResize = () => this.layout();
    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onResize);
    this.bind();
    input.touch.active = true;
  }

  saved() { return getSettings()[LAYOUT_KEY] || {}; }

  /** Posiciona tudo em px a partir da escala atual (respeita áreas seguras). */
  layout() {
    const sc = this.scale = touchScale();
    const lay = this.saved();
    for (const b of this.buttons) {
      const p = lay[b.def.id] || b.def;
      const size = b.def.s * sc;
      b.cx = p.x * sc; b.cy = p.y * sc; b.r = size / 2;
      Object.assign(b.el.style, {
        width: `${size}px`, height: `${size}px`,
        right: `calc(env(safe-area-inset-right, 0px) + ${b.cx - size / 2}px)`,
        bottom: `calc(env(safe-area-inset-bottom, 0px) + ${b.cy - size / 2}px)`,
        '--ic': `${Math.round(size * (b.def.main ? 0.4 : 0.42))}px`,
      });
    }
    const sp = lay.stick || STICK;
    const ss = STICK.s * sc;
    this.home = { x: sp.x * sc, y: sp.y * sc };
    this.stickR = ss * 0.36;
    Object.assign(this.stickBase.style, { width: `${ss}px`, height: `${ss}px` });
    this.placeStick(this.home.x, window.innerHeight - this.home.y, true);
  }

  /** Centro do analógico em coordenadas de tela. */
  placeStick(x, y, home = false) {
    this.sx = x; this.sy = y;
    this.stickBase.style.left = `${x}px`;
    this.stickBase.style.top = `${y}px`;
    this.stickBase.classList.toggle('moved', !home);
  }

  setContext(attack, force = false) {
    if (attack === this.attack && !force) return;
    this.attack = attack;
    for (const b of this.buttons) {
      const [, label, icon] = attack ? b.def.atk : b.def.def;
      b.el.querySelector('.tc-label').textContent = t(label);
      b.el.querySelector('.tc-icon').innerHTML = svgIcon(icon);
      b.el.classList.toggle('def', !attack);
      b.el.classList.toggle('dim', attack ? !!b.def.dimAtk : !!b.def.dimDef);
    }
  }

  /** Botão sob o toque (teste circular com tolerância, não retangular). */
  hit(x, y) {
    let best = null, bd = 1e9;
    for (const b of this.buttons) {
      const r = b.el.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const d = Math.hypot(x - cx, y - cy);
      if (d < r.width / 2 * 1.12 && d < bd) { bd = d; best = b; }
    }
    return best;
  }

  bind() {
    const r = this.root;
    const start = (e) => {
      for (const tc of e.changedTouches) {
        const x = tc.clientX, y = tc.clientY;
        const btn = this.hit(x, y);
        if (this.editor) {
          const near = Math.hypot(x - this.sx, y - this.sy) < this.stickR * 2;
          if (btn) this.drag = { id: tc.identifier, btn };
          else if (near) this.drag = { id: tc.identifier, stick: true };
          continue;
        }
        if (btn) {
          const action = (this.attack ? btn.def.atk : btn.def.def)[0];
          this.active.set(tc.identifier, { action, btn });
          input.touch.buttons[action] = true;
          input.touch.latch[action] = true;
          btn.el.classList.add('down');
          if (navigator.vibrate && getSettings().vibration) navigator.vibrate(btn.def.main ? 14 : 8);
          continue;
        }
        // analógico: metade esquerda da tela, abaixo do placar
        if (this.stickId == null && x < window.innerWidth * 0.48 && y > window.innerHeight * 0.22) {
          this.stickId = tc.identifier;
          const dh = Math.hypot(x - this.sx, y - this.sy);
          if (dh > this.stickR * 1.6) this.placeStick(x, y); // reposiciona sob o dedo
          this.stickBase.classList.add('on');
          this.moveStick(x, y);
        }
      }
      e.preventDefault();
    };
    const move = (e) => {
      for (const tc of e.changedTouches) {
        if (this.drag && tc.identifier === this.drag.id) { this.dragTo(tc.clientX, tc.clientY); continue; }
        if (tc.identifier === this.stickId) this.moveStick(tc.clientX, tc.clientY);
      }
      e.preventDefault();
    };
    const end = (e) => {
      for (const tc of e.changedTouches) {
        if (this.drag && tc.identifier === this.drag.id) { this.endDrag(); continue; }
        if (tc.identifier === this.stickId) this.releaseStick();
        const a = this.active.get(tc.identifier);
        if (a) {
          this.active.delete(tc.identifier);
          if (![...this.active.values()].some((v) => v.action === a.action)) input.touch.buttons[a.action] = false;
          if (![...this.active.values()].some((v) => v.btn === a.btn)) a.btn.el.classList.remove('down');
        }
      }
      e.preventDefault();
    };
    r.addEventListener('touchstart', start, { passive: false });
    r.addEventListener('touchmove', move, { passive: false });
    r.addEventListener('touchend', end, { passive: false });
    r.addEventListener('touchcancel', end, { passive: false });
    // mouse (para ajustar o layout no computador)
    r.addEventListener('mousedown', (e) => {
      if (!this.editor) return;
      const btn = this.hit(e.clientX, e.clientY);
      if (btn) this.drag = { id: 'mouse', btn };
      else if (Math.hypot(e.clientX - this.sx, e.clientY - this.sy) < this.stickR * 2) this.drag = { id: 'mouse', stick: true };
    });
    this.mm = (e) => { if (this.drag && this.drag.id === 'mouse') this.dragTo(e.clientX, e.clientY); };
    this.mu = () => { if (this.drag && this.drag.id === 'mouse') this.endDrag(); };
    window.addEventListener('mousemove', this.mm);
    window.addEventListener('mouseup', this.mu);
  }

  moveStick(x, y) {
    const R = this.stickR;
    let dx = x - this.sx, dy = y - this.sy;
    const m = Math.hypot(dx, dy);
    if (m > R * 1.35) {
      // a base acompanha o dedo quando ele passa muito do limite
      const k = 1 - (R * 1.35) / m;
      this.placeStick(this.sx + dx * k, this.sy + dy * k);
      dx = x - this.sx; dy = y - this.sy;
    }
    const mm = Math.hypot(dx, dy);
    const cl = Math.min(mm, R);
    const kx = mm > 0 ? (dx / mm) * cl : 0, ky = mm > 0 ? (dy / mm) * cl : 0;
    this.stickBase.querySelector('.tc-knob').style.transform = `translate(${kx}px, ${ky}px)`;
    const n = Math.min(1, mm / R);
    const dz = 0.1;
    const mag = n < dz ? 0 : (n - dz) / (1 - dz);
    input.touch.move.x = mm > 0 ? (dx / mm) * mag : 0;
    input.touch.move.y = mm > 0 ? (-dy / mm) * mag : 0;
    const arrow = this.stickBase.querySelector('.tc-stick-arrow');
    arrow.style.opacity = mag > 0 ? 0.35 + mag * 0.65 : 0;
    arrow.style.transform = `translate(-50%, -50%) rotate(${Math.atan2(dy, dx)}rad)`;
  }

  releaseStick() {
    this.stickId = null;
    input.touch.move.x = input.touch.move.y = 0;
    this.stickBase.classList.remove('on');
    this.stickBase.querySelector('.tc-knob').style.transform = '';
    this.stickBase.querySelector('.tc-stick-arrow').style.opacity = 0;
    this.placeStick(this.home.x, window.innerHeight - this.home.y, true);
  }

  // ---------------------------------------------------------- editor de layout
  dragTo(x, y) {
    const W = window.innerWidth, H = window.innerHeight, sc = this.scale;
    if (this.drag.stick) {
      this.placeStick(x, y);
      this.drag.pos = { x: +(x / sc).toFixed(1), y: +((H - y) / sc).toFixed(1) };
      return;
    }
    const b = this.drag.btn;
    const size = b.def.s * sc;
    b.el.style.right = `${W - x - size / 2}px`;
    b.el.style.bottom = `${H - y - size / 2}px`;
    this.drag.pos = { x: +((W - x) / sc).toFixed(1), y: +((H - y) / sc).toFixed(1) };
  }

  endDrag() {
    if (this.drag.pos) {
      const lay = { ...this.saved() };
      lay[this.drag.stick ? 'stick' : this.drag.btn.def.id] = this.drag.pos;
      setSetting(LAYOUT_KEY, lay);
    }
    this.drag = null;
    this.layout();
  }

  resetLayout() { setSetting(LAYOUT_KEY, null); this.layout(); }

  dispose() {
    input.touch.buttons = {};
    input.touch.move.x = input.touch.move.y = 0;
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('orientationchange', this.onResize);
    window.removeEventListener('mousemove', this.mm);
    window.removeEventListener('mouseup', this.mu);
    document.body.classList.remove('touch-ui');
    this.root.remove();
  }
}
