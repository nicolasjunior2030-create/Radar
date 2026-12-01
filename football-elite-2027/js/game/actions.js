// Ações com bola compartilhadas por IA e jogador humano.
import * as THREE from 'three';
import { clamp, gauss, rand } from '../core/util.js';
import { PITCH, BALL_R } from './constants.js';
import { groundPassSpeed, groundPassTime, solveLob, solveShot } from './ball.js';

const tmp = new THREE.Vector3();

/** Pressão sobre o jogador (0 = livre, 1 = marcado colado). */
export function pressureOn(match, p) {
  let best = 99;
  for (const o of match.opponents(p.team).players) {
    if (o.sentOff) continue;
    const d = Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z);
    if (d < best) best = d;
  }
  return clamp(1 - (best - 0.8) / 4, 0, 1);
}

export function ballReachable(match, p, maxD = 1.35) {
  const b = match.ball;
  if (b.owner === p) return true;
  if (b.holder) return false;
  return b.pos.y < 1.0 && Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z) < maxD;
}

function faceTo(p, x, z) { p.intent.face = Math.atan2(z - p.pos.z, x - p.pos.x); }

/** Inicia um chute/passe com animação; o impulso é aplicado no momento do contato. */
function startKick(match, p, anim, contact, dur, computeVel, onDone) {
  if (p.busy) return false;
  const av = p.avatar;
  if (av) av.play(anim, { dur });
  p.setState('kick', dur, {
    contact,
    fn: () => {
      p.intent.face = null;
      const b = match.ball;
      const own = b.owner === p;
      const setp = match.restart && match.restart.taker === p && match.state !== 'play' && !b.holder;
      if (setp) {
        // cobrador encosta na bola no momento do toque
        const dx = b.pos.x - p.pos.x, dz = b.pos.z - p.pos.z, dd = Math.hypot(dx, dz) || 1;
        if (dd > 0.7) { p.pos.x = b.pos.x - dx / dd * 0.6; p.pos.z = b.pos.z - dz / dd * 0.6; }
      }
      const near = setp || (!b.holder && Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z) < 1.5 && b.pos.y < 1.2);
      if (!own && !near) return;
      const v = computeVel();
      if (!v) return;
      b.pos.y = Math.max(b.pos.y, BALL_R);
      b.kick(v.x, v.y, v.z, v.curl || 0, p);
      b.lastKickTime = match.time;
      p.cooldown = 0.32;
      p.stats.touches++;
      match.onKick(p, v.kind || 'pass', v);
      onDone && onDone(v);
    },
  });
  return true;
}

/**
 * Passe para companheiro. type: 'ground' | 'through' | 'lob' | 'cross'
 * target opcional (Vector3) substitui a mira automática.
 */
export function pass(match, p, receiver, type = 'ground', opts = {}) {
  const errMul = (opts.errMul || 1) * (p.team.ai ? p.team.ai.passErr : 1);
  const kind = type === 'cross' ? 'cross' : type === 'lob' ? 'lob' : type === 'through' ? 'through' : 'pass';
  const press = pressureOn(match, p);
  const anim = type === 'lob' || type === 'cross' ? 'kick' : 'pass';
  const contact = anim === 'kick' ? 0.24 : 0.17;
  const dur = anim === 'kick' ? 0.75 : 0.55;
  if (receiver) {
    match.registerPassIntent(p, receiver, kind);
    faceTo(p, receiver.pos.x, receiver.pos.z);
  } else if (opts.target) faceTo(p, opts.target.x, opts.target.z);
  return startKick(match, p, anim, contact, dur, () => {
    const b = match.ball;
    let tx, tz;
    let vEnd = opts.vEnd ?? 8;
    if (opts.target) { tx = opts.target.x; tz = opts.target.z; }
    else if (receiver) {
      // antecipa o movimento do receptor
      let lead = 0;
      for (let i = 0; i < 3; i++) {
        const d = Math.hypot(receiver.pos.x + receiver.vel.x * lead - b.pos.x, receiver.pos.z + receiver.vel.z * lead - b.pos.z);
        const v0 = groundPassSpeed(d, vEnd);
        lead = clamp(groundPassTime(v0, vEnd), 0, 2.5) * 0.85;
      }
      tx = receiver.pos.x + receiver.vel.x * lead;
      tz = receiver.pos.z + receiver.vel.z * lead;
      if (type === 'through') {
        const ax = receiver.team.dir;
        const runDir = Math.hypot(receiver.vel.x, receiver.vel.z) > 2 ? Math.atan2(receiver.vel.z, receiver.vel.x) : Math.atan2(0, ax);
        const extra = opts.lead ?? 7;
        tx += Math.cos(runDir) * extra;
        tz += Math.sin(runDir) * extra;
        vEnd = 2.5;
      }
    } else { tx = p.pos.x + p.dirX * 20; tz = p.pos.z + p.dirZ * 20; }
    tx = clamp(tx, -PITCH.HL - 1, PITCH.HL + 1);
    tz = clamp(tz, -PITCH.HW + 0.5, PITCH.HW - 0.5);
    const dx = tx - b.pos.x, dz = tz - b.pos.z;
    const d = Math.max(1, Math.hypot(dx, dz));
    const acc = p.a.pas;
    const sigma = (0.012 + (100 - acc) * 0.0009) * (1 + press * 0.8) * errMul * (type === 'lob' || type === 'cross' ? 1.3 : 1);
    const ang = Math.atan2(dz, dx) + gauss() * sigma;
    const distErr = 1 + gauss() * sigma * 0.8;
    const dd = d * distErr;
    if (type === 'lob' || type === 'cross') {
      const T = clamp(0.75 + dd * 0.03, 0.9, 2.3);
      const yT = type === 'cross' ? 1.7 : BALL_R + 0.4;
      const { vh, vy } = solveLob(dd, yT, T);
      const curl = type === 'cross' ? -Math.sign(b.pos.z * p.team.dir || 1) * 0.0 : 0;
      return { x: Math.cos(ang) * vh, y: vy, z: Math.sin(ang) * vh, curl, kind };
    }
    const v0 = clamp(groundPassSpeed(dd, vEnd), 7, 27) * (opts.power || 1);
    return { x: Math.cos(ang) * v0, y: dd > 28 ? 1.2 : 0, z: Math.sin(ang) * v0, kind };
  });
}

