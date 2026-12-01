// Entrada unificada: teclado, controle (Gamepad API) e controles virtuais de toque.
import { getSettings } from './settings.js';

const ACTIONS = ['sprint', 'pass', 'shoot', 'through', 'lob', 'switch', 'skill', 'finesse', 'power', 'pause', 'camera', 'tackle', 'slide'];

// Mapeamento "standard" do Gamepad API
const PAD = { pass: [0], shoot: [1], lob: [2], through: [3], switch: [4], finesse: [5], power: [6], sprint: [7], camera: [8], pause: [9], skill: [10, 11] };

class InputManager {
  constructor() {
    this.keys = new Set();
    this.down = {};
    this.prev = {};
    this.holdStart = {};
    this.lastHold = {};
    this.touch = { move: { x: 0, y: 0 }, buttons: {}, latch: {}, active: false };
    this.pad = null;
    this.padMove = { x: 0, y: 0 };
    this.padRight = { x: 0, y: 0 };
    this.lastDevice = 'keyboard';
    this.listeners = new Set();
    this.captureNext = null;
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    window.addEventListener('blur', () => { this.keys.clear(); });
    window.addEventListener('gamepadconnected', (e) => { this.lastDevice = 'gamepad'; this.emit('gamepad', e.gamepad.id); });
  }

  onKey(e, isDown) {
    if (this.captureNext && isDown) {
      e.preventDefault();
      const cb = this.captureNext;
      this.captureNext = null;
      cb(e.code);
      return;
    }
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (isDown) this.keys.add(e.code); else this.keys.delete(e.code);
    this.lastDevice = 'keyboard';
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && this.gameActive) e.preventDefault();
    if (isDown && !e.repeat) this.emit('key', e.code);
  }

  /** Captura a próxima tecla (para remapeamento nas configurações). */
  captureKey(cb) { this.captureNext = cb; }

  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(type, data) { for (const l of this.listeners) l(type, data); }

  keyDown(action) {
    const codes = getSettings().keys[action] || [];
    if (!codes.length) return false;
    for (const c of codes) if (this.keys.has(c)) return true;
    return false;
  }

  update() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    this.pad = null;
    for (const p of pads) if (p && p.connected) { this.pad = p; break; }
    const s = getSettings();
    const dz = s.deadzone;
    this.padMove.x = 0; this.padMove.y = 0;
    if (this.pad) {
      const ax = this.pad.axes;
      let x = ax[0] || 0, y = -(ax[1] || 0);
      const m = Math.hypot(x, y);
      if (m > dz) {
        const k = Math.min(1, (m - dz) / (1 - dz)) / m;
        this.padMove.x = x * k; this.padMove.y = y * k;
        this.lastDevice = 'gamepad';
      }
      const b = this.pad.buttons;
      if (b[12]?.pressed) this.padMove.y = 1;
      if (b[13]?.pressed) this.padMove.y = -1;
      if (b[14]?.pressed) this.padMove.x = -1;
      if (b[15]?.pressed) this.padMove.x = 1;
      this.padRight.x = Math.abs(ax[2] || 0) > 0.5 ? ax[2] : 0;
      this.padRight.y = Math.abs(ax[3] || 0) > 0.5 ? -ax[3] : 0;
      if (b.some((bt) => bt.pressed)) this.lastDevice = 'gamepad';
    }
    const now = performance.now();
    for (const a of ACTIONS) {
      this.prev[a] = this.down[a] || false;
      // 'latch': um toque rápido (mais curto que um quadro) ainda conta como apertado
      let d = this.keyDown(a) || !!this.touch.buttons[a] || !!this.touch.latch[a];
      if (this.pad) {
        for (const bi of PAD[a] || []) {
          const bt = this.pad.buttons[bi];
          if (bt && (bt.pressed || bt.value > 0.5)) d = true;
        }
        if (a === 'skill' && (this.padRight.x || this.padRight.y)) d = true;
      }
      this.down[a] = d;
      if (d && !this.prev[a]) this.holdStart[a] = now;
      if (!d && this.prev[a]) this.lastHold[a] = (now - (this.holdStart[a] || now)) / 1000;
    }
    this.touch.latch = {};
    // navegação de menus por controle
    if (this.pad) {
      const b = this.pad.buttons;
      const nav = { up: b[12]?.pressed || (this.pad.axes[1] || 0) < -0.6, down: b[13]?.pressed || (this.pad.axes[1] || 0) > 0.6,
        left: b[14]?.pressed || (this.pad.axes[0] || 0) < -0.6, right: b[15]?.pressed || (this.pad.axes[0] || 0) > 0.6,
        confirm: b[0]?.pressed, back: b[1]?.pressed, start: b[9]?.pressed };
      this.navPrev = this.navPrev || {};
      for (const k in nav) {
        if (nav[k] && !this.navPrev[k]) this.emit('nav', k);
        this.navPrev[k] = nav[k];
      }
    }
  }

  /** Vetor de movimento (x = direita, y = frente/afastar da câmera), magnitude 0..1 */
  move() {
    let x = 0, y = 0;
    if (this.keyDown('left')) x -= 1;
    if (this.keyDown('right')) x += 1;
    if (this.keyDown('up')) y += 1;
    if (this.keyDown('down')) y -= 1;
    if (x || y) { const m = Math.hypot(x, y); x /= m; y /= m; }
    if (this.padMove.x || this.padMove.y) { x = this.padMove.x; y = this.padMove.y; }
    const t = this.touch.move;
    if (t.x || t.y) { x = t.x; y = t.y; }
    const sens = getSettings().sensitivity;
    const m = Math.hypot(x, y);
    if (m > 0) { const k = Math.min(1, m * sens) / m; x *= k; y *= k; }
    return { x, y };
  }

  isDown(a) { return !!this.down[a]; }
  pressed(a) { return !!this.down[a] && !this.prev[a]; }
  released(a) { return !this.down[a] && !!this.prev[a]; }
  /** Duração (s) do último aperto, válida no quadro em que o botão foi solto. */
  heldFor(a) { return this.lastHold[a] || 0; }
  holdTime(a) { return this.down[a] ? (performance.now() - (this.holdStart[a] || performance.now())) / 1000 : 0; }

  rumble(ms = 120, strong = 0.5) {
    const s = getSettings();
    if (!s.vibration) return;
    try {
      if (this.pad && this.pad.vibrationActuator) {
        this.pad.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong * 0.6 });
      } else if (this.touch.active && navigator.vibrate) navigator.vibrate(Math.min(ms, 60));
    } catch (e) { /* sem suporte */ }
  }

  clear() {
    this.keys.clear();
    this.touch.buttons = {};
    this.touch.latch = {};
    this.touch.move.x = this.touch.move.y = 0;
    for (const a of ACTIONS) { this.down[a] = false; this.prev[a] = false; }
  }
}

export const input = new InputManager();
