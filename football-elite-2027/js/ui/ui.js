// Gerenciador de telas, transições cinematográficas e componentes de interface.
import { el } from '../core/util.js';
import { audio } from '../core/audio.js';
import { input } from '../core/input.js';
import { t } from '../core/i18n.js';

class UIManager {
  constructor() {
    this.root = document.getElementById('ui');
    this.transition = document.getElementById('transition');
    this.current = null;
    this.busy = false;
    input.on((type, data) => this.onInput(type, data));
  }

  async go(screen, { instant = false } = {}) {
    if (this.busy) return;
    this.busy = true;
    try {
      if (!instant) await this.wipeIn();
      if (this.current) { try { await this.current.exit?.(); } catch (e) { console.error(e); } this.current.el?.remove(); }
      this.current = screen;
      if (screen.el) this.root.appendChild(screen.el);
      await screen.enter?.();
      this.focusFirst();
      if (!instant) await this.wipeOut();
    } finally { this.busy = false; }
  }

  wipeIn() {
    return new Promise((res) => {
      this.transition.classList.remove('out');
      this.transition.classList.add('in');
      audio.play('select', { vol: 0.5 });
      setTimeout(res, 430);
    });
  }

  wipeOut() {
    return new Promise((res) => {
      this.transition.classList.remove('in');
      this.transition.classList.add('out');
      setTimeout(() => { this.transition.classList.remove('out'); res(); }, 520);
    });
  }

  update(dt) { this.current?.update?.(dt); }

  // navegação por teclado/controle nos menus
  focusables() {
    const scope = this.root.querySelector('.modal-layer:last-child') || this.root;
    return [...scope.querySelectorAll('button:not([disabled]), .focusable, input, select')].filter((e) => e.offsetParent !== null && !e.closest('.hud'));
  }

  focusFirst() {
    const f = this.focusables();
    const pref = f.find((e) => e.classList.contains('autofocus')) || f[0];
    if (pref && !('ontouchstart' in window)) pref.focus({ preventScroll: true });
  }

  onInput(type, data) {
    if (this.current?.captureInput) return;
    if (type === 'nav') {
      const f = this.focusables();
      if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (data === 'confirm') { document.activeElement?.click?.(); return; }
      if (data === 'back') { this.current?.back?.(); return; }
      const next = this.spatial(f, i, data);
      if (next) { next.focus(); next.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); audio.play('ui'); }
    } else if (type === 'key') {
      if (data === 'Escape' || data === 'Backspace') {
        const tag = document.activeElement?.tagName;
        if (data === 'Backspace' && (tag === 'INPUT' || tag === 'TEXTAREA')) return;
        this.current?.back?.();
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(data) && !this.current?.gameActive) {
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' && document.activeElement.type === 'range' && (data === 'ArrowLeft' || data === 'ArrowRight')) return;
        const f = this.focusables();
        const i = f.indexOf(document.activeElement);
        const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
        const next = this.spatial(f, i, map[data]);
        if (next) { next.focus(); audio.play('ui'); }
      }
    }
  }

  spatial(list, i, dir) {
    if (i < 0) return list[0];
    const cur = list[i].getBoundingClientRect();
    const cx = cur.left + cur.width / 2, cy = cur.top + cur.height / 2;
    let best = null, bd = 1e9;
    for (const e of list) {
      if (e === list[i]) continue;
      const r = e.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const dx = x - cx, dy = y - cy;
      let ok = false;
      if (dir === 'up') ok = dy < -4; if (dir === 'down') ok = dy > 4;
      if (dir === 'left') ok = dx < -4; if (dir === 'right') ok = dx > 4;
      if (!ok) continue;
      const primary = dir === 'up' || dir === 'down' ? Math.abs(dy) : Math.abs(dx);
      const secondary = dir === 'up' || dir === 'down' ? Math.abs(dx) : Math.abs(dy);
      const d = primary + secondary * 2.2;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  // -------------------------------------------------------- componentes
  toast(msg, kind = '') {
    const tEl = el('div', { class: 'toast ' + kind }, msg);
    document.body.appendChild(tEl);
    requestAnimationFrame(() => tEl.classList.add('show'));
    setTimeout(() => { tEl.classList.remove('show'); setTimeout(() => tEl.remove(), 400); }, 2600);
  }

  modal({ title, body, actions = [], wide = false, onClose }) {
    const layer = el('div', { class: 'modal-layer' });
    const close = () => { layer.classList.add('closing'); setTimeout(() => layer.remove(), 220); onClose && onClose(); };
    const box = el('div', { class: 'modal' + (wide ? ' wide' : '') },
      title ? el('h2', { class: 'modal-title' }, title) : null,
      el('div', { class: 'modal-body' }, body),
      actions.length ? el('div', { class: 'modal-actions' }, actions.map((a) => button(a.label, () => { if (a.onClick?.() !== false) close(); }, { primary: a.primary, icon: a.icon }))) : null);
    layer.appendChild(box);
    layer.addEventListener('click', (e) => { if (e.target === layer && actions.length < 2) close(); });
    this.root.appendChild(layer);
    requestAnimationFrame(() => { layer.classList.add('show'); this.focusFirst(); });
    return { close, layer };
  }

  confirm(title, text) {
    return new Promise((res) => {
      this.modal({ title, body: el('p', {}, text), actions: [
        { label: t('Cancelar'), onClick: () => res(false) },
        { label: t('Confirmar'), primary: true, onClick: () => res(true) },
      ] });
    });
  }
}

export let ui = null;
export function initUI() { ui = new UIManager(); return ui; }

// ---------------------------------------------------------------- helpers
export function button(label, onClick, { primary = false, icon = null, cls = '', small = false, disabled = false, sub = null } = {}) {
  const b = el('button', { class: `btn ${primary ? 'primary' : ''} ${small ? 'small' : ''} ${cls}`, disabled },
    icon ? el('span', { class: 'btn-icon', html: icon }) : null,
    el('span', { class: 'btn-label' }, label),
    sub ? el('small', { class: 'btn-sub' }, sub) : null);
  b.addEventListener('click', (e) => { e.stopPropagation(); audio.unlock(); audio.play(primary ? 'select' : 'ui', { hi: true }); onClick && onClick(e); });
  b.addEventListener('mouseenter', () => audio.play('ui', { vol: 0.35 }));
  return b;
}

export function header(title, onBack, extra = null) {
  return el('header', { class: 'screen-header' },
    onBack ? button('', onBack, { cls: 'back-btn', icon: ICONS.back }) : null,
    el('div', { class: 'sh-title' }, el('span', { class: 'sh-mark' }), el('h1', {}, title)),
    el('div', { class: 'sh-extra' }, extra),
    el('div', { class: 'sh-brand', html: LOGO_SMALL }));
}

export function selector(label, options, value, onChange, { render = null } = {}) {
  let idx = Math.max(0, options.findIndex((o) => o.value === value));
  const valEl = el('div', { class: 'sel-value' });
  const draw = () => {
    valEl.innerHTML = '';
    const o = options[idx];
    if (render) valEl.appendChild(render(o)); else valEl.textContent = o.label;
  };
  const go = (d) => { idx = (idx + d + options.length) % options.length; draw(); audio.play('ui'); onChange(options[idx].value, options[idx]); };
  const wrap = el('div', { class: 'selector focusable', tabindex: 0 },
    el('div', { class: 'sel-label' }, label),
    el('div', { class: 'sel-row' },
      el('button', { class: 'sel-arrow', tabindex: -1, onclick: (e) => { e.stopPropagation(); go(-1); }, html: ICONS.left }),
      valEl,
      el('button', { class: 'sel-arrow', tabindex: -1, onclick: (e) => { e.stopPropagation(); go(1); }, html: ICONS.right })));
  wrap.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); go(-1); }
    if (e.code === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); go(1); }
  });
  wrap.setValue = (v) => { idx = Math.max(0, options.findIndex((o) => o.value === v)); draw(); };
  wrap.nav = go;
  draw();
  return wrap;
}