/**
 * Chute a gol. opts: power 0..1, aimZ (-1..1 do lado esquerdo ao direito do goleiro visto do chutador),
 * aimY 0..1, finesse, powerShot, auto (escolhe canto longe do goleiro)
 */
export function shoot(match, p, opts = {}) {
  const team = p.team;
  const gx = team.dir * PITCH.HL;
  const power = clamp(opts.power ?? 0.7, 0.1, 1);
  const finesse = !!opts.finesse, powerShot = !!opts.powerShot;
  const anim = 'kick';
  const contact = powerShot ? 0.3 : 0.24;
  const dur = powerShot ? 0.85 : 0.72;
  faceTo(p, gx, 0);
  return startKick(match, p, anim, contact, dur, () => {
    const b = match.ball;
    const gk = match.opponents(team).gk;
    // ponto de mira dentro do gol
    let aimZ = opts.aimZ;
    if (aimZ == null) {
      // mira automática: canto mais distante do goleiro
      const gz = gk ? gk.pos.z : 0;
      aimZ = (gz > 0.15 ? -1 : gz < -0.15 ? 1 : (Math.random() < 0.5 ? -1 : 1)) * (0.7 + Math.random() * 0.25);
    }
    const tz = clamp(aimZ, -1, 1) * (PITCH.GOAL_HW - 0.45);
    let ty = opts.aimY != null ? 0.25 + opts.aimY * 1.8 : (finesse ? 1.0 : 0.35 + power * 1.0);
    const dx = gx - b.pos.x, dz = tz - b.pos.z;
    const d = Math.hypot(dx, dz);
    const sh = p.a.sho;
    const press = pressureOn(match, p);
    const facing = Math.abs(Math.atan2(Math.sin(Math.atan2(dz, dx) - p.ang), Math.cos(Math.atan2(dz, dx) - p.ang)));
    const errMul = team.ai ? team.ai.shotErr : 1;
    let sigma = (0.022 + (100 - sh) * 0.0011) * (1 + press * 0.7) * (1 + facing * 0.35) * errMul;
    sigma *= 1 + Math.max(0, power - 0.82) * 2.2;
    if (finesse) sigma *= 0.75;
    if (powerShot) sigma *= 1.45;
    if (b.pos.y > 0.4) sigma *= 1.4; // voleio
    let V = 13 + power * 15 + sh * 0.05;
    if (powerShot) V += 4;
    if (finesse) V *= 0.82;
    ty += gauss() * sigma * d * 0.35 + Math.max(0, power - 0.88) * 2.4;
    const yaw = Math.atan2(dz, dx) + gauss() * sigma;
    let curl = 0;
    let yawAdj = yaw;
    if (finesse) {
      // começa por fora da trave e fecha em curva
      const yc = Math.atan2(0 - b.pos.z, gx - b.pos.x);
      const sgn = Math.sign(Math.sin(yaw - yc)) || 1;
      const mag = 0.38;
      const T = d / (V * 0.9);
      curl = -sgn * mag;
      yawAdj = yaw + sgn * (mag * T * 0.85) * 0.5;
    }
    const sol = solveShot(Math.max(1, d), clamp(ty, 0.12, 4.5), V, b.pos.y);
    p.stats.shots++;
    return { x: Math.cos(yawAdj) * sol.vh, y: sol.vy, z: Math.sin(yawAdj) * sol.vh, curl, kind: 'shot', power };
  });
}

