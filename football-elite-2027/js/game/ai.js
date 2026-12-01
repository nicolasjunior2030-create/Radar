// Inteligência artificial: forma tática, movimentação sem bola, marcação,
// pressão, decisões do portador (passe/chute/drible/cruzamento) e goleiro.
import { clamp, rand, gauss, angleDiff } from '../core/util.js';
import { PITCH, BALL_R } from './constants.js';
import * as A from './actions.js';
import { POS_GROUP } from '../data/database.js';

// parâmetros por dificuldade (0 Amador .. 4 Lendário)
const DIFF = {
  reaction: [0.5, 0.38, 0.28, 0.2, 0.14],
  passErr: [1.7, 1.35, 1.0, 0.85, 0.7],
  shotErr: [1.6, 1.3, 1.0, 0.86, 0.74],
  press: [0.45, 0.65, 0.85, 1.0, 1.12],
  tackle: [-0.18, -0.08, 0, 0.06, 0.12],
  gk: [-0.14, -0.07, 0, 0.05, 0.1],
  noise: [0.4, 0.26, 0.15, 0.08, 0.04],
  shootBias: [0.04, 0.0, 0, -0.01, -0.02],
};

export class TeamAI {
  constructor(match, team, level) {
    this.m = match;
    this.t = team;
    this.level = clamp(level, 0, 4);
    const L = this.level;
    this.reaction = DIFF.reaction[L];
    this.passErr = DIFF.passErr[L];
    this.shotErr = DIFF.shotErr[L];
    this.press = DIFF.press[L];
    this.tackleBonus = DIFF.tackle[L];
    this.gkBonus = DIFF.gk[L];
    this.noise = DIFF.noise[L];
    this.shootBias = DIFF.shootBias[L];
    this.timer = 0;
    this.runners = new Map();
    this.supportCache = new Map();
    this.tactic = team.tactic || 'balanced';
  }

  // ---------- referenciais do time -------------------------------------------
  tx(x) { return (x * this.t.dir + PITCH.HL) / PITCH.L; }          // 0 = própria linha, 1 = adversária
  tz(z) { return (z * this.t.dir) / PITCH.HW; }
  wx(tx) { return (tx * PITCH.L - PITCH.HL) * this.t.dir; }
  wz(tz) { return tz * PITCH.HW * this.t.dir; }
  get goalX() { return this.t.dir * PITCH.HL; }      // gol que atacamos
  get ownGoalX() { return -this.t.dir * PITCH.HL; }

  opp() { return this.m.opponents(this.t); }

  /** Linha de impedimento (penúltimo defensor adversário) no referencial do time. */
  offsideLine() {
    const xs = this.opp().players.filter((p) => !p.sentOff).map((p) => this.tx(p.pos.x)).sort((a, b) => b - a);
    const second = xs[1] ?? 0.5;
    return Math.max(second, 0.5, this.tx(this.m.ball.pos.x));
  }

