// Controles virtuais para celular/tablet: analógico flutuante + botões
// contextuais (ataque/defesa), com editor de posição e tamanho.
import { el } from '../core/util.js';
import { input } from '../core/input.js';
import { getSettings, setSetting } from '../core/settings.js';
import { t } from '../core/i18n.js';

export const TOUCH_BUTTONS = [
  // id, ação ataque, rótulo ataque, ação defesa, rótulo defesa, posição padrão (right%, bottom%), tamanho
  { id: 'b1', atk: 'shoot', atkL: 'Chute', def: 'shoot', defL: 'Carrinho', r: 3, b: 7, s: 92, cls: 'main' },
  { id: 'b2', atk: 'pass', atkL: 'Passe', def: 'pass', defL: 'Desarme', r: 18.5, b: 4, s: 76 },
  { id: 'b3', atk: 'through', atkL: 'Lançamento', def: 'through', defL: 'Pressão', r: 16.5, b: 27, s: 62 },
  { id: 'b4', atk: 'lob', atkL: 'Cruzamento', def: 'lob', defL: 'Marcação', r: 3.5, b: 33, s: 62 },
  { id: 'b5', atk: 'skill', atkL: 'Drible', def: 'switch', defL: 'Trocar', r: 29, b: 22, s: 56 },
  { id: 'b6', atk: 'sprint', atkL: 'Corrida', def: 'sprint', defL: 'Corrida', r: 31, b: 4.5, s: 62 },
];

export class TouchControls {
  constructor(root, { editor = false } = {}) {
    this.root = el('div', { class: 'touch-layer' + (editor ? ' editing' : '') });
    root.appendChild(this.root);
    this.editor = editor;
    this.attack = true;
    this.stick = el('div', { class: 'tc-stick' }, el('div', { class: 'tc-knob' }));
    this.stickZone = el('div', { class: 'tc-stick-zone' });
    this.root.appendChild(this.stickZone);
    this.root.appendChild(this.stick);
    this.buttons = {};
    this.active = {};
    const s = getSettings();
    for (const def of TOUCH_BUTTONS) {
      const b = el('div', { class: 'tc-btn ' + (def.cls || ''), 'data-id': def.id }, el('span', { class: 'tc-label' }, t(def.atkL)));
      this.buttons[def.id] = { el: b, def };
      this.root.appendChild(b);
    }
    this.applyLayout();
    this.root.style.opacity = s.touchOpacity;
    this.stickId = null;
    this.bind();
    input.touch.active = true;
  }

  applyLayout() {
    const s = getSettings();
    const lay = s.touchLayout || {};
    for (const { el: b, def } of Object.values(this.buttons)) {
      const p = lay[def.id] || { r: def.r, b: def.b };
      const size = def.s * s.touchScale;
      Object.assign(b.style, { right: p.r + '%', bottom: p.b + '%', width: size + 'px', height: size + 'px' });
    }
  }

  setContext(attack) {
    if (attack === this.attack) return;
    this.attack = attack;
    for (const { el: b, def } of Object.values(this.buttons)) {
      b.querySelector('.tc-label').textContent = t(attack ? def.atkL : def.defL);
      b.classList.toggle('def', !attack);
    }
  }

  bind() {
    const r = this.root;
    const onStart = (e) => {
      for (const tc of e.changedTouches) {
        const target = document.elementFromPoint(tc.clientX, tc.clientY);
        const btn = target && target.closest && target.closest('.tc-btn');
        if (btn) {
          const info = this.buttons[btn.dataset.id];
          if (this.editor) { this.drag = { id: tc.identifier, info, el: btn }; continue; }
          const action = this.attack ? info.def.atk : info.def.def;
          this.active[tc.identifier] = action;
          input.touch.buttons[action] = true;
          btn.classList.add('down');
          if (navigator.vibrate && getSettings().vibration) navigator.vibrate(8);
          continue;
        }
        if (tc.clientX < window.innerWidth * 0.5 && this.stickId == null && !this.editor) {
          this.stickId = tc.identifier;
          this.sx = tc.clientX; this.sy = tc.clientY;
          this.stick.style.left = tc.clientX + 'px';
          this.stick.style.top = tc.clientY + 'px';
          this.stick.classList.add('on');
          this.moveKnob(0, 0);
        }
      }
      e.preventDefault();
    };
    const onMove = (e) => {
      for (const tc of e.changedTouches) {
        if (this.drag && tc.identifier === this.drag.id) {
          const W = window.innerWidth, H = window.innerHeight;
          const size = this.drag.el.offsetWidth;
          const rr = ((W - tc.clientX - size / 2) / W) * 100, bb = ((H - tc.clientY - size / 2) / H) * 100;
          this.drag.el.style.right = rr + '%';
          this.drag.el.style.bottom = bb + '%';
          this.drag.pos = { r: +rr.toFixed(1), b: +bb.toFixed(1) };
        }
        if (tc.identifier === this.stickId) {
          const R = 58;
          let dx = tc.clientX - this.sx, dy = tc.clientY - this.sy;
          const m = Math.hypot(dx, dy);
          if (m > R) {
            // a base acompanha o dedo (analógico flutuante)
            this.sx += dx * (1 - R / m); this.sy += dy * (1 - R / m);
            this.stick.style.left = this.sx + 'px'; this.stick.style.top = this.sy + 'px';
            dx = tc.clientX - this.sx; dy = tc.clientY - this.sy;
          }
          const nx = dx / R, ny = dy / R;
          const mm = Math.hypot(nx, ny);
          const dz = 0.12;
          const k = mm < dz ? 0 : Math.min(1, (mm - dz) / (1 - dz)) / (mm || 1);
          input.touch.move.x = nx * k;
          input.touch.move.y = -ny * k;
          this.moveKnob(dx, dy);
        }
      }
      e.preventDefault();
    };
    const onEnd = (e) => {
      for (const tc of e.changedTouches) {
        if (this.drag && tc.identifier === this.drag.id) {
          if (this.drag.pos) {
            const lay = { ...(getSettings().touchLayout || {}) };
            lay[this.drag.info.def.id] = this.drag.pos;
            setSetting('touchLayout', lay);
          }
          this.drag = null;
        }
        if (tc.identifier === this.stickId) {
          this.stickId = null;
          input.touch.move.x = input.touch.move.y = 0;
          this.stick.classList.remove('on');
        }
        const a = this.active[tc.identifier];
        if (a) {
          delete this.active[tc.identifier];
          if (!Object.values(this.active).includes(a)) input.touch.buttons[a] = false;
          for (const { el: b, def } of Object.values(this.buttons)) if (def.atk === a || def.def === a) b.classList.remove('down');
        }
      }
      e.preventDefault();
    };
    r.addEventListener('touchstart', onStart, { passive: false });
    r.addEventListener('touchmove', onMove, { passive: false });
    r.addEventListener('touchend', onEnd, { passive: false });
    r.addEventListener('touchcancel', onEnd, { passive: false });
  }

  moveKnob(dx, dy) { this.stick.firstChild.style.transform = `translate(${dx}px, ${dy}px)`; }

  resetLayout() { setSetting('touchLayout', null); this.applyLayout(); }

  dispose() {
    input.touch.buttons = {};
    input.touch.move.x = input.touch.move.y = 0;
    this.root.remove();
  }
}
