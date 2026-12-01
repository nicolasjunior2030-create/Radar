// Física da bola: gravidade, arrasto aerodinâmico, efeito (curva), quique,
// rolagem na grama, colisão com traves/travessão e contenção pela rede.
import * as THREE from 'three';
import { PITCH, BALL_R, G } from './constants.js';

export const DRAG = 0.012;     // arrasto quadrático (1/m)
export const ROLL = 1.6;       // resistência de rolagem (m/s²)
const BOUNCE = 0.56;
const POST_E = 0.72;

export class Ball {
  constructor() {
    this.pos = new THREE.Vector3(0, BALL_R, 0);
    this.vel = new THREE.Vector3();
    this.curl = 0;           // rad/s de rotação da direção horizontal
    this.spin = 0;           // rotação visual extra
    this.owner = null;       // jogador conduzindo
    this.holder = null;      // goleiro segurando com as mãos
    this.lastTouch = null;
    this.lastKickTime = -10;
    this.inGoal = 0;         // +1 / -1 quando entrou no gol daquele lado
    this.events = [];        // eventos do quadro: {type, ...}
    this.traj = [];          // trajetória prevista (pontos a cada 1/30 s)
    this.trajDirty = true;
  }

  reset(x = 0, z = 0) {
    this.pos.set(x, BALL_R, z);
    this.vel.set(0, 0, 0);
    this.curl = 0;
    this.owner = null;
    this.holder = null;
    this.inGoal = 0;
    this.trajDirty = true;
  }

  get airborne() { return this.pos.y > BALL_R + 0.05; }
  get speed() { return this.vel.length(); }

  kick(vx, vy, vz, curl = 0, by = null) {
    this.owner = null;
    this.holder = null;
    this.vel.set(vx, vy, vz);
    this.curl = curl;
    this.spin = curl * 4;
    if (by) this.lastTouch = by;
    this.trajDirty = true;
  }

  /** Integra a física (sem dono). Subpassos para evitar atravessar as traves. */
  step(dt) {
    this.events.length = 0;
    this.trajAge = (this.trajAge || 0) + dt;
    if (this.holder || this.owner) { this.trajDirty = true; return; }
    const sp = this.vel.length();
    const n = Math.min(8, Math.max(1, Math.ceil((sp * dt) / 0.07)));
    const h = dt / n;
    for (let i = 0; i < n; i++) this.substep(h);
  }

  substep(dt) {
    const p = this.pos, v = this.vel;
    const onGround = p.y <= BALL_R + 0.002 && Math.abs(v.y) < 0.6;
    // efeito: gira a direção horizontal
    if (this.curl && (p.y > BALL_R + 0.02 || Math.hypot(v.x, v.z) > 10)) {
      const a = this.curl * dt * Math.min(1, Math.hypot(v.x, v.z) / 20);
      const c = Math.cos(a), s = Math.sin(a);
      const vx = v.x * c - v.z * s, vz = v.x * s + v.z * c;
      v.x = vx; v.z = vz;
    }
    this.curl *= Math.exp(-(onGround ? 3 : 0.35) * dt);
    if (onGround) {
      p.y = BALL_R;
      v.y = 0;
      const hs = Math.hypot(v.x, v.z);
      if (hs > 0) {
        const dec = (ROLL + DRAG * hs * hs) * dt;
        const k = Math.max(0, hs - dec) / hs;
        v.x *= k; v.z *= k;
      }
    } else {
      const s = v.length();
      const k = DRAG * s * dt;
      v.x -= v.x * k; v.y -= v.y * k; v.z -= v.z * k;
      v.y -= G * dt;
    }
    const prevX = p.x;
    p.addScaledVector(v, dt);
    if (p.y < BALL_R) {
      p.y = BALL_R;
      if (v.y < -1.0) {
        const imp = -v.y;
        v.y = imp * BOUNCE;
        v.x *= 0.86; v.z *= 0.86;
        this.events.push({ type: 'bounce', strength: imp });
        this.trajDirty = true;
      } else v.y = 0;
    }
    this.collideGoal(1, prevX);
    this.collideGoal(-1, prevX);
  }