  update(dt) {
    const m = this.m;
    const ball = m.ball;
    this.timer += dt;
    if (this.timer > 0.1) {
      this.timer = 0;
      this.computeIntercepts();
    }
    const inPlay = m.state === 'play';
    const owner = ball.owner || ball.holder;
    const attacking = owner ? owner.team === this.t : (m.lastTouchTeam === this.t && m.passTarget && m.passTarget.team === this.t);
    const bt = this.tx(ball.pos.x), bz = this.tz(ball.pos.z);
    const offT = this.offsideLine();
    const players = this.t.players.filter((p) => !p.sentOff);
    // papéis
    let chaser = null, presser = null, cover = null;
    if (inPlay && !owner) {
      chaser = this.bestInterceptor(players.filter((p) => !p.isGK));
      // passe em andamento para um companheiro: é ele quem vai buscar a bola
      const pt = m.passTarget;
      if (pt && pt.to && pt.to.team === this.t && !pt.to.sentOff && m.time - pt.time < 3.5) chaser = pt.to;
      if (chaser && chaser.controlled) chaser = null;
    } else if (inPlay && owner && owner.team !== this.t) {
      const fx = owner.pos.x + owner.vel.x * 0.7, fz = owner.pos.z + owner.vel.z * 0.7;
      const ranked = players.filter((p) => !p.isGK).map((p) => {
        const d = Math.hypot(p.pos.x - fx, p.pos.z - fz);
        // quem está entre o atacante e o gol leva vantagem
        const goalSide = (p.pos.x - owner.pos.x) * -this.t.dir > 0 ? -2 : 2;
        return { p, d: d + goalSide };
      }).sort((a, b) => a.d - b.d);
      const human = this.t.controlled;
      const pressingCall = this.t.callPress;
      for (const r of ranked) {
        if (r.p.controlled) continue;
        if (!presser) {
          // no time humano a IA só pressiona se o jogador controlado estiver longe ou se pediu pressão
          if (!human || pressingCall || Math.hypot(human.pos.x - owner.pos.x, human.pos.z - owner.pos.z) > 14) presser = r.p;
          else if (!cover) cover = r.p;
          continue;
        }
        if (!cover) { cover = r.p; break; }
      }
    }
    // marcação individual quando defendendo
    const marks = new Map();
    if (!attacking) {
      const threats = this.opp().players.filter((o) => !o.sentOff && !o.isGK && this.tx(o.pos.x) < 0.62 && o !== owner);
      const defenders = players.filter((p) => !p.isGK && p !== presser && p !== chaser && p !== cover && !p.controlled && POS_GROUP[p.role] !== 'FWD');
      const used = new Set();
      for (const d of defenders) {
        const home = this.shapeTarget(d, false, bt, bz, offT);
        let best = null, bd = 11;
        for (const o of threats) {
          if (used.has(o)) continue;
          const dd = Math.hypot(o.pos.x - home.x, o.pos.z - home.z);
          if (dd < bd) { bd = dd; best = o; }
        }
        if (best) { used.add(best); marks.set(d, best); }
      }
    }
    for (const p of players) {
      if (p.isGK) { this.updateGK(p, dt); continue; }
      if (p.controlled || p === ball.owner) continue;
      if (p.busy) continue;
      p.intent.jockey = false;
      if (!inPlay) { this.restartPositioning(p); continue; }
      if (p === chaser) {
        const ip = this.intercepts.get(p);
        const tx = ip ? ip.x : ball.pos.x, tz = ip ? ip.z : ball.pos.z;
        p.moveTo(tx, tz, 1, true, 0.1);
        this.maybeHeader(p);
        continue;
      }
      if (p === presser) { this.doPress(p, owner, dt); continue; }
      // na própria área todo mundo perto fecha o atacante
      if (owner && owner.team !== this.t && inPlay && this.tx(owner.pos.x) < 0.22 && Math.hypot(owner.pos.x - p.pos.x, owner.pos.z - p.pos.z) < 7 && !p.controlled) {
        this.doPress(p, owner, dt);
        continue;
      }
      if (p === cover) {
        const gx = this.ownGoalX;
        const dx = gx - owner.pos.x, dz = -owner.pos.z, d = Math.hypot(dx, dz) || 1;
        p.moveTo(owner.pos.x + dx / d * 7, owner.pos.z + dz / d * 7, 0.85, false);
        continue;
      }
      let target;
      if (marks.has(p)) {
        const o = marks.get(p);
        const gx = this.ownGoalX;
        const dx = gx - o.pos.x, dz = -o.pos.z, d = Math.hypot(dx, dz) || 1;
        const home = this.shapeTarget(p, false, bt, bz, offT);
        const mx = o.pos.x + dx / d * 1.8 + o.vel.x * 0.25, mz = o.pos.z + dz / d * 1.8 + o.vel.z * 0.25;
        target = { x: mx * 0.7 + home.x * 0.3, z: mz * 0.7 + home.z * 0.3, urg: 0.9 };
      } else target = this.shapeTarget(p, attacking, bt, bz, offT);
      p.moveTo(target.x, target.z, target.urg ?? 0.7, target.sprint, 0.6);
      // olhar para a bola quando parado
      if (Math.hypot(p.vel.x, p.vel.z) < 1) p.intent.face = Math.atan2(ball.pos.z - p.pos.z, ball.pos.x - p.pos.x); else p.intent.face = null;
      this.maybeHeader(p);
    }
    // portador da bola controlado pela IA
    const o = ball.owner;
    if (o && o.team === this.t && !o.controlled && inPlay) this.carrier(o, dt);
  }

