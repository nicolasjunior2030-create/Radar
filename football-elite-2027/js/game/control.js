// Controle humano: movimento relativo à câmera, passes direcionais, chute com
// barra de força, dribles, desarmes, troca de jogador e bolas paradas com mira.
import { clamp, angleDiff } from '../core/util.js';
import { PITCH, BALL_R } from './constants.js';
import * as A from './actions.js';
import { POS_GROUP } from '../data/database.js';

export class HumanControl {
  constructor(match, team, input, camera) {
    this.m = match;
    this.team = team;
    this.input = input;
    this.camera = camera;
    this.charge = null;          // { kind, t }
    this.buffer = null;
    this.switchCd = 0;
    this.aim = { x: 0, z: 0, y: 0.5, active: false };
    this.prompt = '';
    // mira do analógico (passes): ângulo no mundo, intensidade e instante do último uso
    this.aimAng = null;
    this.aimMag = 0;
    this.aimT = -9;
    this.aimHeld = false;
    this.preview = null;        // companheiro que receberá o passe se apertar agora
    this.lungeUntil = 0;
  }

  /** Atualiza a mira com o analógico; continua valendo por um instante após soltar. */
  updateAim(mv) {
    const now = this.m.time;
    if (mv.mag > 0.22) { this.aimAng = Math.atan2(mv.z, mv.x); this.aimMag = mv.mag; this.aimT = now; }
    this.aimHeld = this.aimAng != null && (mv.mag > 0.22 || now - this.aimT < 0.3);
  }

  /** Direção da mira: o analógico; sem analógico, para onde o jogador está virado. */
  aimAngle(p) { return this.aimHeld ? this.aimAng : p.ang; }