  collideGoal(side, prevX) {
    const p = this.pos, v = this.vel;
    const gx = side * PITCH.HL;
    if (Math.abs(p.x - gx) > 3.5 || Math.abs(p.z) > PITCH.GOAL_HW + 1.5) return;
    const rr = BALL_R + PITCH.POST_R;
    // postes
    for (const zs of [-1, 1]) {
      const pz = zs * PITCH.GOAL_HW;
      if (p.y > PITCH.GOAL_H + 0.1) continue;
      const dx = p.x - gx, dz = p.z - pz;
      const d = Math.hypot(dx, dz);
      if (d < rr && d > 1e-5) {
        const nx = dx / d, nz = dz / d;
        const vn = v.x * nx + v.z * nz;
        if (vn < 0) {
          v.x -= (1 + POST_E) * vn * nx;
          v.z -= (1 + POST_E) * vn * nz;
          this.events.push({ type: 'post', strength: -vn });
          this.trajDirty = true;
        }
        p.x = gx + nx * rr; p.z = pz + nz * rr;
      }
    }
    // travessão
    if (Math.abs(p.z) <= PITCH.GOAL_HW + 0.05) {
      const dx = p.x - gx, dy = p.y - PITCH.GOAL_H;
      const d = Math.hypot(dx, dy);
      if (d < rr && d > 1e-5) {
        const nx = dx / d, ny = dy / d;
        const vn = v.x * nx + v.y * ny;
        if (vn < 0) {
          v.x -= (1 + POST_E) * vn * nx;
          v.y -= (1 + POST_E) * vn * ny;
          this.events.push({ type: 'post', strength: -vn, bar: true });
          this.trajDirty = true;
        }
        p.x = gx + nx * rr; p.y = PITCH.GOAL_H + ny * rr;
      }
    }
    // dentro do gol: rede segura a bola
    const inside = side * p.x > PITCH.HL && Math.abs(p.z) < PITCH.GOAL_HW && p.y < PITCH.GOAL_H;
    if (inside || this.inGoal === side) {
      if (side * prevX <= PITCH.HL + BALL_R && side * p.x > PITCH.HL + BALL_R && Math.abs(p.z) < PITCH.GOAL_HW - 0.02 && p.y < PITCH.GOAL_H) {
        if (!this.inGoal) { this.inGoal = side; this.events.push({ type: 'goalline', side }); }
      }
      if (this.inGoal === side) {
        const back = PITCH.HL + 1.85;
        let hit = false;
        if (side * p.x > back) { p.x = side * back; v.x *= -0.12; hit = true; }
        if (Math.abs(p.z) > PITCH.GOAL_HW - BALL_R) { p.z = Math.sign(p.z) * (PITCH.GOAL_HW - BALL_R); v.z *= -0.2; hit = true; }
        const top = PITCH.GOAL_H - 0.25 * ((side * p.x - PITCH.HL) / 2);
        if (p.y > top) { p.y = top; v.y = Math.min(0, v.y) * 0.2; hit = true; }
        v.multiplyScalar(Math.exp(-1.8 * (1 / 120)));
        if (hit && !this.netHit) { this.netHit = true; this.events.push({ type: 'net', strength: v.length() + 8 }); }
      }
    }
  }