  /** Posição na forma tática. */
  shapeTarget(p, attacking, bt, bz, offT) {
    const s = p.slot;
    const style = this.tactic === 'attacking' ? 0.04 : this.tactic === 'defensive' ? -0.05 : 0;
    let tx, tz, urg = 0.65, sprint = false;
    const grp = POS_GROUP[p.role];
    if (attacking) {
      const line = clamp(bt - 0.3 + style, 0.16, 0.56);
      tx = line + (s.x - 0.18) * 1.32;
      tz = s.z * 0.95 + bz * 0.12;
      // corridas em profundidade dos atacantes
      const run = this.runners.get(p);
      if (run && run.until > this.m.time) {
        tx = Math.min(0.95, offT + 0.1);
        tz = run.z;
        urg = 1; sprint = true;
      } else {
        if (grp === 'FWD' || s.x > 0.55) tx = Math.min(tx, offT - 0.008);
        if (grp === 'FWD' && bt > 0.6 && Math.random() < 0.004 * this.press) {
          this.runners.set(p, { until: this.m.time + rand(1.5, 2.8), z: clamp(s.z * 0.6 + rand(-0.2, 0.2), -0.6, 0.6) });
        }
        // na área quando a bola está no último terço
        if (bt > 0.72 && (grp === 'FWD' || p.role === 'CAM')) { tx = Math.max(tx, 0.84 + rand(0, 0.02)); tz = s.z * 0.45; }
      }
      // apoio ao portador
      const owner = this.m.ball.owner;
      if (owner && owner !== p && this.isSupporter(p, owner)) {
        const sp = this.supportSpot(p, owner);
        tx = this.tx(sp.x); tz = this.tz(sp.z); urg = 0.85;
      }
    } else {
      const line = clamp(bt - 0.33 + style, 0.08, 0.44);
      tx = line + (s.x - 0.18) * 0.88;
      tz = s.z * 0.64 + bz * 0.32;
      if (grp === 'FWD') tx = Math.max(tx, Math.min(bt, 0.5));
      urg = 0.8;
    }
    tx = clamp(tx, 0.04, 0.97);
    tz = clamp(tz, -0.95, 0.95);
    return { x: this.wx(tx), z: this.wz(tz), urg, sprint };
  }

  isSupporter(p, owner) {
    // os dois companheiros mais próximos (não goleiro) dão opção de passe
    const ds = this.t.players.filter((q) => q !== owner && !q.isGK && !q.sentOff && !q.controlled)
      .map((q) => [q, Math.hypot(q.pos.x - owner.pos.x, q.pos.z - owner.pos.z)]).sort((a, b) => a[1] - b[1]);
    return ds.slice(0, 2).some(([q]) => q === p);
  }

  supportSpot(p, owner) {
    const c = this.supportCache.get(p);
    if (c && c.t > this.m.time && c.owner === owner) return c;
    let best = null, bv = -1e9;
    const dir = this.t.dir;
    for (let i = 0; i < 10; i++) {
      const a = rand(-1.7, 1.7);
      const r = rand(9, 16);
      const x = owner.pos.x + Math.cos(a) * r * dir, z = owner.pos.z + Math.sin(a) * r;
      if (Math.abs(z) > PITCH.HW - 2 || Math.abs(x) > PITCH.HL - 2) continue;
      let open = 99;
      for (const o of this.opp().players) open = Math.min(open, Math.hypot(o.pos.x - x, o.pos.z - z));
      const fwd = (x - owner.pos.x) * dir;
      const v = Math.min(open, 9) + fwd * 0.12 - Math.hypot(x - p.pos.x, z - p.pos.z) * 0.08;
      if (v > bv) { bv = v; best = { x, z }; }
    }
    best = best || { x: p.pos.x, z: p.pos.z };
    best.t = this.m.time + 0.8;
    best.owner = owner;
    this.supportCache.set(p, best);
    return best;
  }

  restartPositioning(p) {
    // durante bola parada cada um vai para seu lugar (o jogo define alvos especiais)
    const sp = this.m.setPieceTarget(p);
    if (sp) { p.moveTo(sp.x, sp.z, 1, sp.d > 6, 0.3); return; }
    const bt = this.tx(this.m.ball.pos.x), bz = this.tz(this.m.ball.pos.z);
    const att = this.m.restartTeam === this.t;
    const t = this.shapeTarget(p, att, bt, bz, this.offsideLine());
    p.moveTo(t.x, t.z, 0.8, false, 0.6);
    p.intent.face = Math.atan2(this.m.ball.pos.z - p.pos.z, this.m.ball.pos.x - p.pos.x);
  }

