// Partida: entidades, regras, bolas paradas, cronômetro, placar e estatísticas.
import * as THREE from 'three';
import { clamp, rand, pick, gauss } from '../core/util.js';
import { PITCH, BALL_R } from './constants.js';
import { Ball, solveLob, groundPassSpeed } from './ball.js';
import { Player } from './player.js';
import { TeamAI } from './ai.js';
import * as A from './actions.js';
import { FORMATIONS, autoLineup, POS_GROUP } from '../data/database.js';
import { PlayerAvatar, SKIN_TONES, HAIR_COLORS } from '../render/playerModel.js';
import { radialTexture } from '../render/textures.js';

const FIXED = 1 / 60;

export class Match {
  /**
   * cfg: { world, home, away (clubes), kits {home, away}, lineups {home, away}, difficulty, halfLength,
   *        humanTeam: 0 | 1 | null, proId (modo jogador), offside, quality, shadows, knockout }
   */
  constructor(cfg, scene) {
    this.cfg = cfg;
    this.scene = scene;
    this.world = cfg.world;
    this.ball = new Ball();
    this.time = 0;           // tempo real de simulação (s)
    this.clock = 0;          // relógio de jogo (s)
    this.half = 1;
    this.added = [0, 0];
    this.stoppages = 0;
    this.state = 'intro';
    this.stateT = 0;
    this.events = [];
    this.offsideEnabled = cfg.offside !== false;
    this.clockRate = (45 * 60) / ((cfg.halfLength || 3) * 60);
    this.acc = 0;
    this.lastTouchTeam = null;
    this.passTarget = null;
    this.restart = null;
    this.restartTeam = null;
    this.goalsLog = [];
    this.cards = [];
    this.shootout = null;
    this.paused = false;
    this.teams = [this.makeTeam(0, cfg.home, cfg.kits.home, cfg.lineups?.home), this.makeTeam(1, cfg.away, cfg.kits.away, cfg.lineups?.away)];
    this.teams[0].dir = 1;
    this.teams[1].dir = -1;
    this.firstKickoff = Math.random() < 0.5 ? 0 : 1;
    for (const t of this.teams) {
      t.human = cfg.humanTeam === t.idx;
      const lvl = t.human ? 2 : (cfg.difficulty ?? 2);
      t.ai = new TeamAI(this, t, lvl);
    }
    this.pro = null;
    if (cfg.proId) {
      for (const t of this.teams) for (const p of t.players) if (p.data.id === cfg.proId) this.pro = p;
    }
  }

  makeTeam(idx, club, kit, lineup) {
    const world = this.world;
    lineup = lineup || autoLineup(world, club);
    const slots = FORMATIONS[lineup.formation] || FORMATIONS['4-4-2'];
    const team = {
      idx, club, kit, lineup, formation: lineup.formation, players: [], bench: lineup.bench.map((id) => world.players[id]).filter(Boolean),
      score: 0, controlled: null, callPress: false, tactic: lineup.tactic || 'balanced', subsLeft: 5,
      stats: { possession: 0, shots: 0, onTarget: 0, passes: 0, passesOk: 0, fouls: 0, corners: 0, offsides: 0, yellow: 0, red: 0, saves: 0 },
    };
    lineup.starters.forEach((pid, i) => {
      const data = world.players[pid];
      if (!data) return;
      const s = slots[i];
      const p = new Player(this, team, data, { pos: s[0], x: s[1], z: s[2] });
      team.players.push(p);
    });
    team.gk = team.players.find((p) => p.isGK) || team.players[0];
    return team;
  }

  opponents(team) { return this.teams[1 - team.idx]; }