/** Chutão para longe (afastar o perigo). */
export function clearance(match, p) {
  const dir = p.team.dir;
  return startKick(match, p, 'kick', 0.24, 0.72, () => {
    const ang = Math.atan2(rand(-0.6, 0.6), dir);
    const { vh, vy } = solveLob(rand(32, 45), BALL_R, rand(1.8, 2.3));
    return { x: Math.cos(ang) * vh, y: vy, z: Math.sin(ang) * vh, kind: 'clear' };
  });
}

/** Desarme em pé. */
export function tackle(match, p) {
  if (p.busy) return false;
  p.avatar && p.avatar.play('tackle', { dur: 0.6 });
  const b = match.ball;
  faceTo(p, b.pos.x, b.pos.z);
  p.setState('tackle', 0.62, {
    contact: 0.2,
    fn: () => { p.intent.face = null; match.resolveTackle(p, false); },
  });
  p.stats.tackles++;
  return true;
}

/** Carrinho na direção ang. */
export function slide(match, p, ang = p.ang) {
  if (p.busy) return false;
  p.ang = ang;
  const sp = Math.max(p.speed || 0, 5) + 2.5;
  p.vel.set(Math.cos(ang) * sp, 0, Math.sin(ang) * sp);
  p.avatar && p.avatar.play('slide', { dur: 1.15 });
  p.setState('slide', 1.15, {
    contact: 0.05,
    tick: (pl) => { if (pl.stateT < 0.65) match.resolveTackle(pl, true); },
  });
  p.stats.tackles++;
  return true;
}

/** Cabeceio: target = ponto alvo (Vector3) ou null (afastar). */
export function header(match, p, target = null) {
  if (p.busy) return false;
  p.avatar && p.avatar.play('header', { dur: 1.0 });
  let done = false;
  p.setState('header', 1.0, {
    contact: 0.22,
    tick: (pl, dt) => {
      const t = pl.stateT;
      pl.y = t > 0.16 && t < 0.82 ? Math.sin(((t - 0.16) / 0.66) * Math.PI) * 0.42 : 0;
      if (done || t < 0.25 || t > 0.62) return;
      const b = match.ball;
      if (b.owner || b.holder) return;
      const hx = pl.pos.x + pl.dirX * 0.15, hy = 1.68 * (pl.data.look?.height || 1.8) / 1.8 + pl.y, hz = pl.pos.z + pl.dirZ * 0.15;
      const d = Math.hypot(b.pos.x - hx, b.pos.y - hy, b.pos.z - hz);
      if (d < 0.75) {
        done = true;
        let tx, ty, tz, V;
        if (target) { tx = target.x; ty = target.y ?? 0.8; tz = target.z; V = 14 + pl.a.sho * 0.04; }
        else {
          const ang = Math.atan2(rand(-0.8, 0.8), pl.team.dir);
          tx = b.pos.x + Math.cos(ang) * 20; tz = b.pos.z + Math.sin(ang) * 20; ty = 4; V = 13;
        }
        const dx = tx - b.pos.x, dz = tz - b.pos.z, dd = Math.hypot(dx, dz);
        const sigma = 0.05 + (100 - (pl.a.sho + pl.a.phy) / 2) * 0.0015;
        const yaw = Math.atan2(dz, dx) + gauss() * sigma;
        const sol = solveShot(Math.max(1, dd), ty + gauss() * sigma * dd * 0.3, V, b.pos.y);
        b.kick(Math.cos(yaw) * sol.vh, sol.vy, Math.sin(yaw) * sol.vh, 0, pl);
        pl.cooldown = 0.3;
        match.onKick(pl, target && target.goal ? 'shot' : 'header', { power: 0.6 });
        if (target && target.goal) pl.stats.shots++;
      }
    },
    end: (pl) => { pl.y = 0; },
  });
  return true;
}

/** Drible (pedalada + arrancada lateral). */
export function skillMove(match, p, dx, dz) {
  if (p.busy || !p.hasBall) return false;
  const m = Math.hypot(dx, dz);
  let ang = m > 0.1 ? Math.atan2(dz, dx) : p.ang + (Math.random() < 0.5 ? 0.9 : -0.9);
  p.avatar && p.avatar.play('stepover', { dur: 0.5 });
  p.skillT = 0.9 + p.a.dri * 0.004;
  p.setState('kick', 0.42, {
    contact: 0.3,
    fn: () => {
      p.ang = ang;
      const sp = Math.max(p.speed, 3) + 3.5;
      p.vel.set(Math.cos(ang) * sp, 0, Math.sin(ang) * sp);
    },
  });
  match.onSkill(p);
  return true;
}
