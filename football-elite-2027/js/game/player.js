// Entidade de jogador em campo: movimento com aceleração/giro, estados de ação
// (chute, passe, carrinho, desarme, cabeceio, mergulho...), condução de bola e
// ligação com o avatar 3D animado.
import * as THREE from 'three';
import { clamp, angleDiff } from '../core/util.js';
import { PITCH, BALL_R } from './constants.js';

let UID = 0;

export class Player {
  constructor(match, team, data, slot) {
    this.uid = UID++;
    this.match = match;
    this.team = team;
    this.data = data;              // jogador do banco de dados
    this.slot = slot;              // { pos, x, z } da formação
    this.role = slot.pos;
    this.isGK = slot.pos === 'GK';
    this.a = data.attrs;
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.ang = 0;                  // direção para onde olha (rad, 0 = +X)
    this.state = 'free';
    this.stateT = 0;
    this.stateDur = 0;
    this.action = null;            // ação em andamento com callback de contato
    this.intent = { x: 0, z: 0, speed: 0, sprint: false, face: null, jockey: false };
    this.cooldown = 0;             // tempo sem poder tocar na bola
    this.stamina = 1;
    this.skillT = 0;               // janela de drible (bônus contra desarmes)
    this.yellow = 0;
    this.sentOff = false;
    this.offsideFlag = false;
    this.target = new THREE.Vector3();
    this.y = 0;                    // altura (saltos)
    this.stats = { goals: 0, assists: 0, shots: 0, onTarget: 0, passes: 0, passesOk: 0, tackles: 0, saves: 0, fouls: 0, touches: 0, rating: 6.0 };
    this.avatar = null;
    this.decideT = Math.random() * 0.3;
    this.holdT = 0;
    const pac = this.a.pac, phy = this.a.phy;
    this.maxSprint = (6.9 + pac * 0.026) * (this.isGK ? 0.88 : 1);
    this.accel = 7.5 + pac * 0.04 + phy * 0.01;
  }

  get name() { return this.data.name; }
  get number() { return this.data.number; }
  get dirX() { return Math.cos(this.ang); }
  get dirZ() { return Math.sin(this.ang); }
  get hasBall() { return this.match.ball.owner === this; }
  get busy() { return this.state !== 'free'; }
  get controlled() { return this.team.controlled === this; }

  attach(avatar) {
    this.avatar = avatar;
    this.syncAvatar(0);
  }

  setIntent(x, z, speed = 1, sprint = false) {
    const m = Math.hypot(x, z);
    if (m > 1e-4) { this.intent.x = x / m; this.intent.z = z / m; } else { this.intent.x = 0; this.intent.z = 0; }
    this.intent.speed = m > 1e-4 ? clamp(speed, 0, 1) : 0;
    this.intent.sprint = sprint;
  }