  /** Trajetória prevista (sem jogadores). Recalculada sob demanda. */
  predict() {
    if (!this.trajDirty && this.trajAge < 0.15) return this.traj;
    const traj = this.traj;
    traj.length = 0;
    if (this.owner || this.holder) { this.trajDirty = true; return traj; }
    this.trajDirty = false;
    this.trajAge = 0;
    const p = this.pos.clone(), v = this.vel.clone();
    let curl = this.curl;
    const dt = 1 / 30;
    for (let i = 0; i < 120; i++) {
      // integração simplificada idêntica ao passo físico
      for (let k = 0; k < 2; k++) {
        const h = dt / 2;
        const onGround = p.y <= BALL_R + 0.002 && Math.abs(v.y) < 0.6;
        if (curl && (p.y > BALL_R + 0.02 || Math.hypot(v.x, v.z) > 10)) {
          const a = curl * h * Math.min(1, Math.hypot(v.x, v.z) / 20);
          const c = Math.cos(a), s = Math.sin(a);
          const vx = v.x * c - v.z * s, vz = v.x * s + v.z * c;
          v.x = vx; v.z = vz;
        }
        curl *= Math.exp(-(onGround ? 3 : 0.35) * h);
        if (onGround) {
          p.y = BALL_R; v.y = 0;
          const hs = Math.hypot(v.x, v.z);
          if (hs > 0) { const kk = Math.max(0, hs - (ROLL + DRAG * hs * hs) * h) / hs; v.x *= kk; v.z *= kk; }
        } else {
          const s = v.length(), kk = DRAG * s * h;
          v.x -= v.x * kk; v.y -= v.y * kk; v.z -= v.z * kk;
          v.y -= G * h;
        }
        p.addScaledVector(v, h);
        if (p.y < BALL_R) { p.y = BALL_R; if (v.y < -1) { v.y = -v.y * BOUNCE; v.x *= 0.86; v.z *= 0.86; } else v.y = 0; }
      }
      traj.push({ x: p.x, y: p.y, z: p.z, t: (i + 1) * dt, s: Math.hypot(v.x, v.z) });
      if (Math.hypot(v.x, v.z) < 0.15 && p.y <= BALL_R + 0.01) break;
    }
    return traj;
  }
}

// ---------------------------------------------------------------------------
// Balística: resolve velocidades para passes, lançamentos, cruzamentos e chutes
// ---------------------------------------------------------------------------

/** Passe rasteiro: velocidade inicial para chegar a distância d com velocidade final v1. */
export function groundPassSpeed(d, v1) {
  const a = ROLL, K = DRAG;
  return Math.sqrt(Math.max(0, ((a + K * v1 * v1) * Math.exp(2 * K * d) - a) / K));
}

/** Tempo de um passe rasteiro de v0 até v1. */
export function groundPassTime(v0, v1) {
  const a = ROLL, K = DRAG, r = Math.sqrt(K / a);
  return (Math.atan(v0 * r) - Math.atan(v1 * r)) / Math.sqrt(a * K);
}

/** Simula voo 2D (distância horizontal s, altura y). Retorna estado ao atingir s=d ou ao pousar. */
function simulate2D(vh, vy, y0, d, maxT = 4) {
  let s = 0, y = y0, t = 0;
  const dt = 1 / 120;
  let landed = false;
  while (t < maxT) {
    const sp = Math.hypot(vh, vy);
    vh -= vh * DRAG * sp * dt;
    vy -= vy * DRAG * sp * dt + G * dt;
    s += vh * dt; y += vy * dt; t += dt;
    if (y < BALL_R) { landed = true; break; }
    if (s >= d) break;
  }
  return { s, y, t, landed };
}

/** Bola alta que passa por (d, yTarget) em aproximadamente T segundos. */
export function solveLob(d, yTarget, T, y0 = BALL_R) {
  let vh = (Math.exp(DRAG * d) - 1) / (DRAG * T);
  let vy = (yTarget - y0 + 0.5 * G * T * T) / T;
  for (let i = 0; i < 6; i++) {
    const r = simulate2D(vh, vy, y0, d);
    if (r.landed) { vy += (yTarget - r.y + 1) * 0.6 / T; vh *= d / Math.max(0.5, r.s) * 0.98 + 0.02; continue; }
    vh *= 1 + (r.t - T) / T * 0.8;
    vy += (yTarget - r.y) / T * 0.9;
  }
  return { vh, vy };
}

/** Chute com velocidade total V até (d, yTarget). Resolve o ângulo vertical. */
export function solveShot(d, yTarget, V, y0 = BALL_R) {
  let lo = -0.12, hi = 0.75, best = 0.05;
  for (let i = 0; i < 16; i++) {
    const a = (lo + hi) / 2;
    const r = simulate2D(V * Math.cos(a), V * Math.sin(a), y0, d);
    const y = r.landed ? BALL_R - (d - r.s) * 0.05 : r.y;
    best = a;
    if (y < yTarget) lo = a; else hi = a;
  }
  return { vh: V * Math.cos(best), vy: V * Math.sin(best) };
}