  // ---------- interceptação -------------------------------------------------
  computeIntercepts() {
    const m = this.m, ball = m.ball;
    this.intercepts = this.intercepts || new Map();
    this.intercepts.clear();
    if (ball.owner || ball.holder) return;
    const traj = ball.predict();
    for (const p of this.t.players) {
      if (p.sentOff) continue;
      const vmax = p.maxSprint * 0.95;
      let found = null;
      if (!traj.length) found = { x: ball.pos.x, z: ball.pos.z, t: Math.hypot(ball.pos.x - p.pos.x, ball.pos.z - p.pos.z) / vmax + 0.2 };
      else {
        for (const q of traj) {
          if (q.y > (p.isGK ? 2.6 : 1.9)) continue;
          const d = Math.hypot(q.x - p.pos.x, q.z - p.pos.z) - 0.6;
          if (d / vmax + 0.18 <= q.t) { found = { x: q.x, z: q.z, t: q.t }; break; }
        }
        if (!found) { const l = traj[traj.length - 1]; found = { x: l.x, z: l.z, t: l.t + Math.hypot(l.x - p.pos.x, l.z - p.pos.z) / vmax }; }
      }
      this.intercepts.set(p, found);
    }
  }

  bestInterceptor(list) {
    if (!this.intercepts) return null;
    let best = null, bt = 1e9;
    for (const p of list) {
      const ip = this.intercepts.get(p);
      if (ip && ip.t < bt) { bt = ip.t; best = p; }
    }
    this.bestT = bt;
    return best;
  }

  // ---------- pressão e desarme ---------------------------------------------
  doPress(p, owner, dt) {
    const gx = this.ownGoalX;
    const dx = gx - owner.pos.x, dz = -owner.pos.z, d0 = Math.hypot(dx, dz) || 1;
    const tx = owner.pos.x + dx / d0 * 0.9 + owner.vel.x * 0.3, tz = owner.pos.z + dz / d0 * 0.9 + owner.vel.z * 0.3;
    const d = Math.hypot(owner.pos.x - p.pos.x, owner.pos.z - p.pos.z);
    p.moveTo(tx, tz, 0.75 + this.press * 0.25, d > 3.5, 0.1);
    if (d < 4) p.intent.face = Math.atan2(owner.pos.z - p.pos.z, owner.pos.x - p.pos.x);
    p.tackleCd = (p.tackleCd || 0) - dt;
    if (p.tackleCd > 0 || p.busy) return;
    if (d < 1.7) {
      p.tackleCd = 0.7 + rand(0, 0.6) / this.press;
      if (Math.random() < 0.55 * this.press) A.tackle(this.m, p);
    } else if (d < 2.8 && owner.speed > 5 && Math.random() < 0.015 * this.press) {
      // carrinho ocasional (arriscado)
      p.tackleCd = 2;
      A.slide(this.m, p, Math.atan2(this.m.ball.pos.z - p.pos.z, this.m.ball.pos.x - p.pos.x));
    }
  }

  maybeHeader(p) {
    const b = this.m.ball;
    if (b.owner || b.holder || p.busy || p.cooldown > 0) return;
    if (b.pos.y < 1.3 || b.pos.y > 3.4) return;
    const traj = b.predict();
    // a bola passará pela cabeça em ~0.35 s?
    const q = traj.find((pt) => pt.t >= 0.3 && pt.t <= 0.45);
    if (!q || q.y < 1.4 || q.y > 2.5) return;
    if (Math.hypot(q.x - p.pos.x, q.z - p.pos.z) > 1.4) return;
    const gx = this.goalX;
    const dGoal = Math.hypot(gx - p.pos.x, p.pos.z);
    let target = null;
    if (dGoal < 16) target = { x: gx, y: rand(0.4, 2.0), z: rand(-2.8, 2.8), goal: true };
    else if (this.tx(p.pos.x) < 0.3) target = null; // afastar
    else {
      const mate = this.bestPassTarget(p, true);
      if (mate) target = { x: mate.p.pos.x, y: 0.5, z: mate.p.pos.z };
    }
    A.header(this.m, p, target);
  }