export function slider(label, value, min, max, step, onChange, fmt = (v) => v) {
  const out = el('span', { class: 'sl-val' }, fmt(value));
  const inp = el('input', { type: 'range', min, max, step, value });
  inp.addEventListener('input', () => { out.textContent = fmt(+inp.value); onChange(+inp.value); });
  return el('label', { class: 'slider' }, el('span', { class: 'sl-label' }, label), inp, out);
}

export function toggle(label, value, onChange) {
  const b = el('button', { class: 'toggle' + (value ? ' on' : '') }, el('span', { class: 'tg-label' }, label), el('span', { class: 'tg-switch' }, el('i')));
  b.addEventListener('click', () => { value = !value; b.classList.toggle('on', value); audio.play('ui', { hi: value }); onChange(value); });
  return b;
}

export function statBar(label, v, max = 100, color = null) {
  const pct = Math.max(0, Math.min(100, (v / max) * 100));
  return el('div', { class: 'statbar' },
    el('span', { class: 'stb-label' }, label),
    el('div', { class: 'stb-track' }, el('div', { class: 'stb-fill', style: { width: pct + '%', background: color || ratingColor(v) } })),
    el('span', { class: 'stb-val' }, String(Math.round(v))));
}

export function ratingColor(v) {
  if (v >= 85) return 'linear-gradient(90deg,#c8ff2e,#7dff5c)';
  if (v >= 75) return 'linear-gradient(90deg,#7dff5c,#2bd9ff)';
  if (v >= 65) return 'linear-gradient(90deg,#ffd24a,#ffb02e)';
  return 'linear-gradient(90deg,#ff8a3d,#ff3d6e)';
}