  /** Vai até um ponto com chegada suave. */
  moveTo(x, z, urgency = 0.6, sprint = false, stopDist = 0.4) {
    const dx = x - this.pos.x, dz = z - this.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < stopDist) { this.setIntent(0, 0, 0); return d; }
    const sp = clamp(d / 6, 0.25, 1) * urgency;
    this.setIntent(dx, dz, sp, sprint && d > 4);
    return d;
  }

  topSpeed(sprint) {
    let v = this.maxSprint * (0.78 + 0.22 * this.stamina);
    if (this.hasBall) v *= 0.86 + this.a.dri * 0.0011;
    return sprint ? v : v * 0.64;
  }

  setState(state, dur, action = null) {
    this.state = state;
    this.stateT = 0;
    this.stateDur = dur;
    this.action = action;
  }

  update(dt) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.skillT = Math.max(0, this.skillT - dt);
    // estados de ação
    if (this.state !== 'free') {
      this.stateT += dt;
      const ac = this.action;
      if (ac && !ac.done && this.stateT >= ac.contact) {
        ac.done = true;
        ac.fn && ac.fn(this);
      }
      if (ac && ac.tick) ac.tick(this, dt);
      if (this.stateT >= this.stateDur) {
        const was = this.state;
        this.state = 'free';
        this.action = null;
        if (ac && ac.end) ac.end(this, was);
      }
    }
    // movimento
    const locked = this.state === 'slide' || this.state === 'fallen' || this.state === 'dive' || this.state === 'celebrate' || this.state === 'header' || this.state === 'throw' || this.state === 'wait';
    const slow = this.state === 'kick' || this.state === 'tackle' || this.state === 'catch';
    const it = this.intent;
    let tvx = 0, tvz = 0;
    if (!locked) {
      const sp = this.topSpeed(it.sprint) * it.speed * (slow ? 0.35 : 1) * (it.jockey ? 0.55 : 1);
      tvx = it.x * sp; tvz = it.z * sp;
      // com bola, curvas fechadas custam velocidade
      if (this.hasBall && sp > 2) {
        const turn = Math.abs(angleDiff(this.ang, Math.atan2(it.z, it.x)));
        const k = 1 - clamp(turn / Math.PI, 0, 1) * (0.75 - this.a.dri * 0.004);
        tvx *= k; tvz *= k;
      }
    }
    if (this.state === 'slide' || this.state === 'dive') {
      // inércia controlada pela própria ação
      this.vel.multiplyScalar(Math.exp(-(this.state === 'slide' ? 1.6 : 2.8) * dt));
    } else {
      const dvx = tvx - this.vel.x, dvz = tvz - this.vel.z;
      const dm = Math.hypot(dvx, dvz);
      const braking = Math.hypot(tvx, tvz) < Math.hypot(this.vel.x, this.vel.z);
      const maxDv = (braking ? this.accel * 1.6 : this.accel) * dt;
      if (dm > maxDv) { this.vel.x += dvx / dm * maxDv; this.vel.z += dvz / dm * maxDv; } else { this.vel.x = tvx; this.vel.z = tvz; }
    }
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    // limites (podem sair um pouco do campo)
    this.pos.x = clamp(this.pos.x, -PITCH.HL - 4, PITCH.HL + 4);
    this.pos.z = clamp(this.pos.z, -PITCH.HW - 3, PITCH.HW + 3);
    // orientação
    const speed = Math.hypot(this.vel.x, this.vel.z);
    let faceTarget = null;
    if (it.face != null) faceTarget = it.face;
    else if (speed > 0.6 && !locked) faceTarget = Math.atan2(this.vel.z, this.vel.x);
    if (faceTarget != null && this.state !== 'slide' && this.state !== 'dive' && this.state !== 'fallen') {
      const rate = (this.hasBall ? 7 : 10) * (this.state === 'kick' ? 0.5 : 1);
      const d = angleDiff(this.ang, faceTarget);
      this.ang += clamp(d, -rate * dt, rate * dt);
    }
    // estamina
    if (it.sprint && speed > 6) this.stamina = Math.max(0, this.stamina - dt * (0.018 - this.a.phy * 0.00008));
    else this.stamina = Math.min(1, this.stamina + dt * 0.012);
    this.speed = speed;
  }

  /** Mantém a bola junto ao pé durante a condução. */
  dribble(ball, dt) {
    const sp = this.speed;
    const ctl = this.a.dri;
    const sprinting = this.intent.sprint && sp > 5.5;
    // toques: com arrancada a bola vai mais à frente
    this.touchPhase = (this.touchPhase || 0) + dt * (sprinting ? 1.6 : 2.2);
    const knock = sprinting ? 0.55 + 0.5 * Math.max(0, Math.sin(this.touchPhase * Math.PI * 2)) * (1.1 - ctl / 120) : 0.12 * Math.max(0, Math.sin(this.touchPhase * Math.PI * 2));
    const lead = 0.42 + sp * 0.045 + knock;
    const tx = this.pos.x + this.dirX * lead + this.vel.x * 0.05;
    const tz = this.pos.z + this.dirZ * lead + this.vel.z * 0.05;
    const k = Math.min(1, dt * (10 + ctl * 0.08));
    const nx = ball.pos.x + (tx - ball.pos.x) * k;
    const nz = ball.pos.z + (tz - ball.pos.z) * k;
    ball.vel.set((nx - ball.pos.x) / Math.max(dt, 1e-4), 0, (nz - ball.pos.z) / Math.max(dt, 1e-4));
    ball.pos.set(nx, BALL_R, nz);
  }

  /** Ponto aproximado dos pés (para alcance da bola). */
  footPoint(out) {
    return out.set(this.pos.x + this.dirX * 0.35, 0, this.pos.z + this.dirZ * 0.35);
  }

  syncAvatar(dt) {
    const av = this.avatar;
    if (!av) return;
    av.root.position.set(this.pos.x, this.y, this.pos.z);
    av.root.rotation.y = Math.PI / 2 - this.ang;
    if (this.state === 'free' || this.state === 'kick' || this.state === 'tackle' || this.state === 'catch') {
      const s = this.speed || 0;
      const w = {};
      if (this.isGK && s < 1.2 && this.gkReady) w.gk_ready = 1;
      else if (this.intent.jockey && s < 4.5) w.jockey = 1;
      else if (s < 0.35) w.idle = 1;
      else if (s < 2.3) { const t = (s - 0.35) / 1.95; w.idle = 1 - t; w.walk = t; }
      else if (s < 5.2) {
        const t = clamp((s - 2.3) / 1.4, 0, 1);
        w.walk = 1 - t;
        if (this.hasBall) w.dribble = t; else w.jog = t;
      } else {
        const t = clamp((s - 5.2) / 2.0, 0, 1);
        if (this.hasBall) { w.dribble = 1 - t * 0.6; w.sprint = t * 0.6; } else { w.jog = 1 - t; w.sprint = t; }
      }
      av.setLocomotion(w, s);
    }
    av.update(dt);
  }
}