  /**
   * Companheiro dentro do cone da mira. Prioriza o mais alinhado com a direção;
   * a distância só desempata. Nunca escolhe alguém fora da mira (retorna null).
   */
  aimTarget(p, ang, type = 'ground') {
    const half = { ground: 0.5, through: 0.62, lob: 0.44, cross: 0.6 }[type] ?? 0.5;
    const maxD = type === 'ground' ? 50 : type === 'through' ? 58 : 72;
    let best = null, bv = -1e9;
    for (const q of this.team.players) {
      if (q === p || q.sentOff) continue;
      if (q.isGK && type !== 'ground') continue;
      // posição prevista: o companheiro se move enquanto a bola viaja
      const qx = q.pos.x + q.vel.x * 0.35, qz = q.pos.z + q.vel.z * 0.35;
      const dx = qx - p.pos.x, dz = qz - p.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 2.5 || d > maxD) continue;
      const da = Math.min(Math.abs(angleDiff(ang, Math.atan2(dz, dx))), Math.abs(angleDiff(ang, Math.atan2(q.pos.z - p.pos.z, q.pos.x - p.pos.x))));
      const tol = half + Math.atan2(1.0, d); // de perto o corpo do receptor alarga um pouco o cone
      if (da > tol) continue;
      let v = -da * 10 - d * (type === 'ground' ? 0.014 : 0.006);
      if (q.isGK) v -= 2;
      v += this.team.ai.laneSafety(p, qx, qz, d) * 0.5;
      if (v > bv) { bv = v; best = q; }
    }
    return best;
  }

  /** Ponto para um passe livre na direção da mira (dentro do campo). */
  freeTarget(p, ang, dist) {
    return {
      x: clamp(p.pos.x + Math.cos(ang) * dist, -PITCH.HL + 0.8, PITCH.HL - 0.8),
      z: clamp(p.pos.z + Math.sin(ang) * dist, -PITCH.HW + 0.8, PITCH.HW - 0.8),
    };
  }

  /** Executa passe curto / lançamento / passe longo na direção da mira. */
  aimedPass(p, type, ang) {
    const m = this.m;
    const pw = this.aimHeld ? this.aimMag : 0.6;
    if (type === 'ground') {
      const t = this.aimTarget(p, ang, 'ground');
      if (t) A.pass(m, p, t, 'ground', { errMul: 0.45 });
      else A.pass(m, p, null, 'ground', { target: this.freeTarget(p, ang, 12 + pw * 8), errMul: 0.45, vEnd: 4 });
      return t;
    }
    if (type === 'through') {
      const t = this.aimTarget(p, ang, 'through');
      if (t) {
        // espaço à frente do receptor: mistura mira, sentido do ataque e a corrida dele
        let fx = Math.cos(ang) * 0.7 + p.team.dir * 0.3, fz = Math.sin(ang) * 0.7;
        const sp = Math.hypot(t.vel.x, t.vel.z);
        if (sp > 2) { fx += (t.vel.x / sp) * 0.4; fz += (t.vel.z / sp) * 0.4; }
        const n = Math.hypot(fx, fz) || 1, lead = 5.5 + pw * 3.5;
        const target = {
          x: clamp(t.pos.x + t.vel.x * 0.5 + (fx / n) * lead, -PITCH.HL + 1, PITCH.HL - 1),
          z: clamp(t.pos.z + t.vel.z * 0.5 + (fz / n) * lead, -PITCH.HW + 1, PITCH.HW - 1),
        };
        A.pass(m, p, t, 'through', { target, errMul: 0.5, vEnd: 3 });
      } else A.pass(m, p, null, 'through', { target: this.freeTarget(p, ang, 20 + pw * 6), errMul: 0.5, vEnd: 3 });
      return t;
    }
    // passe longo / cruzamento pelo alto
    const crossZone = p.team.ai.tx(p.pos.x) > 0.7 && Math.abs(p.pos.z) > 13;
    if (crossZone) {
      const t = this.aimTarget(p, ang, 'cross');
      const gx = p.team.dir * PITCH.HL;
      let target;
      if (t && p.team.ai.tx(t.pos.x) > 0.78) target = { x: t.pos.x + t.vel.x * 0.8, z: t.pos.z + t.vel.z * 0.8 };
      else {
        const dBox = Math.hypot(gx - p.team.dir * 9 - p.pos.x, p.pos.z);
        target = this.freeTarget(p, ang, clamp(dBox, 10, 32));
      }
      A.pass(m, p, t, 'cross', { target, errMul: 0.6 });
      return t;
    }
    const t = this.aimTarget(p, ang, 'lob');
    if (t) A.pass(m, p, t, 'lob', { errMul: 0.5 });
    else A.pass(m, p, null, 'lob', { target: this.freeTarget(p, ang, 24 + pw * 10), errMul: 0.5 });
    return t;
  }

  /** Vetor de movimento no mundo a partir do analógico e da câmera. */
  worldMove() {
    const mv = this.input.move();
    const f = this.camera.groundForward();
    const rx = -f.z, rz = f.x;
    const x = rx * mv.x + f.x * mv.y, z = rz * mv.x + f.z * mv.y;
    return { x, z, mag: Math.hypot(mv.x, mv.y) };
  }

  update(dt) {
    const m = this.m, inp = this.input, team = this.team;
    this.switchCd -= dt;
    team.callPress = false;
    const st = m.state;
    this.prompt = '';
    if (st === 'setpiece' || st === 'kickoff' || st === 'shootout') { this.setPieceInput(dt); return; }
    m.aimMarker && (m.aimMarker.visible = false);
    if (st !== 'play') { this.charge = null; return; }
    let p = team.controlled;
    if (!p || p.sentOff) { p = m.closestTo(team, m.ball.pos.x, m.ball.pos.z); m.setControlled(team, p); }
    if (!p) return;
    const mv = this.worldMove();
    this.updateAim(mv);
    // troca de jogador
    if (inp.pressed('switch') && !m.pro && this.switchCd <= 0) { this.doSwitch(p, mv); p = team.controlled; }
    this.autoSwitch(p);
    p = team.controlled;
    // goleiro com a bola nas mãos: só distribuição
    if (m.ball.holder === p) {
      const ang = this.aimAngle(p);
      if (inp.pressed('pass')) { const t = this.aimTarget(p, ang, 'ground') || this.pickTarget(p, mv, 'ground'); if (t) m.gkThrow(p, t); }
      else if (inp.pressed('lob') || inp.pressed('shoot') || inp.pressed('through')) { const t = this.aimTarget(p, ang, 'lob') || this.pickTarget(p, mv, 'lob'); m.gkKick(p, t); }
      p.setIntent(0, 0, 0);
      return;
    }
    if (p.isGK && !p.controlledMove) return; // goleiro é guiado pela IA
    // movimento
    if (!p.busy) {
      p.setIntent(mv.x, mv.z, mv.mag, inp.isDown('sprint'));
      p.intent.face = null;
      p.intent.jockey = false;
    }
    // recepção assistida: quem vai receber o passe vai ao encontro da bola
    const pt = m.passTarget;
    if (pt && pt.to === p && pt.from && pt.from.team === this.team && !m.ball.owner && !m.ball.holder && m.time - pt.time < 3.5 && !p.busy) {
      const ip = this.team.ai.intercepts && this.team.ai.intercepts.get(p);
      if (ip) {
        let tx = ip.x - p.pos.x, tz = ip.z - p.pos.z;
        const d = Math.hypot(tx, tz);
        if (d > 0.01) { tx /= d; tz /= d; }
        const w = 0.3 * mv.mag; // o analógico ainda influencia um pouco
        const urg = d > 0.35 ? Math.min(1, 0.4 + d / 6) : 0;
        p.setIntent(tx * (1 - w) + mv.x * w, tz * (1 - w) + mv.z * w, urg, d > 5 || inp.isDown('sprint'));
        p.intent.face = Math.atan2(m.ball.pos.z - p.pos.z, m.ball.pos.x - p.pos.x);
        this.receiving = true;
      }
    } else this.receiving = false;
    this.preview = p.hasBall ? this.aimTarget(p, this.aimAngle(p), 'ground') : null;
    if (p.hasBall) this.withBall(p, mv, dt);
    else this.withoutBall(p, mv, dt);
  }

  doSwitch(p, mv) {
    const m = this.m, b = m.ball;
    let best = null, bv = -1e9;
    for (const q of this.team.players) {
      if (q === p || q.sentOff || q.isGK) continue;
      const d = Math.hypot(q.pos.x - b.pos.x, q.pos.z - b.pos.z);
      let v = -d;
      if (mv.mag > 0.4) {
        const ang = Math.atan2(q.pos.z - p.pos.z, q.pos.x - p.pos.x);
        const da = Math.abs(angleDiff(Math.atan2(mv.z, mv.x), ang));
        v = -da * 12 - Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z) * 0.25;
      }
      if (v > bv) { bv = v; best = q; }
    }
    if (best) { m.setControlled(this.team, best); this.switchCd = 0.15; }
  }

  autoSwitch(p) {
    const m = this.m, b = m.ball;
    if (m.pro || this.switchCd > 0) return;
    const owner = b.owner || b.holder;
    if (owner && owner.team === this.team) return;
    // passe nosso em andamento: o controle fica com quem vai receber
    const pt = m.passTarget;
    if (pt && pt.to && pt.to.team === this.team && !b.owner && m.time - pt.time < 3.5) return;
    const dp = Math.hypot(p.pos.x - b.pos.x, p.pos.z - b.pos.z);
    if (dp < 16) return;
    const c = m.closestTo(this.team, b.pos.x, b.pos.z);
    if (c && c !== p && Math.hypot(c.pos.x - b.pos.x, c.pos.z - b.pos.z) < dp * 0.45) {
      m.setControlled(this.team, c);
      this.switchCd = 1.2;
    }
  }

  /** Escolhe companheiro na direção do analógico (ou para onde o jogador olha). */
  pickTarget(p, mv, type) {
    const dirA = mv.mag > 0.3 ? Math.atan2(mv.z, mv.x) : p.ang;
    let best = null, bv = -1e9;
    for (const q of this.team.players) {
      if (q === p || q.sentOff) continue;
      if (q.isGK && type !== 'ground') continue;
      const dx = q.pos.x - p.pos.x, dz = q.pos.z - p.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 3) continue;
      const da = Math.abs(angleDiff(dirA, Math.atan2(dz, dx)));
      if (da > 1.25) continue;
      let v = -da * 3.2 - d * (type === 'lob' ? 0.01 : 0.045);
      if (type === 'through' && POS_GROUP[q.role] === 'FWD') v += 0.6;
      if (q.isGK) v -= 1.5;
      // penaliza linha bloqueada
      v += (this.team.ai.laneSafety(p, q.pos.x, q.pos.z, d) - 1) * 1.2;
      if (v > bv) { bv = v; best = q; }
    }
    return best;
  }

  withBall(p, mv, dt) {
    const inp = this.input, m = this.m;
    // carga do chute
    for (const k of ['shoot', 'finesse', 'power']) {
      if (inp.pressed(k) && !this.charge && !p.busy) this.charge = { kind: k, t: 0 };
    }
    if (this.charge) {
      this.charge.t += dt;
      const k = this.charge.kind;
      if (inp.released(k) || this.charge.t > 1.05 || !inp.isDown(k)) {
        const power = clamp(0.2 + this.charge.t / 0.9 * 0.8, 0.2, 1);
        const aimZ = mv.mag > 0.35 ? clamp(mv.z * p.team.dir * 0 + mv.z * 1.4, -1, 1) : null;
        A.shoot(m, p, { power, finesse: k === 'finesse', powerShot: k === 'power', aimZ: aimZ });
        this.charge = null;
      }
      return;
    }
    if (p.busy) return;
    const ang = this.aimAngle(p);
    if (inp.pressed('pass')) this.aimedPass(p, 'ground', ang);
    else if (inp.pressed('through')) this.aimedPass(p, 'through', ang);
    else if (inp.pressed('lob')) this.aimedPass(p, 'lob', ang);
    else if (inp.pressed('skill')) {
      let dx = mv.x, dz = mv.z;
      if (inp.padRight.x || inp.padRight.y) {
        const f = this.camera.groundForward();
        dx = -f.z * inp.padRight.x + f.x * inp.padRight.y; dz = f.x * inp.padRight.x + f.z * inp.padRight.y;
      }
      A.skillMove(m, p, dx, dz);
    }
  }

  withoutBall(p, mv, dt) {
    const inp = this.input, m = this.m, b = m.ball;
    const owner = b.owner || b.holder;
    const dBall = Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z);
    // pedido de passe (modo jogador)
    if (m.pro && owner && owner.team === this.team && owner !== p) {
      if (inp.pressed('pass')) { this.team.ai.requestPass = { to: p, type: 'ground', until: m.time + 2 }; this.m.emit('callPass', {}); }
      if (inp.pressed('through')) { this.team.ai.requestPass = { to: p, type: 'through', until: m.time + 2 }; this.m.emit('callPass', {}); }
      if (inp.pressed('shoot') || inp.pressed('lob')) { this.team.ai.requestPass = { to: p, type: 'lob', until: m.time + 2 }; }
      return;
    }
    // bola solta perto: chute/passe de primeira ou cabeceio
    if (!owner) {
      const high = b.pos.y > 1.2;
      const anyPress = inp.pressed('shoot') || inp.pressed('pass') || inp.pressed('finesse') || inp.pressed('power') || inp.pressed('lob') || inp.pressed('through');
      if (anyPress) this.buffer = { shoot: inp.pressed('shoot') || inp.pressed('finesse') || inp.pressed('power'), pass: inp.pressed('pass'), lob: inp.pressed('lob'), through: inp.pressed('through'), t: m.time, mv, ang: this.aimAngle(p) };
      const buf = this.buffer && m.time - this.buffer.t < 0.7 ? this.buffer : null;
      if (buf && !p.busy) {
        if (high && dBall < 2.2 && b.pos.y < 3) {
          const gx = p.team.dir * PITCH.HL;
          const dGoal = Math.hypot(gx - p.pos.x, p.pos.z);
          let target = null;
          if (buf.shoot && dGoal < 22) target = { x: gx, y: 1.0, z: clamp(buf.mv.z * 3, -3, 3), goal: true };
          else if (buf.pass || buf.through) { const t = this.aimTarget(p, buf.ang, 'ground'); target = t ? { x: t.pos.x, y: 0.5, z: t.pos.z } : { ...this.freeTarget(p, buf.ang, 12), y: 0.5 }; }
          A.header(m, p, target);
          this.buffer = null;
          return;
        }
        if (!high && dBall < 1.6 && p.cooldown <= 0) {
          if (buf.shoot) A.shoot(m, p, { power: 0.75, aimZ: buf.mv.mag > 0.35 ? clamp(buf.mv.z * 1.4, -1, 1) : null });
          else if (buf.pass) this.aimedPass(p, 'ground', buf.ang);
          else if (buf.through) this.aimedPass(p, 'through', buf.ang);
          else if (buf.lob) this.aimedPass(p, 'lob', buf.ang);
          this.buffer = null;
          return;
        }
      }
    }
    if (p.busy) return;
    // defesa
    if (owner && owner.team !== this.team) {
      const dO = Math.hypot(owner.pos.x - p.pos.x, owner.pos.z - p.pos.z);
      if (inp.pressed('pass') || inp.pressed('tackle')) {
        // perto: dá o bote; longe: investe no portador e desarma ao chegar
        if (dO < 2.6) A.tackle(m, p); else this.lungeUntil = m.time + 1.0;
      } else if (inp.pressed('shoot') || inp.pressed('slide')) {
        const ang = mv.mag > 0.3 ? Math.atan2(mv.z, mv.x) : Math.atan2(owner.pos.z - p.pos.z, owner.pos.x - p.pos.x);
        A.slide(m, p, ang);
        this.lungeUntil = 0;
      }
      if (this.lungeUntil > m.time && !p.busy) {
        p.moveTo(owner.pos.x + owner.vel.x * 0.3, owner.pos.z + owner.vel.z * 0.3, 1, true, 0.05);
        if (dO < 2.2) { A.tackle(m, p); this.lungeUntil = 0; }
      }
      if (inp.isDown('through')) this.team.callPress = true;
      if (inp.isDown('lob')) {
        // marcação/contenção: fica entre o atacante e o gol, de frente para ele
        const gx = -this.team.dir * PITCH.HL;
        const dx = gx - owner.pos.x, dz = -owner.pos.z, d = Math.hypot(dx, dz) || 1;
        const tx = owner.pos.x + dx / d * 1.6 + mv.x * 1.2, tz = owner.pos.z + dz / d * 1.6 + mv.z * 1.2;
        p.moveTo(tx, tz, 0.9, false, 0.1);
        p.intent.face = Math.atan2(owner.pos.z - p.pos.z, owner.pos.x - p.pos.x);
        p.intent.jockey = true;
      }
    } else if (!owner && (inp.pressed('shoot') || inp.pressed('slide')) && dBall < 4 && dBall > 1.6) {
      // carrinho em bola dividida
      A.slide(m, p, Math.atan2(b.pos.z - p.pos.z, b.pos.x - p.pos.x));
    }
  }

  // ---------------------------------------------------------- bolas paradas
  setPieceInput(dt) {
    const m = this.m, inp = this.input, r = m.restart;
    if (!r) return;
    const mv = this.worldMove();
    const marker = m.aimMarker;
    // goleiro humano no pênalti: escolhe o lado no momento da cobrança
    if ((r.type === 'penalty') && r.team !== this.team) {
      this.prompt = 'Goleiro: segure a direção para escolher o canto';
      const gk = this.team.gk;
      if (r.taker.state === 'kick' && !this.gkChosen) {
        this.gkChosen = true;
        const side = mv.mag > 0.3 ? Math.sign(mv.z) : 0;
        m.gkGuessPenalty(gk, 0, 0, side);
        if (m.state !== 'shootout') {
          // pênalti durante o jogo: força o mergulho imediatamente
          gk.penaltyDive.at = m.time + 0.2;
          this.forceGK = gk;
        }
      }
      if (r.taker.state !== 'kick') this.gkChosen = false;
      if (this.forceGK) { if (m.updatePenaltyGK(this.forceGK)) this.forceGK = null; }
      return;
    }
    if (r.team !== this.team) { if (marker) marker.visible = false; return; }
    const taker = r.taker;
    if (!taker || taker.busy) return;
    if (m.state === 'setpiece' && m.stateT < 0.5) return;
    const b = m.ball;
    const dir = this.team.dir;
    const gx = dir * PITCH.HL;
    if (!this.aimFor || this.aimFor !== r) {
      this.aimFor = r;
      this.charge = null;
      if (r.type === 'corner') { this.aim.x = gx - dir * 9; this.aim.z = 0; }
      else if (r.type === 'goalkick') { this.aim.x = 0; this.aim.z = 0; }
      else if (r.type === 'freekick' || r.type === 'penalty') { this.aim.z = 0; this.aim.y = 0.5; }
    }
    const move = (sp) => { this.aim.x += mv.x * sp * dt; this.aim.z += mv.z * sp * dt; };
    if (marker) { marker.visible = false; marker.rotation.set(0, 0, 0); marker.scale.setScalar(1); }
    switch (r.type) {
      case 'kickoff':
        this.prompt = 'Passe (J / A) para dar a saída';
        if (inp.pressed('pass') || inp.pressed('through') || inp.pressed('lob')) A.pass(m, taker, r.receiver || m.closestTo(this.team, 0, 0, taker), 'ground');
        break;
      case 'throwin': {
        this.prompt = 'Lateral: direção + Passe (curto) ou Passe longo';
        const t = this.pickTarget(taker, mv.mag > 0.3 ? mv : { x: -Math.sign(taker.pos.z) * 0 + 0, z: -Math.sign(taker.pos.z), mag: 1 }, 'ground');
        if (t && marker) { marker.visible = true; marker.position.set(t.pos.x, 0.04, t.pos.z); }
        if (inp.pressed('pass')) m.throwIn(taker, t);
        else if (inp.pressed('lob') || inp.pressed('through')) m.throwIn(taker, this.pickTarget(taker, mv.mag > 0.3 ? mv : { x: dir, z: 0, mag: 1 }, 'lob') || t, true);
        break;
      }
      case 'corner':
      case 'goalkick': {
        move(r.type === 'corner' ? 9 : 16);
        this.aim.x = clamp(this.aim.x, -PITCH.HL + 2, PITCH.HL - 2);
        this.aim.z = clamp(this.aim.z, -PITCH.HW + 2, PITCH.HW - 2);
        if (marker) { marker.visible = true; marker.position.set(this.aim.x, 0.04, this.aim.z); }
        this.prompt = r.type === 'corner' ? 'Escanteio: mire e Cruzar (L / X) · Passe curto (J / A)' : 'Tiro de meta: mire e Passe longo (L) · Passe curto (J)';
        if (inp.pressed('lob') || inp.pressed('shoot') || inp.pressed('through')) {
          if (r.type === 'goalkick') { b.owner = taker; }
          A.pass(m, taker, null, r.type === 'corner' ? 'cross' : 'lob', { target: { x: this.aim.x, z: this.aim.z } });
        } else if (inp.pressed('pass')) {
          if (r.type === 'goalkick') b.owner = taker;
          A.pass(m, taker, m.closestTo(this.team, b.pos.x, b.pos.z, taker), 'ground');
        }
        break;
      }
      case 'freekick':
      case 'penalty': {
        const direct = r.type === 'penalty' || r.direct;
        if (direct) {
          this.aim.z = clamp(this.aim.z + mv.z * 2.2 * dt * (r.type === 'penalty' ? 1.3 : 1), -1, 1);
          const up = this.input.move().y;
          this.aim.y = clamp(this.aim.y + up * 0.9 * dt, 0, 1);
          if (marker) { marker.visible = true; marker.position.set(gx - dir * 0.05, 0.25 + this.aim.y * 1.9, this.aim.z * (PITCH.GOAL_HW - 0.45)); marker.rotation.set(0, 0, Math.PI / 2); marker.scale.setScalar(0.55); }
          this.prompt = r.type === 'penalty' ? 'Pênalti: mire com a direção e segure Chute (K / B) para a força' : 'Falta: mire, segure Chute (K) ou Colocado (O) · Passe (J)';
          for (const k of ['shoot', 'finesse', 'power']) if (inp.pressed(k) && !this.charge) this.charge = { kind: k, t: 0 };
          if (this.charge) {
            this.charge.t += dt;
            const k = this.charge.kind;
            if (!inp.isDown(k) || this.charge.t > 1.05) {
              const power = clamp(0.2 + this.charge.t / 0.9 * 0.8, 0.2, 1);
              if (r.type === 'penalty') m.takePenalty(taker, { aimZ: this.aim.z, aimY: this.aim.y, power });
              else A.shoot(m, taker, { power, aimZ: this.aim.z, aimY: this.aim.y, finesse: k === 'finesse', powerShot: k === 'power' });
              this.charge = null;
              if (marker) marker.visible = false;
              return;
            }
          }
          if (r.type === 'freekick' && inp.pressed('pass')) { b.owner = taker; const t = this.pickTarget(taker, mv, 'ground'); if (t) A.pass(m, taker, t, 'ground'); }
          if (r.type === 'freekick' && inp.pressed('lob')) { b.owner = taker; const t = this.pickTarget(taker, mv, 'lob'); A.pass(m, taker, t, 'lob', t ? {} : { target: { x: gx - dir * 8, z: 0 } }); }
        } else {
          this.prompt = 'Falta: Passe (J) · Lançamento (I) · Passe longo (L)';
          if (inp.pressed('pass')) { const t = this.pickTarget(taker, mv, 'ground'); if (t) A.pass(m, taker, t, 'ground'); }
          else if (inp.pressed('through')) { const t = this.pickTarget(taker, mv, 'through'); if (t) A.pass(m, taker, t, 'through'); }
          else if (inp.pressed('lob')) { const t = this.pickTarget(taker, mv, 'lob'); if (t) A.pass(m, taker, t, 'lob'); }
        }
        break;
      }
    }
  }
}