export const ICONS = {
  back: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M15 4 L7 12 L15 20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  left: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M15 5 L8 12 L15 19" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>',
  right: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M9 5 L16 12 L9 19" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M7 4 L20 12 L7 20 Z" fill="currentColor"/></svg>',
  ball: '<svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.5 L16 10.3 L14.5 15 L9.5 15 L8 10.3 Z" fill="currentColor"/><path d="M12 7.5 V3 M16 10.3 L20.5 8.6 M14.5 15 L17.6 19 M9.5 15 L6.4 19 M8 10.3 L3.5 8.6" stroke="currentColor" stroke-width="1.6"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M7 3 H17 V9 C17 12 14.8 14 12 14 C9.2 14 7 12 7 9 Z M7 5 H3 V7 C3 9 5 10.5 7 10.5 M17 5 H21 V7 C21 9 19 10.5 17 10.5 M12 14 V18 M8 21 H16 L15 18 H9 Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  briefcase: '<svg viewBox="0 0 24 24" width="24" height="24"><rect x="3" y="7" width="18" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 7 V4.5 H15 V7 M3 12.5 H21" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  user: '<svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21 C4.8 16.5 8 14.5 12 14.5 C16 14.5 19.2 16.5 20 21" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  brush: '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M14.5 4.5 L19.5 9.5 L11 18 L6 13 Z M6 13 C3.5 14 3.5 17 2.5 20.5 C6 19.5 9 19.5 11 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  gear: '<svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5 V5.5 M12 18.5 V21.5 M2.5 12 H5.5 M18.5 12 H21.5 M5.3 5.3 L7.4 7.4 M16.6 16.6 L18.7 18.7 M5.3 18.7 L7.4 16.6 M16.6 7.4 L18.7 5.3" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M13.5 2 L5 13.5 H11 L9.5 22 L19 9.5 H13 Z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 24 24" width="22" height="22"><rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor"/></svg>',
  star: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 2.5 L14.8 8.6 L21.5 9.3 L16.4 13.8 L17.9 20.4 L12 17 L6.1 20.4 L7.6 13.8 L2.5 9.3 L9.2 8.6 Z" fill="currentColor"/></svg>',
  stadium: '<svg viewBox="0 0 24 24" width="24" height="24"><ellipse cx="12" cy="14" rx="10" ry="6" fill="none" stroke="currentColor" stroke-width="2"/><ellipse cx="12" cy="14" rx="5" ry="2.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M2 14 V9 C2 6 7 4 12 4 C17 4 22 6 22 9 V14" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
};

export const LOGO_SMALL = `<svg viewBox="0 0 220 44" width="150" height="30" aria-label="Football Elite 2027"><g transform="translate(2 2)">
<path d="M18 0 L36 6 V20 C36 30 28 37 18 40 C8 37 0 30 0 20 V6 Z" fill="#c8ff2e"/><path d="M18 5 L31 9.5 V20 C31 27 26 32 18 34.5 C10 32 5 27 5 20 V9.5 Z" fill="#070a12"/>
<path d="M11 12 H25 L23.5 16 H15.8 L15.2 18.4 H21.8 L20.6 21.8 H14.3 L12.8 28 H8.6 Z" fill="#c8ff2e"/></g>
<text x="46" y="21" font-family="Barlow Condensed, Arial Narrow, sans-serif" font-weight="800" font-style="italic" font-size="21" fill="#fff" letter-spacing="0.5">FOOTBALL ELITE</text>
<text x="46" y="39" font-family="Barlow Condensed, Arial Narrow, sans-serif" font-weight="800" font-style="italic" font-size="15" fill="#c8ff2e" letter-spacing="3">2027</text></svg>`;

export const LOGO_BIG = `<svg viewBox="0 0 520 190" class="logo-big" aria-label="Football Elite 2027">
<defs><linearGradient id="lgA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8ff6a"/><stop offset="1" stop-color="#8ee000"/></linearGradient>
<linearGradient id="lgB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#b9c6dc"/></linearGradient>
<filter id="lgGlow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
<g transform="translate(8 14)" filter="url(#lgGlow)">
<path d="M70 0 L140 22 V78 C140 118 110 146 70 160 C30 146 0 118 0 78 V22 Z" fill="url(#lgA)"/>
<path d="M70 14 L126 31 V78 C126 110 102 132 70 144 C38 132 14 110 14 78 V31 Z" fill="#070a12"/>
<path d="M42 44 H100 L93 62 H62 L59.5 72 H86 L80.5 88 H55 L48.5 116 H31 Z" fill="url(#lgA)"/>
<path d="M96 92 H118 L115 99 H93 Z M90 106 H112 L109 113 H87 Z" fill="#2bd9ff"/></g>
<text x="168" y="86" font-family="Barlow Condensed, Arial Narrow, sans-serif" font-weight="900" font-style="italic" font-size="78" fill="url(#lgB)" letter-spacing="1">FOOTBALL</text>
<text x="168" y="148" font-family="Barlow Condensed, Arial Narrow, sans-serif" font-weight="900" font-style="italic" font-size="70" fill="#ffffff" letter-spacing="2">ELITE</text>
<g transform="translate(372 104) skewX(-12)"><rect x="0" y="0" width="136" height="48" fill="#c8ff2e"/>
<text x="68" y="40" text-anchor="middle" font-family="Barlow Condensed, Arial Narrow, sans-serif" font-weight="900" font-size="46" fill="#070a12" letter-spacing="2">2027</text></g>
</svg>`;