  // ---------- portador da bola ----------------------------------------------
  carrier(p, dt) {
    const m = this.m;
    p.holdT += dt;
    p.decideT -= dt;
    const press = A.pressureOn(m, p);
    const gx = this.goalX;
    const dGoal = Math.hypot(gx - p.pos.x, p.pos.z);
    if (p.busy) return;
    if (p.decideT > 0) { this.dribble(p, dt); return; }
    p.decideT = this.reaction * (0.7 + Math.random() * 0.6) * (press > 0.6 ? 0.6 : 1);
    // modo jogador: companheiro pediu a bola
    const rq = this.requestPass;
    if (rq && rq.until > m.time && rq.to !== p && !rq.to.sentOff && p.holdT > 0.15) {
      this.requestPass = null;
      const d = Math.hypot(rq.to.pos.x - p.pos.x, rq.to.pos.z - p.pos.z);
      const type = rq.type === 'ground' && d > 32 ? 'lob' : rq.type;
      A.pass(m, p, rq.to, type);
      return;
    }
    const opts = [];
    // chute
    const xg = this.shotQuality(p);
    if (dGoal < 32) opts.push({ v: xg * 6 + (dGoal < 18 ? 0.6 : 0) + (dGoal < 11 ? 0.6 : 0) - this.shootBias * 10, kind: 'shot' });
    // passes
    const minHold = p.holdT < 0.25 && press < 0.5;
    if (!minHold) {
      for (const c of this.passOptions(p)) opts.push(c);
    }
    // cruzamento
    const bt = this.tx(p.pos.x), bzAbs = Math.abs(p.pos.z);
    if (bt > 0.76 && bzAbs > 15) {
      const inBox = this.t.players.filter((q) => q !== p && !q.sentOff && this.tx(q.pos.x) > 0.84 && Math.abs(q.pos.z) < 12).length;
      if (inBox) opts.push({ v: 0.9 + inBox * 0.35 + (bzAbs > 24 ? 0.4 : 0), kind: 'cross' });
    }
    // afastar
    if (bt < 0.2 && press > 0.6) opts.push({ v: 1.6, kind: 'clear' });
    // conduzir
    const space = this.spaceAhead(p);
    opts.push({ v: 0.35 + Math.min(space, 8) * 0.06 + (bt < 0.75 ? 0.25 : 0) - press * 0.9 + (p.a.dri - 70) * 0.01 - (bt > 0.88 ? 1 : 0) - Math.max(0, p.holdT - 3) * 0.15, kind: 'dribble' });
    for (const o of opts) o.v += gauss() * this.noise;
    opts.sort((a, b) => b.v - a.v);
    const best = opts[0];
    switch (best.kind) {
      case 'shot': {
        const power = clamp(0.55 + dGoal * 0.014 + rand(-0.05, 0.1), 0.45, 0.95);
        const finesse = dGoal > 14 && dGoal < 24 && Math.random() < 0.35;
        A.shoot(m, p, { power, finesse });
        break;
      }
      case 'pass': A.pass(m, p, best.to, best.type); break;
      case 'cross': {
        const targets = this.t.players.filter((q) => q !== p && !q.sentOff && this.tx(q.pos.x) > 0.8 && Math.abs(q.pos.z) < 14);
        const t = targets.sort((a, b) => Math.abs(a.pos.z) - Math.abs(b.pos.z))[0];
        const tx = gx - this.t.dir * rand(5, 11), tz = t ? t.pos.z * 0.5 : rand(-4, 4);
        A.pass(m, p, t || null, 'cross', { target: { x: tx, z: tz } });
        break;
      }
      case 'clear': A.clearance(m, p); break;
      default: this.dribble(p, dt);
    }
  }

  shotQuality(p) {
    const gx = this.goalX;
    const dx = gx - p.pos.x, dz = -p.pos.z;
    const d = Math.hypot(dx, dz);
    // ângulo de visão do gol
    const a1 = Math.atan2(PITCH.GOAL_HW - p.pos.z, Math.abs(dx)), a2 = Math.atan2(-PITCH.GOAL_HW - p.pos.z, Math.abs(dx));
    const view = Math.abs(a1 - a2);
    let q = view * 0.55 * Math.exp(-d / 22) * (0.6 + p.a.sho / 150);
    // bloqueadores na linha de chute
    let block = 0;
    for (const o of this.opp().players) {
      if (o.isGK) continue;
      const t = ((o.pos.x - p.pos.x) * dx + (o.pos.z - p.pos.z) * dz) / (d * d);
      if (t < 0 || t > 1) continue;
      const px = p.pos.x + dx * t, pz = p.pos.z + dz * t;
      const off = Math.hypot(o.pos.x - px, o.pos.z - pz);
      if (off < 1.2) block += 0.35;
    }
    q *= Math.max(0.15, 1 - block);
    return q;
  }