  // ------------------------------------------------------------ visual
  async createVisuals(quality = 'high', shadows = false) {
    const scene = this.scene;
    this.quality = quality;
    for (const t of this.teams) {
      for (const p of t.players) this.createAvatar(p, t, quality, shadows);
    }
    // sombras falsas (instanciadas)
    const tex = radialTexture('rgba(0,0,0,0.5)', 'rgba(0,0,0,0)');
    const n = 24;
    const blob = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }), n);
    blob.renderOrder = 1;
    blob.frustumCulled = false;
    scene.add(blob);
    this.blob = blob;
    // indicador do jogador controlado
    const ringGeo = new THREE.RingGeometry(0.62, 0.8, 32).rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: '#c8ff2e', transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false });
    this.ring = new THREE.Mesh(ringGeo, ringMat);
    this.ring.renderOrder = 2;
    const arrowGeo = new THREE.ConeGeometry(0.16, 0.36, 3).rotateX(Math.PI);
    this.arrow = new THREE.Mesh(arrowGeo, ringMat);
    const pointer = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 3).rotateZ(-Math.PI / 2).rotateX(-Math.PI / 2), ringMat);
    pointer.position.set(0, 0.02, 0);
    this.pointer = pointer;
    scene.add(this.ring, this.arrow, this.pointer);
    // companheiro que receberá o passe pela mira
    this.targetRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 28).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#2bd9ff', transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }));
    this.targetRing.renderOrder = 2;
    this.targetRing.visible = false;
    scene.add(this.targetRing);
    // alvo de mira em bolas paradas
    this.aimMarker = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.75, 24).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#2bd9ff', transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }));
    this.aimMarker.visible = false;
    scene.add(this.aimMarker);
  }

  createAvatar(p, t, quality, shadows) {
    const d = p.data;
    const kit = p.isGK ? t.club.kits.gk : t.kit;
    const look = {
      skin: SKIN_TONES[d.look.skin] || SKIN_TONES[2],
      hair: HAIR_COLORS[d.look.hair] || HAIR_COLORS[0],
      hairStyle: d.look.hairStyle,
      height: d.look.height,
      build: d.look.build,
      shirt: kit.shirt, shirt2: kit.shirt2, pattern: kit.pattern, shorts: kit.shorts, socks: kit.socks, socks2: kit.shirt2,
      number: d.number, numberColor: numberColorFor(kit),
      boots: d.look.boots || pick(['#111111', '#f5f5f5', '#1e3a8a', '#b91c1c']),
      boots2: d.look.boots2 || '#e8ff3a',
      gloves: p.isGK ? '#e8ff3a' : null,
      longSleeve: p.isGK,
    };
    const av = new PlayerAvatar(look, { quality, shadows });
    this.scene.add(av.root);
    p.attach(av);
  }

  disposeVisuals() {
    for (const t of this.teams) for (const p of t.players) if (p.avatar) { p.avatar.root.removeFromParent(); p.avatar.dispose(); }
    for (const o of [this.blob, this.ring, this.arrow, this.pointer, this.aimMarker, this.targetRing]) {
      if (!o) continue;
      o.removeFromParent();
      o.geometry.dispose();
      if (o.material.map) o.material.map.dispose();
      o.material.dispose();
    }
  }

  // ------------------------------------------------------------ eventos
  emit(type, data = {}) { this.events.push({ type, ...data, t: this.time }); }
  drainEvents() { const e = this.events; this.events = []; return e; }

  get minute() { return Math.floor(this.clock / 60); }
  clockText() {
    const total = this.clock;
    const base = this.half === 1 ? 2700 : 5400;
    if (total > base) {
      const extra = total - base;
      return `${base / 60}+${Math.floor(extra / 60) + 1}'`;
    }
    const m = Math.floor(total / 60), s = Math.floor(total % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  // ------------------------------------------------------------ início
  start() {
    this.setKickoff(this.firstKickoff);
    this.state = 'intro';
    this.stateT = 0;
  }

  formationPos(p, ownHalf = true) {
    const t = p.team;
    let tx = p.slot.x, tz = p.slot.z;
    if (ownHalf) tx = Math.min(0.46, tx * 0.85 + 0.02);
    return { x: (tx * PITCH.L - PITCH.HL) * t.dir, z: tz * PITCH.HW * t.dir * 0.9 };
  }

  setKickoff(teamIdx) {
    this.ball.reset(0, 0);
    this.ball.lastTouch = null;
    const kt = this.teams[teamIdx];
    this.restartTeam = kt;
    for (const t of this.teams) {
      for (const p of t.players) {
        if (p.sentOff) continue;
        const fp = this.formationPos(p, true);
        p.pos.set(fp.x, 0, fp.z);
        p.vel.set(0, 0, 0);
        p.ang = t.dir > 0 ? 0 : Math.PI;
        p.state = 'free'; p.action = null; p.y = 0;
        p.setIntent(0, 0, 0);
        p.intent.face = null;
        if (t !== kt && Math.hypot(p.pos.x, p.pos.z) < PITCH.CIRCLE_R + 0.5) {
          const k = (PITCH.CIRCLE_R + 0.8) / (Math.hypot(p.pos.x, p.pos.z) || 1);
          p.pos.x *= k; p.pos.z *= k;
        }
      }
    }
    // dois atacantes no centro
    const fw = kt.players.filter((p) => !p.sentOff && !p.isGK).sort((a, b) => b.slot.x - a.slot.x);
    const taker = fw[0], mate = fw[1];
    taker.pos.set(-kt.dir * 0.35, 0, 0.1);
    if (mate) mate.pos.set(-kt.dir * 1.0, 0, 5.5 * kt.dir);
    this.ball.owner = null;
    this.restart = { type: 'kickoff', team: kt, taker, x: 0, z: 0, receiver: mate };
    this.passTarget = null;
    this.offsideSet = null;
    if (kt.human) this.setControlled(kt, taker);
    const other = this.opponents(kt);
    if (other.human) this.setControlled(other, this.closestTo(other, 0, 0));
  }

  setControlled(team, p) {
    if (this.pro && team === this.pro.team) p = this.pro;
    if (team.controlled === p) return;
    if (team.controlled) team.controlled.intent.jockey = false;
    team.controlled = p;
    if (p) { p.intent.face = null; this.emit('switch', { team: team.idx, player: p }); }
  }

  closestTo(team, x, z, exclude = null, noGK = true) {
    let best = null, bd = 1e9;
    for (const p of team.players) {
      if (p.sentOff || p === exclude || (noGK && p.isGK)) continue;
      const d = Math.hypot(p.pos.x - x, p.pos.z - z);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  }

  // ------------------------------------------------------------ laço
  update(dt) {
    if (this.paused) return;
    dt = Math.min(dt, 0.1);
    // entrada humana: uma vez por quadro (detecção de toques não pode repetir/perder)
    if (this.humanControl) this.humanControl.update(dt);
    this.acc += dt;
    let steps = 0;
    while (this.acc >= FIXED && steps < 6) {
      this.fixedStep(FIXED);
      this.acc -= FIXED;
      steps++;
    }
    if (steps >= 6) this.acc = 0;
  }

  fixedStep(dt) {
    this.time += dt;
    this.stateT += dt;
    const s = this.state;
    if (s === 'intro') { if (this.stateT > 4.0) this.setState('kickoff'); }
    for (const t of this.teams) t.ai.update(dt);
    for (const t of this.teams) for (const p of t.players) if (!p.sentOff) p.update(dt);
    this.separatePlayers();
    // bola
    if (this.ball.holder) {
      const h = this.ball.holder;
      const up = h.state === 'throw' || this.restart?.type === 'throwin' ? 2.05 : 1.05;
      this.ball.pos.set(h.pos.x + h.dirX * 0.32, up + h.y, h.pos.z + h.dirZ * 0.32);
      this.ball.vel.set(h.vel.x, 0, h.vel.z);
    } else if (this.ball.owner) {
      this.ball.owner.dribble(this.ball, dt);
    } else {
      this.ball.step(dt);
      for (const e of this.ball.events) this.onBallEvent(e);
    }
    const s2 = this.state; // pode ter mudado durante as ações deste passo (ex.: cobrança executada)
    if (s2 !== s) return;
    if (s === 'play') {
      this.updateControl(dt);
      this.checkOut();
      this.updateClock(dt);
      this.updatePossession(dt);
    } else if (s === 'kickoff') {
      this.updateKickoff(dt);
    } else if (s === 'dead') {
      this.updateClock(dt);
      if (this.stateT > (this.deadWait || 1.3)) this.setupRestart();
    } else if (s === 'setpiece') {
      this.updateClock(dt * 0.5);
      this.updateSetPiece(dt);
    } else if (s === 'goal') {
      if (this.stateT > 5.2) {
        if (this.shootout) this.nextShootoutKick();
        else { this.setKickoff(this.lastConceded); this.setState('kickoff'); }
      }
    } else if (s === 'shootout') {
      this.updateShootout(dt);
    }
    if (this.pendingEnd && (s === 'play' || s === 'dead') ) this.checkHalfEnd();
  }

  setState(s) {
    this.state = s;
    this.stateT = 0;
    this.emit('state', { state: s });
  }

  separatePlayers() {
    const all = [];
    for (const t of this.teams) for (const p of t.players) if (!p.sentOff && p.state !== 'slide' && p.state !== 'fallen' && p.state !== 'dive') all.push(p);
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        const a = all[i], b = all[j];
        const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < 0.42 && d2 > 1e-6) {
          const d = Math.sqrt(d2), push = (0.65 - d) * 0.5;
          const nx = dx / d, nz = dz / d;
          // quem tem mais força física empurra mais
          const wa = b.a.phy / (a.a.phy + b.a.phy);
          a.pos.x -= nx * push * wa * 2; a.pos.z -= nz * push * wa * 2;
          b.pos.x += nx * push * (1 - wa) * 2; b.pos.z += nz * push * (1 - wa) * 2;
        }
      }
    }
  }

  // ------------------------------------------------------------ posse/controle
  updateControl(dt) {
    const b = this.ball;
    if (b.holder) return;
    if (b.owner) {
      this.contestOwner(dt);
      return;
    }
    // defesas do goleiro (decididas na reação, aplicadas quando a bola chega)
    for (const t of this.teams) {
      const gk = t.gk;
      const ps = gk && gk.pendingSave;
      if (!ps || ps.done) continue;
      const ahead = (b.pos.x - gk.pos.x) * t.dir;
      if (ahead < 0.7 && ahead > -1.2) {
        ps.done = true;
        const reach = gk.state === 'dive' ? 3.0 : 1.4;
        const lateral = Math.abs(b.pos.z - gk.pos.z);
        if (ps.success && lateral < reach + 0.5 && b.pos.y < 2.8) {
          if (ps.catch && b.speed < 26 && lateral < 1.4) this.gkCatch(gk); else this.parry(gk);
          return;
        }
      }
    }
    // logo após um chute/passe a bola ganha alguns centímetros antes de poder ser dominada
    if (this.time - b.lastKickTime < 0.16 && b.speed > 4) return;
    // bola solta: quem consegue dominar?
    let best = null, bd = 1e9;
    for (const t of this.teams) for (const p of t.players) {
      if (p.sentOff || p.cooldown > 0) continue;
      if (p.isGK && p.pendingSave && !p.pendingSave.success && !p.pendingSave.done) continue;
      if (p.state === 'fallen' || p.state === 'dive' || p.state === 'slide' || p.state === 'header' || p.state === 'celebrate') continue;
      const dx = b.pos.x - (p.pos.x + p.dirX * 0.25), dz = b.pos.z - (p.pos.z + p.dirZ * 0.25);
      const d = Math.hypot(dx, dz);
      const inBox = this.inOwnBox(p, b.pos.x, b.pos.z);
      const intended = this.passTarget && this.passTarget.to === p;
      let reach;
      if (p.isGK && inBox) reach = b.pos.y < 2.5 ? 1.05 : 0;
      else if (b.pos.y < 0.85) reach = 0.68 + p.a.dri * 0.002 + (intended ? 0.28 : 0);
      else if (b.pos.y < 1.75) reach = intended ? 0.7 : 0.45;
      else reach = 0;
      if (d < reach && d < bd) { bd = d; best = p; }
    }
    if (!best) return;
    const p = best;
    const rel = Math.hypot(b.vel.x - p.vel.x, b.vel.y, b.vel.z - p.vel.z);
    if (p.isGK && this.inOwnBox(p, b.pos.x, b.pos.z) && !this.isBackPass(p)) {
      // goleiro agarra (ou espalma se a bola vem muito forte)
      const hard = rel > 22 + p.a.gk * 0.08 && Math.random() < 0.55;
      if (hard) { this.parry(p); return; }
      this.gkCatch(p);
      return;
    }
    const limit = 14 + p.a.dri * 0.1 + (p.isGK ? 4 : 0) + (this.passTarget && this.passTarget.to === p ? 9 : 0);
    if (rel > limit && Math.random() < 0.6) {
      // domínio ruim: a bola espirra
      const k = 0.3;
      b.vel.set(b.vel.x * k + rand(-2, 2), Math.abs(b.vel.y) * 0.3 + 0.5, b.vel.z * k + rand(-2, 2));
      b.lastTouch = p;
      b.trajDirty = true;
      p.cooldown = 0.35;
      this.onTouch(p, false);
      return;
    }
    this.giveBall(p);
  }

  giveBall(p) {
    const b = this.ball;
    b.owner = p;
    b.holder = null;
    b.pos.y = BALL_R;
    b.lastTouch = p;
    b.trajDirty = true;
    p.holdT = 0;
    p.decideT = 0.05 + Math.random() * 0.15;
    this.onTouch(p, true);
  }

  onTouch(p, controlled) {
    const team = p.team;
    // impedimento: o primeiro a tocar estava em posição irregular no passe?
    if (this.offsideSet && this.offsideTeam === team && this.offsideSet.has(p) && this.offsideEnabled) {
      this.offsideSet = null;
      this.callOffside(p);
      return;
    }
    this.offsideSet = null;
    // passe completo?
    const pt = this.passTarget;
    if (pt) {
      if (pt.from.team === team && pt.from !== p) {
        pt.from.stats.passesOk++;
        team.stats.passesOk++;
        this.lastAssist = { from: pt.from, to: p, time: this.time };
      } else if (pt.from.team !== team) {
        this.emit('interception', { player: p });
      }
      this.passTarget = null;
    }
    if (this.lastTouchTeam !== team) this.lastAssist = null;
    this.lastTouchTeam = team;
    p.stats.touches++;
    if (controlled && team.human && this.cfg.autoSwitch !== false) this.setControlled(team, p);
    this.emit('touch', { player: p, team: team.idx });
  }

  contestOwner(dt) {
    const b = this.ball, o = b.owner;
    if (o.state === 'fallen') { this.looseBall(o, 2); return; }
    // roubadas passivas quando o defensor encosta na bola
    for (const d of this.opponents(o.team).players) {
      if (d.sentOff || d.busy || d.cooldown > 0) continue;
      const dist = Math.hypot(b.pos.x - d.pos.x, b.pos.z - d.pos.z);
      if (dist > 0.75) continue;
      let p = 0.9 + (d.a.def - o.a.dri) * 0.025 + (d.team.ai.tackleBonus || 0) * 4;
      if (o.skillT > 0) p *= 0.25;
      if (d.controlled) p *= 0.6;
      if (Math.random() < clamp(p, 0.15, 2.5) * dt) {
        this.looseBall(o, 3, d);
        d.cooldown = 0;
        this.emit('steal', { player: d });
        return;
      }
    }
  }

  looseBall(from, speed = 3, toward = null) {
    const b = this.ball;
    b.owner = null;
    let ang = rand(0, Math.PI * 2);
    if (toward) ang = Math.atan2(toward.pos.z - b.pos.z, toward.pos.x - b.pos.x) + rand(-0.6, 0.6);
    b.vel.set(Math.cos(ang) * speed, 0.4, Math.sin(ang) * speed);
    b.trajDirty = true;
    if (from) from.cooldown = 0.5;
  }

  inOwnBox(p, x, z) {
    const dir = p.team.dir;
    return dir * x < -PITCH.HL + PITCH.BOX_D && dir * x > -PITCH.HL - 1 && Math.abs(z) < PITCH.BOX_HW;
  }

  isBackPass(gk) {
    const lt = this.ball.lastTouch;
    return lt && lt.team === gk.team && lt !== gk && this.passTarget == null && this.lastKickKind === 'pass' && this.time - this.ball.lastKickTime < 3;
  }

  gkCatch(gk) {
    const b = this.ball;
    const wasShot = this.lastKickKind === 'shot' && b.lastTouch && b.lastTouch.team !== gk.team;
    b.holder = gk;
    b.owner = null;
    b.vel.set(0, 0, 0);
    b.lastTouch = gk;
    gk.holdT = 0;
    gk.avatar && gk.avatar.play('gk_catch', { dur: 0.6 });
    if (!gk.busy) gk.setState('catch', 0.5);
    if (wasShot) this.registerSave(gk, true);
    this.offsideSet = null;
    this.passTarget = null;
    this.lastTouchTeam = gk.team;
    this.lastKickKind = 'catch';
    if (gk.team.human) this.setControlled(gk.team, gk);
    this.emit('gkCatch', { player: gk });
  }

  parry(gk) {
    const b = this.ball;
    const dir = gk.team.dir;
    const sp = clamp(b.speed * rand(0.25, 0.45), 5, 14);
    const side = Math.sign(b.pos.z - gk.pos.z) || (Math.random() < 0.5 ? 1 : -1);
    // às vezes espalma para fora (escanteio), às vezes de volta para a área
    const behind = Math.random() < 0.38;
    const ang = behind ? Math.atan2(side * rand(0.8, 1.6), -dir * rand(0.4, 1)) : Math.atan2(side * rand(0.7, 1.4), dir * rand(0.3, 1));
    b.vel.set(Math.cos(ang) * sp, rand(2, 6), Math.sin(ang) * sp);
    b.lastTouch = gk;
    b.curl = 0;
    b.trajDirty = true;
    gk.cooldown = 0.6;
    if (this.lastKickKind === 'shot') this.registerSave(gk, false);
    this.lastKickKind = 'parry';
    this.emit('parry', { player: gk });
  }

  registerSave(gk, caught) {
    gk.stats.saves++;
    gk.team.stats.saves++;
    const shooter = this.lastShooter;
    if (shooter && shooter.team !== gk.team) { shooter.stats.onTarget++; shooter.team.stats.onTarget++; }
    this.lastShooter = null;
    this.emit('save', { player: gk, caught });
  }

  onSkill(p) { this.emit('skill', { player: p }); }

  // ------------------------------------------------------------ chutes/passes
  registerPassIntent(from, to, kind) {
    this.pendingPass = { from, to, kind };
  }

  onKick(p, kind, v) {
    const team = p.team;
    this.lastKickKind = kind;
    this.lastTouchTeam = team;
    this.ball.lastTouch = p;
    this.emit('kick', { player: p, kind, power: v?.power ?? 0.5 });
    if (kind === 'shot') {
      team.stats.shots++;
      this.lastShooter = p;
      this.passTarget = null;
      this.computeOffside(team);
      this.emit('shot', { player: p });
      if (this.state === 'shootout') this.shootoutKicked = true;
    } else if (kind === 'pass' || kind === 'through' || kind === 'lob' || kind === 'cross') {
      team.stats.passes++;
      p.stats.passes++;
      const pp = this.pendingPass && this.pendingPass.from === p ? this.pendingPass : null;
      this.passTarget = { from: p, to: pp?.to || null, kind, time: this.time };
      this.computeOffside(team);
      if (pp?.to && team.human && this.cfg.autoSwitch !== false && !this.pro) this.setControlled(team, pp.to);
      if (this.pro && pp?.to === this.pro) this.emit('passToPro', {});
    } else {
      this.passTarget = null;
      this.computeOffside(team);
    }
    this.pendingPass = null;
    if (this.state !== 'play' && this.state !== 'shootout') this.setState('play');
  }

  computeOffside(team) {
    if (!this.offsideEnabled) { this.offsideSet = null; return; }
    if (this.restart && (this.restart.type === 'throwin' || this.restart.type === 'corner' || this.restart.type === 'goalkick') && this.state !== 'play') {
      this.offsideSet = null; return;
    }
    const dir = team.dir;
    const opp = this.opponents(team).players.filter((p) => !p.sentOff).map((p) => p.pos.x * dir).sort((a, b) => b - a);
    const second = opp[1] ?? 0;
    const ballX = this.ball.pos.x * dir;
    const set = new Set();
    for (const p of team.players) {
      if (p.sentOff || p === this.ball.lastTouch) continue;
      const x = p.pos.x * dir;
      if (x > 0 && x > ballX + 0.2 && x > second + 0.2) set.add(p);
    }
    this.offsideSet = set.size ? set : null;
    this.offsideTeam = team;
  }

  // ------------------------------------------------------------ desarmes
  resolveTackle(t, sliding) {
    const b = this.ball;
    const fx = t.pos.x + t.dirX * (sliding ? 0.9 : 0.75), fz = t.pos.z + t.dirZ * (sliding ? 0.9 : 0.75);
    const dBall = Math.hypot(b.pos.x - fx, b.pos.z - fz);
    const carrier = b.owner && b.owner.team !== t.team ? b.owner : null;
    if (t.tackleDone) {
      if (t.state !== 'slide') t.tackleDone = false;
      return;
    }
    // contato com o adversário antes da bola?
    const victim = carrier || this.nearestOpponent(t, 1.1);
    const dVictim = victim ? Math.hypot(victim.pos.x - fx, victim.pos.z - fz) : 99;
    if (dBall < (sliding ? 0.9 : 1.15) && b.pos.y < 0.8 && !b.holder) {
      let p = sliding ? 0.85 : 0.6;
      if (carrier) {
        p += (t.a.def - carrier.a.dri) * 0.008 + (t.team.ai.tackleBonus || 0);
        if (carrier.skillT > 0) p -= 0.35;
        // de frente é mais fácil
        const facing = Math.cos(carrier.ang - Math.atan2(t.pos.z - carrier.pos.z, t.pos.x - carrier.pos.x));
        p += facing * 0.12;
      }
      if (Math.random() < clamp(p, 0.08, 0.95)) {
        t.tackleDone = true;
        b.owner = null;
        const ang = t.ang + rand(-0.4, 0.4);
        const sp = sliding ? rand(5, 9) : rand(2, 4.5);
        b.vel.set(Math.cos(ang) * sp, sliding ? 0.6 : 0.2, Math.sin(ang) * sp);
        b.lastTouch = t;
        b.trajDirty = true;
        if (carrier) carrier.cooldown = 0.6;
        this.lastTouchTeam = t.team;
        this.offsideSet = null;
        this.passTarget = null;
        this.emit('tackleWon', { player: t, sliding });
        if (!sliding && Math.random() < 0.55 + t.a.def * 0.003) { t.cooldown = 0; }
        return;
      }
    }
    if (victim && dVictim < (sliding ? 0.95 : 0.85)) {
      t.tackleDone = true;
      const fromBehind = Math.cos(victim.ang - Math.atan2(t.pos.z - victim.pos.z, t.pos.x - victim.pos.x)) < -0.3;
      const pFoul = sliding ? (fromBehind ? 0.85 : 0.55) : (fromBehind ? 0.5 : 0.22);
      if (Math.random() < pFoul) this.foul(t, victim, sliding, fromBehind);
    }
  }

  resolveSmother(gk, attacker) {
    const b = this.ball;
    if (b.owner !== attacker) return;
    const p = 0.45 + (gk.a.gk - attacker.a.dri) * 0.01 + (gk.team.ai.gkBonus || 0);
    if (Math.random() < p) {
      b.owner = null;
      if (this.inOwnBox(gk, b.pos.x, b.pos.z) && Math.random() < 0.6) { this.gkCatch(gk); return; }
      const ang = rand(0, Math.PI * 2);
      b.vel.set(Math.cos(ang) * 6, 1, Math.sin(ang) * 6);
      b.lastTouch = gk; b.trajDirty = true;
      attacker.cooldown = 0.6;
      this.emit('save', { player: gk, caught: false });
    } else if (Math.random() < 0.18) this.foul(gk, attacker, true, false);
  }

  nearestOpponent(p, maxD) {
    let best = null, bd = maxD;
    for (const o of this.opponents(p.team).players) {
      if (o.sentOff) continue;
      const d = Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }

  foul(offender, victim, sliding, fromBehind) {
    if (this.state !== 'play') return;
    offender.stats.fouls++;
    offender.team.stats.fouls++;
    victim.avatar && victim.avatar.play('fall', { dur: 2.2 });
    victim.setState('fallen', 2.0);
    victim.vel.multiplyScalar(0.4);
    if (this.ball.owner === victim) this.looseBall(null, 1.5);
    // cartões
    const lastMan = this.isLastMan(offender, victim);
    let card = null;
    if (lastMan && sliding && Math.random() < 0.35) card = 'red';
    else if ((sliding && fromBehind && Math.random() < 0.5) || (sliding && Math.random() < 0.1) || (fromBehind && Math.random() < 0.08)) card = 'yellow';
    if (card === 'yellow') {
      offender.yellow++;
      offender.team.stats.yellow++;
      if (offender.yellow >= 2) card = 'red2';
    }
    if (card) {
      this.cards.push({ player: offender.data.id, team: offender.team.idx, type: card, minute: this.minute });
      this.emit('card', { player: offender, card });
      if (card !== 'yellow') {
        offender.team.stats.red++;
        offender.sentOff = true;
        this.sendOff(offender);
      }
    }
    const fx = victim.pos.x, fz = victim.pos.z;
    const attackTeam = victim.team;
    const pen = this.inOwnBox(offender, fx, fz) && offender.team !== attackTeam;
    this.stoppages++;
    this.emit('foul', { offender, victim, penalty: pen });
    this.stopPlay(pen ? { type: 'penalty', team: attackTeam } : { type: 'freekick', team: attackTeam, x: fx, z: fz });
  }

  isLastMan(offender, victim) {
    const dir = victim.team.dir;
    const vx = victim.pos.x * dir;
    if (vx < 15) return false;
    const between = offender.team.players.filter((p) => !p.sentOff && !p.isGK && p !== offender && p.pos.x * dir > vx);
    return between.length === 0;
  }

  sendOff(p) {
    if (this.ball.owner === p || this.ball.holder === p) this.looseBall(null, 1);
    if (p.team.controlled === p) p.team.controlled = null;
    if (p.avatar) p.avatar.root.visible = false;
    p.pos.set(0, 0, -PITCH.HW - 6);
    if (p.isGK) {
      // um jogador de linha vai para o gol
      const sub = p.team.players.filter((q) => !q.sentOff && !q.isGK).sort((a, b) => a.slot.x - b.slot.x)[0];
      if (sub) { sub.isGK = true; sub.role = 'GK'; sub.slot = { pos: 'GK', x: 0.02, z: 0 }; p.team.gk = sub; }
    }
  }

  callOffside(p) {
    const team = this.opponents(p.team);
    p.team.stats.offsides++;
    this.stoppages++;
    this.emit('offside', { player: p });
    this.stopPlay({ type: 'freekick', team, x: p.pos.x, z: p.pos.z, indirect: true });
  }

  // ------------------------------------------------------------ saída de bola
  onBallEvent(e) {
    if (e.type === 'goalline' && this.state === 'play') this.goal(e.side);
    else if (e.type === 'goalline' && this.state === 'shootout') this.goal(e.side);
    else if (e.type === 'post') this.emit('post', { strength: e.strength, bar: e.bar });
    else if (e.type === 'net') this.emit('net', { strength: e.strength });
    else if (e.type === 'bounce' && e.strength > 2) this.emit('bounce', { strength: e.strength });
  }

  checkOut() {
    const b = this.ball;
    if (b.inGoal) return;
    const p = b.pos;
    if (Math.abs(p.z) > PITCH.HW + BALL_R) {
      const lt = b.lastTouch;
      const team = lt ? this.opponents(lt.team) : this.teams[0];
      this.stopPlay({ type: 'throwin', team, x: clamp(p.x, -PITCH.HL + 1, PITCH.HL - 1), z: Math.sign(p.z) * PITCH.HW });
      return;
    }
    if (Math.abs(p.x) > PITCH.HL + BALL_R) {
      const side = Math.sign(p.x);
      const defending = this.teams.find((t) => t.dir === -side);
      const attacking = this.opponents(defending);
      const lt = b.lastTouch;
      if (lt && lt.team === defending) {
        this.stopPlay({ type: 'corner', team: attacking, x: side * PITCH.HL, z: Math.sign(p.z || 1) * PITCH.HW });
      } else {
        if (this.lastKickKind === 'shot') this.emit('miss', { player: this.lastShooter });
        this.stopPlay({ type: 'goalkick', team: defending, x: side * (PITCH.HL - PITCH.SIX_D), z: Math.sign(p.z || 1) * 4.5 });
      }
    }
  }

  stopPlay(restart) {
    if (this.state !== 'play') return;
    this.restart = restart;
    this.restartTeam = restart.team;
    this.offsideSet = null;
    this.passTarget = null;
    this.setState('dead');
    this.deadWait = restart.type === 'penalty' ? 1.8 : restart.type === 'throwin' ? 0.9 : 1.3;
    this.emit('whistle', { kind: restart.type === 'freekick' || restart.type === 'penalty' ? 'foul' : 'out' });
    this.emit('restart', { restart });
  }

  // ------------------------------------------------------------ gols
  goal(side) {
    const scoring = this.teams.find((t) => t.dir === side);
    const conceding = this.opponents(scoring);
    if (this.state === 'shootout') {
      this.shootout.result = 'goal';
      this.emit('goal', { team: scoring.idx, scorer: this.shootout.kicker, shootout: true });
      this.ball.netHit = false;
      return;
    }
    scoring.score++;
    let scorer = this.ball.lastTouch;
    const own = scorer && scorer.team !== scoring;
    if (scorer && !own) {
      scorer.stats.goals++;
      if (this.lastShooter === scorer) { scorer.stats.onTarget++; scoring.stats.onTarget++; }
    }
    let assist = null;
    if (!own && this.lastAssist && this.lastAssist.to === scorer && this.time - this.lastAssist.time < 14) {
      assist = this.lastAssist.from;
      assist.stats.assists++;
    }
    this.goalsLog.push({ team: scoring.idx, scorer: scorer?.data.id, scorerName: scorer?.name, assist: assist?.data.id, minute: Math.min(this.minute + 1, this.half === 1 ? 45 + this.added[0] : 90 + this.added[1]), own });
    this.lastConceded = conceding.idx;
    this.lastShooter = null;
    this.stoppages++;
    this.setState('goal');
    this.ball.owner = null;
    this.emit('goal', { team: scoring.idx, scorer, assist, own });
    // comemoração
    if (scorer && !own) {
      scorer.setState('celebrate', 5);
      scorer.avatar && scorer.avatar.play(Math.random() < 0.5 ? 'celebrate' : 'celebrate2', { loop: true, fade: 0.2 });
      const vx = -scorer.team.dir * 3;
      scorer.vel.set(vx, 0, -Math.sign(scorer.pos.z || 1) * 2);
      this.celebrator = scorer;
    } else this.celebrator = null;
    this.ball.netHit = false;
  }

  // ------------------------------------------------------------ bolas paradas
  setupRestart() {
    const r = this.restart;
    const b = this.ball;
    b.inGoal = 0;
    b.netHit = false;
    b.owner = null;
    b.holder = null;
    b.vel.set(0, 0, 0);
    b.curl = 0;
    const team = r.team;
    const dir = team.dir;
    let taker = null;
    if (r.type === 'throwin') {
      taker = this.closestTo(team, r.x, r.z);
      b.pos.set(r.x, BALL_R, r.z);
      taker.pos.set(r.x, 0, r.z + Math.sign(r.z) * 0.4);
      taker.ang = Math.atan2(-Math.sign(r.z), 0);
      b.holder = taker;
    } else if (r.type === 'corner') {
      team.stats.corners++;
      const zs = Math.sign(r.z);
      b.pos.set(r.x - Math.sign(r.x) * 0.6, BALL_R, r.z - zs * 0.6);
      const cands = team.players.filter((p) => !p.sentOff && !p.isGK && POS_GROUP[p.role] !== 'DEF');
      taker = cands.sort((a, b) => b.a.pas - a.a.pas)[0] || this.closestTo(team, r.x, r.z);
      taker.pos.set(b.pos.x + Math.sign(r.x) * 1.2, 0, b.pos.z + zs * 1.0);
      taker.ang = Math.atan2(-b.pos.z, -Math.sign(r.x) * 6);
      this.teleportCorner(team, r);
    } else if (r.type === 'goalkick') {
      taker = team.gk;
      b.pos.set(r.x, BALL_R, r.z);
      taker.pos.set(r.x - dir * 1.5, 0, r.z);
      taker.ang = dir > 0 ? 0 : Math.PI;
      this.pushOutOfBox(this.opponents(team), team);
    } else if (r.type === 'freekick') {
      b.pos.set(clamp(r.x, -PITCH.HL + 0.5, PITCH.HL - 0.5), BALL_R, clamp(r.z, -PITCH.HW + 0.5, PITCH.HW - 0.5));
      const cands = team.players.filter((p) => !p.sentOff && !p.isGK);
      const dGoal = Math.hypot(dir * PITCH.HL - b.pos.x, b.pos.z);
      taker = dGoal < 32 ? cands.sort((a, b) => (b.a.sho + b.a.pas) - (a.a.sho + a.a.pas))[0] : this.closestTo(team, b.pos.x, b.pos.z);
      const gx = dir * PITCH.HL;
      const ang = Math.atan2(-b.pos.z, gx - b.pos.x);
      taker.pos.set(b.pos.x - Math.cos(ang) * 1.6, 0, b.pos.z - Math.sin(ang) * 1.6);
      taker.ang = ang;
      r.direct = !r.indirect && dGoal < 32;
      this.placeWall(team, r);
    } else if (r.type === 'penalty') {
      const sx = dir * (PITCH.HL - PITCH.PEN_SPOT);
      b.pos.set(sx, BALL_R, 0);
      const cands = team.players.filter((p) => !p.sentOff && !p.isGK);
      taker = cands.sort((a, b) => b.a.sho - a.a.sho)[0];
      taker.pos.set(sx - dir * 1.8, 0, 0.6);
      taker.ang = dir > 0 ? 0 : Math.PI;
      this.teleportPenalty(team);
    }
    r.taker = taker;
    taker.vel.set(0, 0, 0);
    taker.setIntent(0, 0, 0);
    taker.state = 'free';
    for (const t of this.teams) for (const p of t.players) { if (p.state === 'fallen') { p.state = 'free'; p.avatar?.stopOneShot(); } }
    if (team.human) this.setControlled(team, taker);
    const other = this.opponents(team);
    if (other.human && r.type !== 'penalty') this.setControlled(other, this.closestTo(other, b.pos.x, b.pos.z));
    if (other.human && r.type === 'penalty') this.setControlled(other, other.gk);
    this.setState('setpiece');
    this.emit('setpiece', { restart: r });
  }

  teleportCorner(team, r) {
    const dir = team.dir;
    const gx = dir * PITCH.HL;
    const spots = [[4, 2.5], [6, -2], [11, 0], [8, 5], [13, -5], [17, 0]];
    const atk = team.players.filter((p) => !p.sentOff && !p.isGK && p !== r.taker).sort((a, b) => (b.a.phy + b.a.sho) - (a.a.phy + a.a.sho));
    atk.slice(0, 5).forEach((p, i) => { const s = spots[i]; p.pos.set(gx - dir * s[0], 0, s[1] * Math.sign(r.z) * -1 + rand(-0.5, 0.5)); });
    const def = this.opponents(team).players.filter((p) => !p.sentOff && !p.isGK);
    def.slice(0, 7).forEach((p, i) => {
      const a = atk[i];
      if (a) p.pos.set(a.pos.x + dir * 0.9, 0, a.pos.z + 0.4);
      else p.pos.set(gx - dir * rand(5, 14), 0, rand(-8, 8));
    });
    this.opponents(team).gk.pos.set(gx - dir * 0.6, 0, 0.5 * Math.sign(r.z));
  }

  placeWall(team, r) {
    if (!r.direct) return;
    const b = this.ball;
    const dir = team.dir;
    const gx = dir * PITCH.HL;
    const ang = Math.atan2(-b.pos.z, gx - b.pos.x);
    const wx = b.pos.x + Math.cos(ang) * 9.15, wz = b.pos.z + Math.sin(ang) * 9.15;
    const def = this.opponents(team).players.filter((p) => !p.sentOff && !p.isGK).sort((a, b) => Math.hypot(a.pos.x - wx, a.pos.z - wz) - Math.hypot(b.pos.x - wx, b.pos.z - wz));
    const n = Math.hypot(gx - b.pos.x, b.pos.z) < 22 ? 4 : 3;
    r.wall = def.slice(0, n);
    r.wall.forEach((p, i) => {
      const off = (i - (n - 1) / 2) * 0.62 + 0.4;
      p.pos.set(wx - Math.sin(ang) * off, 0, wz + Math.cos(ang) * off);
      p.ang = ang + Math.PI;
      p.vel.set(0, 0, 0);
    });
  }

  teleportPenalty(team) {
    const dir = team.dir;
    for (const t of this.teams) for (const p of t.players) {
      if (p.sentOff || p === this.restart?.taker) continue;
      if (p === this.opponents(team).gk) { p.pos.set(dir * (PITCH.HL - 0.3), 0, 0); p.ang = dir > 0 ? Math.PI : 0; continue; }
      if (p === team.gk) continue;
      const x = dir * (PITCH.HL - PITCH.BOX_D - rand(2, 6));
      p.pos.set(x, 0, rand(-14, 14));
    }
  }

  pushOutOfBox(team, kicking) {
    for (const p of team.players) {
      if (p.sentOff) continue;
      const dir = kicking.dir;
      if (dir * p.pos.x < -PITCH.HL + PITCH.BOX_D + 1 && Math.abs(p.pos.z) < PITCH.BOX_HW + 1) {
        p.pos.x = -dir * (PITCH.HL - PITCH.BOX_D - rand(2, 5));
      }
    }
  }

  /** Posição alvo de cada jogador durante a bola parada (ou null = forma normal). */
  setPieceTarget(p) {
    const r = this.restart;
    if (!r) return null;
    if (p === r.taker) return { x: p.pos.x, z: p.pos.z, d: 0 };
    if (r.wall && r.wall.includes(p)) return { x: p.pos.x, z: p.pos.z, d: 0 };
    if (r.type === 'kickoff') {
      const fp = this.formationPos(p, true);
      if (p === r.receiver) return { x: p.pos.x, z: p.pos.z, d: 0 };
      return { x: fp.x, z: fp.z, d: Math.hypot(fp.x - p.pos.x, fp.z - p.pos.z) };
    }
    if (r.type === 'penalty' || r.type === 'corner') return { x: p.pos.x, z: p.pos.z, d: 0 };
    return null;
  }

  updateSetPiece(dt) {
    const r = this.restart;
    const taker = r.taker;
    if (!taker || taker.sentOff) { this.setState('play'); return; }
    taker.setIntent(0, 0, 0);
    const b = this.ball;
    if (r.type === 'throwin') b.holder = taker;
    else {
      // garante a bola parada no lugar
      if (!b.owner) { b.vel.set(0, 0, 0); }
    }
    if (r.type === 'penalty') {
      const gk = this.opponents(r.team).gk;
      gk.setIntent(0, 0, 0);
      gk.pos.x = r.team.dir * (PITCH.HL - 0.3);
    }
    // humano decide (control.js); se ficar inativo, a cobrança sai automaticamente
    if (r.team.human && !this.autoTake && this.stateT < (r.type === 'penalty' ? 20 : 12)) return;
    const wait = r.type === 'penalty' ? 2.2 : r.type === 'corner' ? 2.0 : r.type === 'freekick' ? 1.8 : 1.2;
    if (this.stateT > wait) this.aiTakeSetPiece(r);
  }

  aiTakeSetPiece(r) {
    const taker = r.taker, team = r.team, ai = team.ai;
    const b = this.ball;
    if (taker.busy) return;
    const dir = team.dir;
    const gx = dir * PITCH.HL;
    if (r.type === 'throwin') {
      const mates = team.players.filter((p) => p !== taker && !p.sentOff && !p.isGK)
        .map((p) => ({ p, d: Math.hypot(p.pos.x - taker.pos.x, p.pos.z - taker.pos.z) })).filter((x) => x.d < 22)
        .sort((a, c) => a.d - c.d);
      const tgt = mates[Math.floor(Math.random() * Math.min(3, mates.length))]?.p || this.closestTo(team, taker.pos.x, taker.pos.z, taker);
      this.throwIn(taker, tgt);
    } else if (r.type === 'corner') {
      if (Math.random() < 0.85) {
        const tx = gx - dir * rand(4, 11), tz = rand(-5, 5);
        A.pass(this, taker, null, 'cross', { target: { x: tx, z: tz } });
      } else A.pass(this, taker, this.closestTo(team, b.pos.x, b.pos.z, taker), 'ground');
    } else if (r.type === 'goalkick') {
      const opt = ai.bestPassTarget(taker);
      if (opt && opt.v > 0.2 && Math.random() < 0.5) A.pass(this, taker, opt.p, 'ground');
      else {
        const fw = team.players.filter((p) => !p.sentOff && POS_GROUP[p.role] !== 'DEF' && !p.isGK);
        const t = fw[Math.floor(Math.random() * fw.length)];
        A.pass(this, taker, t, 'lob');
      }
    } else if (r.type === 'freekick') {
      if (r.direct && Math.random() < 0.75) A.shoot(this, taker, { power: rand(0.62, 0.8), finesse: true, aimY: rand(0.45, 0.75) });
      else {
        const opt = ai.bestPassTarget(taker);
        if (opt) A.pass(this, taker, opt.p, 'ground');
        else A.clearance(this, taker);
      }
    } else if (r.type === 'penalty') {
      this.takePenalty(taker, { aimZ: pick([-0.85, -0.6, 0, 0.6, 0.85]) * (Math.random() < 0.5 ? 1 : -1), aimY: rand(0.05, 0.55), power: rand(0.6, 0.85) });
    } else if (r.type === 'kickoff') {
      A.pass(this, taker, r.receiver || this.closestTo(team, 0, 0, taker), 'ground');
    }
  }

  updateKickoff(dt) {
    const r = this.restart;
    for (const t of this.teams) for (const p of t.players) { if (p !== r.taker && p !== r.receiver && !p.controlled) { /* IA cuida */ } }
    this.ball.pos.set(0, BALL_R, 0);
    this.ball.vel.set(0, 0, 0);
    if (r.team.human && !this.autoTake) {
      if (this.stateT > 12) this.aiTakeSetPiece(r);
      return;
    }
    if (this.stateT > 1.5 && !r.taker.busy) this.aiTakeSetPiece(r);
  }

  throwIn(taker, target, long = false) {
    if (taker.busy) return;
    const b = this.ball;
    taker.avatar && taker.avatar.play('throw', { dur: 0.9 });
    taker.setState('throw', 0.9, {
      contact: 0.5,
      fn: () => {
        const tx = target ? target.pos.x + target.vel.x * 0.6 : taker.pos.x + taker.dirX * 15;
        const tz = target ? target.pos.z + target.vel.z * 0.6 : taker.pos.z + taker.dirZ * 15;
        const d = Math.hypot(tx - b.pos.x, tz - b.pos.z);
        const T = clamp(0.5 + d * 0.04, 0.6, long ? 1.6 : 1.2);
        b.holder = null;
        const sol = solveLob(Math.max(2, d), 0.6, T, b.pos.y);
        const ang = Math.atan2(tz - b.pos.z, tx - b.pos.x) + gauss() * 0.04;
        b.kick(Math.cos(ang) * sol.vh, sol.vy, Math.sin(ang) * sol.vh, 0, taker);
        b.lastKickTime = this.time;
        taker.cooldown = 0.6;
        this.registerPassIntent(taker, target, 'pass');
        this.onKick(taker, 'pass', {});
      },
    });
  }

  takePenalty(taker, { aimZ, aimY, power }) {
    taker.ang = taker.team.dir > 0 ? 0 : Math.PI;
    // corrida até a bola e chute
    const b = this.ball;
    taker.pos.set(b.pos.x - taker.team.dir * 0.7, 0, b.pos.z + 0.2);
    A.shoot(this, taker, { aimZ, aimY, power: clamp(power, 0.3, 1), finesse: false });
    // goleiro adversário escolhe um lado
    const gk = this.opponents(taker.team).gk;
    if (!this.opponents(taker.team).human || this.state === 'shootout' && !this.humanGKDecision) {
      if (!this.opponents(taker.team).human) this.gkGuessPenalty(gk, aimZ, aimY);
    }
  }

  gkGuessPenalty(gk, aimZ, aimY, forcedSide = null) {
    const dir = gk.team.dir;
    const rating = gk.a.gk / 100 + (gk.team.ai.gkBonus || 0);
    let side;
    if (forcedSide != null) side = forcedSide;
    else {
      const read = Math.random() < 0.28 + rating * 0.2;
      side = read ? Math.sign(aimZ) : pick([-1, 0, 1]);
    }
    setTimeout(() => {}, 0);
    gk.penaltyDive = { side, at: this.time + 0.22 };
    gk.pendingSave = null;
  }

  updatePenaltyGK(gk) {
    if (!gk.penaltyDive || this.time < gk.penaltyDive.at) return false;
    const pd = gk.penaltyDive;
    gk.penaltyDive = null;
    if (pd.side === 0) return true;
    const dir = gk.team.dir;
    const leftOfGK = pd.side * -dir > 0;
    gk.avatar && gk.avatar.play((Math.random() < 0.5 ? 'gk_dive_' : 'gk_dive_high_') + (leftOfGK ? 'L' : 'R'), { dur: 1.25 });
    gk.vel.set(0, 0, pd.side * 6.5);
    gk.setState('dive', 1.3, { contact: 99, tick: (pl, dt) => { if (pl.stateT > 0.55) pl.vel.multiplyScalar(Math.exp(-8 * dt)); }, end: (pl) => { pl.y = 0; } });
    gk.penaltySide = pd.side;
    return true;
  }

  gkThrow(gk, target) {
    const b = this.ball;
    gk.avatar && gk.avatar.play('throw', { dur: 0.8 });
    gk.ang = Math.atan2(target.pos.z - gk.pos.z, target.pos.x - gk.pos.x);
    gk.setState('throw', 0.8, {
      contact: 0.45,
      fn: () => {
        if (b.holder !== gk) return;
        b.holder = null;
        const d = Math.hypot(target.pos.x - b.pos.x, target.pos.z - b.pos.z);
        const v0 = clamp(groundPassSpeed(d, 5), 8, 20);
        const ang = Math.atan2(target.pos.z - b.pos.z, target.pos.x - b.pos.x);
        b.pos.y = 0.6;
        b.kick(Math.cos(ang) * v0, 1.5, Math.sin(ang) * v0, 0, gk);
        gk.cooldown = 0.8;
        this.registerPassIntent(gk, target, 'pass');
        this.onKick(gk, 'pass', {});
      },
    });
  }

  gkKick(gk, target) {
    const b = this.ball;
    if (b.holder !== gk) return;
    b.holder = null;
    b.owner = gk;
    b.pos.set(gk.pos.x + gk.dirX * 0.5, BALL_R, gk.pos.z + gk.dirZ * 0.5);
    if (target) A.pass(this, gk, target, 'lob');
    else A.clearance(this, gk);
  }

  // ------------------------------------------------------------ relógio
  updateClock(dt) {
    this.clock += dt * this.clockRate;
    const limit = this.half === 1 ? 2700 : 5400;
    if (this.clock >= limit - 1 && !this.addedSet) {
      this.addedSet = true;
      const add = clamp(1 + Math.floor(this.stoppages / 3) + (Math.random() < 0.4 ? 1 : 0), 1, 5);
      this.added[this.half - 1] = add;
      this.stoppages = 0;
      this.emit('addedTime', { minutes: add });
    }
    if (this.addedSet && this.clock >= limit + this.added[this.half - 1] * 60) this.pendingEnd = true;
  }

  checkHalfEnd() {
    // espera a bola sair de zona de perigo (no máximo alguns segundos)
    const b = this.ball;
    const danger = Math.abs(b.pos.x) > PITCH.HL - 22 && this.state === 'play';
    this.endWait = (this.endWait || 0) + FIXED;
    if (danger && this.endWait < 6) return;
    this.pendingEnd = false;
    this.endWait = 0;
    this.addedSet = false;
    this.emit('whistle', { kind: 'end' });
    if (this.half === 1) {
      this.half = 2;
      this.clock = 2700;
      this.setState('halftime');
      this.emit('halftime', {});
    } else {
      this.finish();
    }
  }

  startSecondHalf() {
    for (const t of this.teams) t.dir *= -1;
    this.setKickoff(1 - this.firstKickoff);
    this.setState('kickoff');
  }

  finish() {
    const [h, a] = this.teams;
    if (this.cfg.knockout && h.score === a.score && !this.shootout) {
      this.startShootout();
      return;
    }
    this.setState('fulltime');
    this.emit('fulltime', {});
  }

  // ------------------------------------------------------------ disputa de pênaltis
  startShootout() {
    this.shootout = { round: 0, turn: 0, kicks: [[], []], order: [[], []], kicker: null, result: null };
    for (const t of this.teams) {
      this.shootout.order[t.idx] = t.players.filter((p) => !p.sentOff && !p.isGK).sort((a, b) => b.a.sho - a.a.sho);
      t.dir = t.idx === 0 ? 1 : -1;
    }
    this.emit('shootoutStart', {});
    this.nextShootoutKick(true);
  }

  shootoutWinner() {
    const so = this.shootout;
    const g = [so.kicks[0].filter(Boolean).length, so.kicks[1].filter(Boolean).length];
    const n = [so.kicks[0].length, so.kicks[1].length];
    const rem = [Math.max(0, 5 - n[0]), Math.max(0, 5 - n[1])];
    if (n[0] <= 5 && n[1] <= 5) {
      if (g[0] > g[1] + rem[1]) return 0;
      if (g[1] > g[0] + rem[0]) return 1;
      if (n[0] === 5 && n[1] === 5 && g[0] !== g[1]) return g[0] > g[1] ? 0 : 1;
      return null;
    }
    if (n[0] === n[1] && g[0] !== g[1]) return g[0] > g[1] ? 0 : 1;
    return null;
  }

  nextShootoutKick(first = false) {
    const so = this.shootout;
    if (!first) {
      const w = this.shootoutWinner();
      if (w != null) {
        so.winner = w;
        this.setState('fulltime');
        this.emit('fulltime', { shootout: true });
        return;
      }
    }
    const teamIdx = so.kicks[0].length > so.kicks[1].length ? 1 : 0;
    const team = this.teams[teamIdx];
    const list = so.order[teamIdx];
    const kicker = list[so.kicks[teamIdx].length % list.length];
    so.kicker = kicker;
    so.result = null;
    so.team = team;
    this.shootoutKicked = false;
    // todos no meio-campo, só batedor e goleiro na área (sempre no gol do lado +X)
    const gx = PITCH.HL;
    team.dir = 1;
    this.opponents(team).dir = -1;
    for (const t of this.teams) t.players.forEach((p, i) => {
      if (p.sentOff) return;
      p.state = 'free'; p.action = null; p.vel.set(0, 0, 0); p.y = 0;
      p.setIntent(0, 0, 0);
      p.pos.set(rand(-3, 3), 0, (t.idx ? 4 : -4) + (i % 5) * 0.8);
      p.ang = Math.PI / 2 * (t.idx ? -1 : 1);
      p.avatar && p.avatar.stopOneShot();
    });
    const gk = this.opponents(team).gk;
    gk.pos.set(gx - 0.3, 0, 0);
    gk.ang = Math.PI;
    this.ball.reset(gx - PITCH.PEN_SPOT, 0);
    kicker.pos.set(gx - PITCH.PEN_SPOT - 1.8, 0, 0.6);
    kicker.ang = 0;
    this.restart = { type: 'penalty', team, taker: kicker };
    this.restartTeam = team;
    if (team.human) this.setControlled(team, kicker);
    const other = this.opponents(team);
    if (other.human) this.setControlled(other, gk);
    this.setState('shootout');
    this.emit('setpiece', { restart: this.restart, shootout: true });
  }

  updateShootout(dt) {
    const so = this.shootout;
    const r = this.restart;
    const b = this.ball;
    const gk = this.opponents(r.team).gk;
    if (!this.shootoutKicked) {
      r.taker.setIntent(0, 0, 0);
      gk.setIntent(0, 0, 0);
      gk.pos.x = PITCH.HL - 0.3;
      if (!r.team.human || this.autoTake || this.stateT > 20) {
        if (this.stateT > 2.0 && !r.taker.busy) this.aiTakeSetPiece(r);
      }
      this.shotT = 0;
      return;
    }
    this.updatePenaltyGK(gk);
    this.shotT = (this.shotT || 0) + dt;
    // defesa do goleiro no pênalti
    if (!so.result && !b.owner && !b.holder && b.pos.x > PITCH.HL - 1.2 && b.pos.x < PITCH.HL + 0.3) {
      const reachZ = gk.pos.z;
      const dz = Math.abs(b.pos.z - reachZ);
      if (dz < 1.0 + (gk.state === 'dive' ? 0.9 : 0) && b.pos.y < 2.3 && Math.random() < 0.6 + gk.a.gk * 0.003) {
        this.parry(gk);
        so.result = 'saved';
      }
    }
    const done = so.result || this.shotT > 3.2 || (b.speed < 0.5 && this.shotT > 1.2) || Math.abs(b.pos.z) > PITCH.HW || b.pos.x > PITCH.HL + 2;
    if (done && !so.resolved) {
      so.resolved = true;
      const scored = so.result === 'goal';
      so.kicks[r.team.idx].push(scored);
      if (!scored) this.emit('penaltyMiss', { player: r.taker, saved: so.result === 'saved' });
      this.setState('goal');
      this.stateT = 3.6;
      setTimeout(() => {}, 0);
    }
    if (this.state === 'goal') so.resolved = false;
  }

  // ------------------------------------------------------------ estatísticas
  updatePossession(dt) {
    const o = this.ball.owner || this.ball.holder;
    const t = o ? o.team : this.lastTouchTeam;
    if (t) t.stats.possession += dt;
  }

  possessionPct() {
    const a = this.teams[0].stats.possession, b = this.teams[1].stats.possession;
    const s = a + b || 1;
    return [Math.round(a / s * 100), Math.round(b / s * 100)];
  }

  /** Notas (0-10) dos jogadores ao final. */
  computeRatings() {
    for (const t of this.teams) {
      const conceded = this.opponents(t).score;
      for (const p of t.players) {
        const s = p.stats;
        let r = 6.2 + s.goals * 1.1 + s.assists * 0.7 + s.onTarget * 0.15 + s.passesOk * 0.02 + s.tackles * 0.05 + s.saves * 0.35;
        r -= (s.passes - s.passesOk) * 0.05 + s.fouls * 0.1 + p.yellow * 0.3 + (p.sentOff ? 1.5 : 0);
        if (p.isGK || POS_GROUP[p.role] === 'DEF') r += conceded === 0 ? 0.6 : -conceded * 0.25;
        r += (t.score - conceded) * 0.15 + gauss() * 0.2;
        s.rating = clamp(Math.round(r * 10) / 10, 3, 10);
      }
    }
  }

  result() {
    this.computeRatings();
    const [h, a] = this.teams;
    const players = {};
    for (const t of this.teams) for (const p of t.players) players[p.data.id] = { ...p.stats, team: t.idx, yellow: p.yellow, red: p.sentOff };
    return {
      home: h.club.id, away: a.club.id, hg: h.score, ag: a.score,
      goals: this.goalsLog, cards: this.cards, players,
      stats: [h.stats, a.stats], possession: this.possessionPct(),
      shootout: this.shootout ? { winner: this.shootout.winner, kicks: this.shootout.kicks } : null,
      played: true,
    };
  }

  // ------------------------------------------------------------ visuais por quadro
  syncVisuals(dt) {
    let i = 0;
    const m = new THREE.Matrix4();
    for (const t of this.teams) for (const p of t.players) {
      if (p.sentOff) continue;
      p.syncAvatar(dt);
      if (this.blob) {
        m.makeScale(1, 1, 1).setPosition(p.pos.x, 0.012, p.pos.z);
        this.blob.setMatrixAt(i++, m);
      }
    }
    if (this.blob) {
      this.blob.count = i;
      this.blob.instanceMatrix.needsUpdate = true;
    }
    // indicador
    const human = this.teams.find((t) => t.human);
    const c = human?.controlled;
    if (this.ring) {
      const show = !!c && !c.sentOff && this.state !== 'goal' && this.state !== 'halftime' && this.state !== 'fulltime' && this.state !== 'intro';
      this.ring.visible = this.arrow.visible = this.pointer.visible = show;
      if (show) {
        this.ring.position.set(c.pos.x, 0.03, c.pos.z);
        const h = (c.data.look?.height || 1.8) + 0.45 + c.y;
        this.arrow.position.set(c.pos.x, h + Math.sin(this.time * 5) * 0.06, c.pos.z);
        // seta = direção da mira (analógico); sem analógico, para onde o jogador olha
        const hc = this.humanControl;
        const aimA = hc && hc.aimHeld ? hc.aimAng : c.ang;
        this.pointer.position.set(c.pos.x + Math.cos(aimA) * 1.15, 0.03, c.pos.z + Math.sin(aimA) * 1.15);
        this.pointer.rotation.y = -aimA;
      }
    }
    if (this.targetRing) {
      const tp = this.humanControl && this.humanControl.preview;
      const show = !!tp && this.state === 'play' && !tp.sentOff;
      this.targetRing.visible = show;
      if (show) {
        this.targetRing.position.set(tp.pos.x, 0.035, tp.pos.z);
        this.targetRing.scale.setScalar(1 + Math.sin(this.time * 8) * 0.06);
      }
    }
  }
}

function numberColorFor(kit) {
  const n = parseInt(kit.shirt.slice(1), 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  if (kit.shirt2 && kit.pattern === 0) {
    const m = parseInt(kit.shirt2.slice(1), 16);
    const l2 = (0.299 * ((m >> 16) & 255) + 0.587 * ((m >> 8) & 255) + 0.114 * (m & 255)) / 255;
    if (Math.abs(l2 - lum) > 0.35) return kit.shirt2;
  }
  return lum > 0.6 ? '#111111' : '#ffffff';
}
