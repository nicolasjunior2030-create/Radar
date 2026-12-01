// Diretor de câmera: transmissão, lateral, próxima, personalizada e
// tomadas especiais (apresentação, gol, pênalti, intervalo).
import * as THREE from 'three';
import { clamp, lerp } from '../core/util.js';
import { PITCH } from './constants.js';
import { getSettings } from '../core/settings.js';

export const CAMERA_MODES = [
  { id: 'broadcast', name: 'Transmissão' },
  { id: 'side', name: 'Lateral' },
  { id: 'close', name: 'Próxima' },
  { id: 'custom', name: 'Personalizada' },
];

export class CameraDirector {
  constructor(camera) {
    this.cam = camera;
    this.pos = new THREE.Vector3(0, 30, 70);
    this.look = new THREE.Vector3();
    this.focus = new THREE.Vector3();
    this.mode = getSettings().camera || 'broadcast';
    this.shake = 0;
    this.t = 0;
    this._f = new THREE.Vector3(0, 0, -1);
    this.snap = true;
  }

  setMode(m) { this.mode = m; }

  cycleMode() {
    const i = CAMERA_MODES.findIndex((c) => c.id === this.mode);
    this.mode = CAMERA_MODES[(i + 1) % CAMERA_MODES.length].id;
    return this.mode;
  }

  /** Direção "para frente" da câmera no plano do gramado (para controles relativos). */
  groundForward() {
    const f = this._f;
    f.set(this.look.x - this.pos.x, 0, this.look.z - this.pos.z);
    if (f.lengthSq() < 1e-4) f.set(0, 0, -1);
    f.normalize();
    // para câmeras laterais trava em -Z (ataque para os lados da tela)
    if (this.mode !== 'close') {
      if (Math.abs(f.z) > Math.abs(f.x)) f.set(0, 0, Math.sign(f.z));
    }
    return f;
  }

  update(dt, match, aspect) {
    this.t += dt;
    const s = getSettings();
    const b = match.ball.pos;
    const human = match.teams.find((t) => t.human);
    const ctrl = match.pro || human?.controlled;
    let fov = 30, px, py, pz, lx, ly, lz, k = 3.2;
    const st = match.state;
    // ponto de foco (bola, com um pouco do jogador controlado)
    const fx = b.x, fz = b.z;
    this.focus.x = lerp(this.focus.x, fx, Math.min(1, dt * 3.5));
    this.focus.z = lerp(this.focus.z, fz, Math.min(1, dt * 3.5));
    this.focus.y = lerp(this.focus.y, Math.min(b.y, 4) * 0.4, Math.min(1, dt * 3));
    const F = this.focus;
    if (st === 'intro') {
      const a = -0.6 + this.t * 0.18;
      px = Math.cos(a) * 85; pz = Math.sin(a) * 60 + 10; py = 28 - this.t * 2.5;
      lx = 0; ly = 0; lz = 0; fov = 42; k = 20;
    } else if (st === 'goal' && match.celebrator) {
      const c = match.celebrator;
      const a = this.t * 0.35;
      px = c.pos.x + Math.cos(a) * 7; pz = c.pos.z + Math.sin(a) * 7 + 2; py = 2.6;
      lx = c.pos.x; ly = 1.3; lz = c.pos.z; fov = 38; k = 2;
    } else if ((st === 'setpiece' || st === 'shootout') && match.restart?.type === 'penalty') {
      const r = match.restart;
      const dir = r.team.dir;
      const gx = dir * PITCH.HL;
      px = gx - dir * (PITCH.PEN_SPOT + 7.5); py = 3.2; pz = 1.8;
      lx = gx; ly = 1.2; lz = 0; fov = 36; k = 6;
    } else if (st === 'halftime' || st === 'fulltime') {
      px = 0; py = 40; pz = 78; lx = 0; ly = 0; lz = 0; fov = 40; k = 1;
    } else {
      const mode = this.mode;
      if (mode === 'close' && ctrl) {
        const dir = ctrl.team.dir;
        const tx = ctrl.pos.x * 0.6 + F.x * 0.4, tz = ctrl.pos.z * 0.6 + F.z * 0.4;
        px = tx - dir * 13; py = 7.5; pz = tz * 0.85;
        lx = tx + dir * 9; ly = 0; lz = tz;
        fov = 48;
      } else {
        let H = 24, D = 50, baseFov = 28;
        if (mode === 'side') { H = 13; D = 36; baseFov = 38; }
        if (mode === 'custom') { H = 24 * s.camHeight; D = 50 * s.camDistance; baseFov = 30 * s.camFov; }
        else { H *= s.camHeight; D *= s.camDistance; }
        // tela estreita (celular em pé): abre o ângulo
        const aspK = clamp(1.78 / Math.max(aspect, 0.5), 0.8, 1.6);
        fov = baseFov * aspK;
        const xs = clamp(F.x, -PITCH.HL + 6, PITCH.HL - 6);
        px = xs * 0.88; py = H; pz = PITCH.HW + D - 34 + 16;
        lx = xs; ly = F.y; lz = F.z * 0.55 - 1.5;
        // aproxima levemente na área
        const near = clamp((Math.abs(F.x) - 30) / 22, 0, 1);
        fov *= 1 - near * 0.12;
        if (match.pro && ctrl) { lx = lerp(lx, ctrl.pos.x, 0.3); lz = lerp(lz, ctrl.pos.z * 0.55, 0.3); }
      }
    }
    const kk = this.snap ? 1 : Math.min(1, dt * k);
    this.snap = false;
    this.pos.x = lerp(this.pos.x, px, kk); this.pos.y = lerp(this.pos.y, py, kk); this.pos.z = lerp(this.pos.z, pz, kk);
    this.look.x = lerp(this.look.x, lx, kk); this.look.y = lerp(this.look.y, ly, kk); this.look.z = lerp(this.look.z, lz, kk);
    this.cam.fov = lerp(this.cam.fov, fov, Math.min(1, dt * 3));
    this.cam.aspect = aspect;
    this.cam.updateProjectionMatrix();
    this.cam.position.copy(this.pos);
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 2);
      this.cam.position.x += (Math.random() - 0.5) * this.shake * 0.5;
      this.cam.position.y += (Math.random() - 0.5) * this.shake * 0.5;
    }
    this.cam.lookAt(this.look);
  }

  cut() { this.snap = true; }
}