  passOptions(p) {
    const res = [];
    const m = this.m;
    const offT = this.offsideLine();
    const myT = this.tx(p.pos.x);
    for (const q of this.t.players) {
      if (q === p || q.sentOff) continue;
      const d = Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z);
      if (d < 4 || d > 48) continue;
      const qT = this.tx(q.pos.x);
      if (m.offsideEnabled && qT > offT + 0.004 && qT > 0.5 && qT > myT) continue;
      const safe = this.laneSafety(p, q.pos.x, q.pos.z, d);
      let open = 99;
      for (const o of this.opp().players) open = Math.min(open, Math.hypot(o.pos.x - q.pos.x, o.pos.z - q.pos.z));
      const prog = qT - myT;
      let v = prog * 3.2 + Math.min(open, 8) * 0.08 + (qT > 0.82 ? 0.4 : 0) - (q.isGK ? 0.8 : 0) - d * 0.012;
      v *= 1;
      v += (safe - 1) * 3.0;
      if (safe < 0.35) v -= 1.2;
      if (d > 30 && safe < 0.6) {
        // bola longa pelo alto
        res.push({ v: v * 0.8 + 0.1, kind: 'pass', to: q, type: 'lob' });
      } else res.push({ v, kind: 'pass', to: q, type: 'ground' });
      // passe em profundidade para quem corre
      const run = this.runners.get(q);
      if (run && run.until > m.time && qT > myT) {
        const tx = q.pos.x + this.t.dir * 7;
        const s2 = this.laneSafety(p, tx, q.pos.z, Math.hypot(tx - p.pos.x, q.pos.z - p.pos.z));
        res.push({ v: 1.2 + prog * 3 + (s2 - 1) * 1.5, kind: 'pass', to: q, type: 'through' });
      }
    }
    return res;
  }

  bestPassTarget(p, aerial = false) {
    const opts = this.passOptions(p).filter((o) => aerial || o.type === 'ground').sort((a, b) => b.v - a.v);
    return opts[0] ? { p: opts[0].to, v: opts[0].v } : null;
  }

  /** 0 = linha bloqueada, 1 = segura. */
  laneSafety(p, tx, tz, d) {
    const ballSpeed = 15;
    let worst = 1;
    for (const o of this.opp().players) {
      if (o.sentOff) continue;
      const dx = tx - p.pos.x, dz = tz - p.pos.z;
      const t = clamp(((o.pos.x - p.pos.x) * dx + (o.pos.z - p.pos.z) * dz) / (d * d), 0, 1);
      const px = p.pos.x + dx * t, pz = p.pos.z + dz * t;
      const reach = Math.hypot(o.pos.x - px, o.pos.z - pz);
      const tBall = (t * d) / ballSpeed;
      const tOpp = Math.max(0, reach - 0.8) / 7 + 0.25;
      const margin = tOpp - tBall;
      worst = Math.min(worst, clamp(0.5 + margin * 1.2, 0, 1));
    }
    return worst;
  }

  spaceAhead(p) {
    const dir = this.t.dir;
    let min = 20;
    for (const o of this.opp().players) {
      const dx = (o.pos.x - p.pos.x) * dir, dz = o.pos.z - p.pos.z;
      if (dx < -1) continue;
      const d = Math.hypot(dx, dz);
      if (Math.abs(Math.atan2(dz, dx)) < 0.8) min = Math.min(min, d);
    }
    return min;
  }

  dribble(p, dt) {
    const dir = this.t.dir;
    const gx = this.goalX;
    // direção desejada: para o gol, desviando de adversários próximos
    let vx = (gx - p.pos.x), vz = (0 - p.pos.z) * 0.6;
    const n = Math.hypot(vx, vz) || 1;
    vx /= n; vz /= n;
    for (const o of this.opp().players) {
      const dx = p.pos.x - o.pos.x, dz = p.pos.z - o.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 5 && d > 0.01) {
        const w = (5 - d) / 5 * 0.8;
        vx += dx / d * w; vz += dz / d * w;
      }
    }
    // evita sair pelas laterais
    if (Math.abs(p.pos.z) > PITCH.HW - 4) vz -= Math.sign(p.pos.z) * 1.5;
    if (dir * p.pos.x > PITCH.HL - 6) vx -= dir * 0.8;
    const space = this.spaceAhead(p);
    p.setIntent(vx, vz, 1, space > 7 && p.stamina > 0.3);
    p.intent.face = null;
    // drible quando um defensor encosta
    const press = A.pressureOn(this.m, p);
    if (press > 0.75 && p.a.dri > 70 && Math.random() < 0.02 * (p.a.dri / 80) && !p.busy) {
      const side = Math.random() < 0.5 ? 1 : -1;
      A.skillMove(this.m, p, -vz * side + vx * 0.5, vx * side + vz * 0.5);
    }
  }

  // ---------- goleiro ---------------------------------------------------------
  updateGK(gk, dt) {
    const m = this.m, b = m.ball;
    const gx = this.ownGoalX;
    const dir = this.t.dir;
    gk.gkReady = true;
    if (b.holder === gk) {
      gk.holdT += dt;
      gk.setIntent(0, 0, 0);
      const wait = this.t.human ? 1.6 : 1.3;
      if (gk.holdT > wait && !gk.busy && m.state === 'play') this.gkDistribute(gk);
      return;
    }
    if (gk.busy) return;
    if (m.state !== 'play') { this.restartPositioning(gk); return; }
    if (b.owner === gk) {
      gk.holdT += dt;
      if (gk.holdT > 0.6) {
        const opt = this.bestPassTarget(gk);
        if (opt && opt.v > -0.6) A.pass(m, gk, opt.p, 'ground'); else A.clearance(m, gk);
      }
      return;
    }
    // ameaça de chute
    const threat = this.shotThreat();
    if (threat) { this.gkReact(gk, threat); return; }
    gk.pendingSave = null;
    const inBox = (x, z) => dir * x < -PITCH.HL + PITCH.BOX_D + 1 && Math.abs(z) < PITCH.BOX_HW + 1;
    // bola solta na área: sai para pegar
    if (!b.owner && !b.holder && this.intercepts) {
      const mine = this.intercepts.get(gk);
      if (mine && inBox(mine.x, mine.z)) {
        let oppBest = 1e9;
        const oi = this.opp().ai?.intercepts;
        if (oi) for (const [, v] of oi) oppBest = Math.min(oppBest, v.t);
        else oppBest = 2;
        if (mine.t < oppBest - 0.1) { gk.moveTo(mine.x, mine.z, 1, true, 0.05); return; }
      }
    }
    // 1x1: atacante conduzindo na área
    const o = b.owner;
    if (o && o.team !== this.t && inBox(o.pos.x, o.pos.z)) {
      const d = Math.hypot(o.pos.x - gk.pos.x, o.pos.z - gk.pos.z);
      gk.moveTo(o.pos.x - dir * -0.6, o.pos.z * 0.9, 1, true, 0.1);
      gk.smotherCd = (gk.smotherCd || 0) - dt;
      if (d < 2.0 && gk.smotherCd <= 0) {
        gk.smotherCd = 1.2;
        const side = Math.sign(o.pos.z - gk.pos.z) || 1;
        gk.avatar && gk.avatar.play(side * dir > 0 ? 'gk_dive_L' : 'gk_dive_R', { dur: 1.1 });
        gk.setState('dive', 1.1, { contact: 0.15, fn: () => m.resolveSmother(gk, o) });
        gk.vel.set((o.pos.x - gk.pos.x) * 2, 0, (o.pos.z - gk.pos.z) * 2);
      }
      return;
    }
    // posicionamento na linha bola-gol
    const vx = b.pos.x - gx, vz = b.pos.z;
    const dist = Math.hypot(vx, vz) || 1;
    const stand = dist > 40 ? 2.2 + (dist - 40) * 0.08 : clamp(0.8 + (dist - 6) * 0.07, 0.6, 3.2);
    let tx = gx + vx / dist * stand, tz = vz / dist * stand;
    tz = clamp(tz, -PITCH.GOAL_HW + 0.3, PITCH.GOAL_HW - 0.3);
    if (dir * tx < -PITCH.HL + 0.4) tx = -dir * (PITCH.HL - 0.4);
    gk.moveTo(tx, tz, 0.9, dist < 20, 0.15);
    gk.intent.face = Math.atan2(b.pos.z - gk.pos.z, b.pos.x - gk.pos.x);
  }

  /** Detecta bola em direção ao gol. Retorna ponto e tempo de cruzamento da linha. */
  shotThreat() {
    const b = this.m.ball;
    if (b.owner || b.holder) return null;
    const dir = this.t.dir;
    if (b.vel.x * -dir < 5) return null;
    const gx = this.ownGoalX;
    const traj = b.predict();
    let prev = { x: b.pos.x, y: b.pos.y, z: b.pos.z, t: 0 };
    for (const q of traj) {
      if ((q.x - gx) * dir <= 0.4 && (prev.x - gx) * dir > 0.4) {
        const f = ((prev.x - gx) * dir - 0.4) / Math.max(1e-4, (prev.x - q.x) * dir);
        const z = prev.z + (q.z - prev.z) * f, y = prev.y + (q.y - prev.y) * f, t = prev.t + (q.t - prev.t) * f;
        if (Math.abs(z) < PITCH.GOAL_HW + 0.8 && y < PITCH.GOAL_H + 0.6 && t < 2.2) return { z, y, t, speed: b.speed };
        return null;
      }
      prev = q;
    }
    return null;
  }

  gkReact(gk, th) {
    const m = this.m;
    const dir = this.t.dir;
    const rating = gk.a.gk / 100 + this.gkBonus;
    if (!gk.pendingSave) {
      const dz = th.z - gk.pos.z;
      const reach = 2.4 + rating * 0.9;
      const corner = clamp((Math.abs(th.z) - 2.4) / 1.3, 0, 1) * 0.25 + (th.y > 1.9 ? 0.12 : 0);
      const speedF = clamp((th.speed - 16) / 20, 0, 1);
      const reachF = Math.abs(dz) / reach;
      let p = 0.5 + rating * 0.52 - reachF * reachF * 0.5 - speedF * 0.28 - corner;
      if (th.t < 0.3) p -= 0.25;
      if (Math.abs(th.z) > PITCH.GOAL_HW + 0.1 || th.y > PITCH.GOAL_H + 0.1) p = 0.98; // vai para fora: deixa
      p = clamp(p, 0.04, 0.97);
      const success = Math.random() < p && Math.abs(dz) < reach + 0.4;
      const canCatch = th.speed < 19 + rating * 6 && th.y < 2.0 && Math.random() < 0.45 + rating * 0.4;
      gk.pendingSave = { success, catch: canCatch && Math.abs(dz) < 1.2, z: th.z, y: th.y, dz, at: m.time + th.t, outside: Math.abs(th.z) > PITCH.GOAL_HW + 0.1 || th.y > PITCH.GOAL_H + 0.1 };
      const delay = clamp(0.16 + (1 - rating) * 0.35, 0.08, 0.45);
      gk.reactAt = m.time + delay;
    }
    const ps = gk.pendingSave;
    if (m.time < gk.reactAt) { gk.setIntent(0, 0, 0); return; }
    if (ps.outside) {
      gk.moveTo(gk.pos.x, clamp(ps.z, -PITCH.GOAL_HW, PITCH.GOAL_HW), 0.6, false, 0.2);
      return;
    }
    if (Math.abs(ps.dz) < 0.9 || !ps.success && Math.abs(ps.dz) < 0.6) {
      // defesa sem mergulho
      gk.moveTo(gk.pos.x, ps.z, 1, true, 0.05);
      return;
    }
    if (!gk.busy) {
      // mergulho: esquerda do goleiro depende do sentido em que ele olha
      const lateral = Math.sign(ps.dz);
      const leftOfGK = lateral * -dir > 0; // goleiro olha para +dir.x ; esquerda dele = -dir*z... (z positivo à direita quando olha para +x)
      const high = ps.y > 1.35;
      const anim = (high ? 'gk_dive_high_' : 'gk_dive_') + (leftOfGK ? 'L' : 'R');
      gk.avatar && gk.avatar.play(anim, { dur: 1.25 });
      const timeLeft = Math.max(0.2, ps.at - m.time);
      const vz = clamp(ps.dz / Math.min(timeLeft, 0.5), -7.5, 7.5) * (ps.success ? 1 : 0.75);
      gk.vel.set(0, 0, vz);
      gk.setState('dive', 1.3, {
        contact: 99,
        tick: (pl, dt) => {
          const t = pl.stateT;
          pl.y = t < 0.5 ? Math.sin((t / 0.5) * Math.PI) * (high ? 0.55 : 0.2) : 0;
          if (t > 0.6) pl.vel.multiplyScalar(Math.exp(-8 * dt));
        },
        end: (pl) => { pl.y = 0; pl.pendingSave = null; },
      });
      gk.stats.dives = (gk.stats.dives || 0) + 1;
    }
  }

  gkDistribute(gk) {
    const m = this.m;
    // arremesso curto para defensor livre ou chutão
    const cands = this.t.players.filter((q) => q !== gk && !q.sentOff).map((q) => {
      let open = 99;
      for (const o of this.opp().players) open = Math.min(open, Math.hypot(o.pos.x - q.pos.x, o.pos.z - q.pos.z));
      const d = Math.hypot(q.pos.x - gk.pos.x, q.pos.z - gk.pos.z);
      return { q, open, d };
    });
    const short = cands.filter((c) => c.open > 9 && c.d < 30 && c.d > 8).sort((a, b) => b.open - a.open)[0];
    if (short && Math.random() < 0.6) m.gkThrow(gk, short.q);
    else {
      const longT = cands.filter((c) => POS_GROUP[c.q.role] !== 'DEF').sort((a, b) => (b.q.pos.x - a.q.pos.x) * this.t.dir - (a.q.pos.x - b.q.pos.x) * this.t.dir * 0 + b.open - a.open)[0];
      m.gkKick(gk, longT ? longT.q : null);
    }
  }
}
