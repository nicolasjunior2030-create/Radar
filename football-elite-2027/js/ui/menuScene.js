// Cenário 3D do menu: estádio à noite, jogadores em destaque, torcida,
// fogos, partículas e câmera cinematográfica com várias tomadas.
import * as THREE from 'three';
import { Stadium } from '../render/stadium.js';
import { PlayerAvatar, SKIN_TONES, HAIR_COLORS } from '../render/playerModel.js';
import { BallModel } from '../render/ballModel.js';
import { FloatingParticles, Fireworks } from '../render/effects.js';
import { getSettings } from '../core/settings.js';
import { lerp } from '../core/util.js';
import { autoLineup } from '../data/database.js';

const SHOTS = [
  // posição da câmera, alvo, fov, duração — movimentos suaves entre pontos
  { from: [-7, 1.2, 8], to: [-3.5, 1.5, 6.5], look: [0.5, 1.2, 0], fov: 38, dur: 9 },
  { from: [9, 3.5, 13], to: [4, 2.2, 9], look: [-0.5, 1.1, 0], fov: 34, dur: 8 },
  { from: [0, 0.5, 4.2], to: [0.8, 1.0, 5.2], look: [0, 1.4, 0], fov: 44, dur: 7 },
  { from: [-30, 22, 40], to: [-12, 9, 26], look: [0, 1, 0], fov: 45, dur: 9 },
  { from: [6, 1.6, -7], to: [3, 1.8, -9], look: [-0.5, 1.3, 1], fov: 40, dur: 8 },
];

export class MenuBackground {
  constructor(app) {
    this.app = app;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 1400);
    this.t = 0;
    this.shot = 0;
    this.shotT = 0;
    this.offset = new THREE.Vector3(-1.2, 0, 0);
    this.built = false;
  }

  build(club) {
    if (this.built) this.dispose();
    const s = getSettings();
    const q = s.resolvedQuality;
    const world = this.app.world;
    club = club || world.clubs[s.favoriteTeam] || world.clubs.ASA;
    this.club = club;
    const kit = club.kits.home;
    this.stadium = new Stadium({ style: 'futuristic', time: 'night', quality: q, crowdDensity: Math.min(1, s.crowdDensity), homeColor: kit.shirt, awayColor: club.kits.away.shirt, seat: '#3c2a7a', stand: '#12121c', accent: '#c8ff2e' });
    this.scene.add(this.stadium.group);
    this.stadium.setScreen('FOOTBALL ELITE', '2027');
    this.stadium.setExcitement(0.55);
    // jogadores do clube em destaque
    const lu = autoLineup(world, club);
    const best = lu.starters.map((id) => world.players[id]).filter((p) => p && p.pos !== 'GK').sort((a, b) => b.ovr - a.ovr);
    const gk = lu.starters.map((id) => world.players[id]).find((p) => p && p.pos === 'GK');
    const poses = [
      { p: best[0], x: 0, z: 0, ry: 0.15, anim: 'idle' },
      { p: best[1], x: -1.6, z: -1.3, ry: 0.5, anim: 'celebrate2' },
      { p: best[2], x: 1.7, z: -1.1, ry: -0.35, anim: 'idle' },
      { p: gk, x: 3.2, z: -3.2, ry: -0.6, anim: 'gk_ready', gk: true },
      { p: best[3], x: -3.4, z: -3.0, ry: 0.6, anim: 'celebrate' },
    ];
    this.avatars = [];
    for (const ps of poses) {
      if (!ps.p) continue;
      const k = ps.gk ? club.kits.gk : kit;
      const av = new PlayerAvatar({
        skin: SKIN_TONES[ps.p.look.skin], hair: HAIR_COLORS[ps.p.look.hair], hairStyle: ps.p.look.hairStyle, height: ps.p.look.height, build: ps.p.look.build,
        shirt: k.shirt, shirt2: k.shirt2, pattern: k.pattern, shorts: k.shorts, socks: k.socks, number: ps.p.number,
        numberColor: '#ffffff', boots: '#111111', boots2: '#c8ff2e', gloves: ps.gk ? '#e8ff3a' : null, longSleeve: !!ps.gk,
      }, { quality: q, shadows: q === 'high' });
      av.root.position.set(ps.x + this.offset.x, 0, ps.z);
      av.root.rotation.y = ps.ry;
      if (ps.anim === 'idle' || ps.anim === 'gk_ready') av.setLocomotion({ [ps.anim]: 1 }, 0);
      else av.play(ps.anim, { loop: true, speed: 0.8 });
      av.mixer.update(Math.random() * 2);
      this.scene.add(av.root);
      this.avatars.push(av);
    }
    // bola com o craque
    this.ball = new BallModel(s.ball || 0, q);
    this.scene.add(this.ball.group);
    // luz de recorte para os heróis
    const rim = new THREE.DirectionalLight('#9fd8ff', 1.6);
    rim.position.set(-6, 6, -10);
    const key = new THREE.SpotLight('#ffffff', 60, 30, 0.5, 0.6, 1.2);
    key.position.set(4, 9, 8);
    key.target.position.set(-1, 1, 0);
    this.scene.add(rim, key, key.target);
    this.lights = [rim, key];
    this.particles = new FloatingParticles(this.scene, q === 'low' ? 150 : 420, [40, 14, 30], '#c8ff2e');
    this.particles2 = new FloatingParticles(this.scene, q === 'low' ? 60 : 160, [140, 50, 100], '#2bd9ff');
    this.fireworks = new Fireworks(this.scene, q === 'low' ? 300 : 900);
    this.built = true;
    this.shot = 0; this.shotT = 0;
  }

  setClub(club) { if (club && club !== this.club) this.build(club); }

  /** blur/escurecimento quando um submenu está aberto */
  setDim(on) { this.dim = on; }

  update(dt) {
    if (!this.built) return;
    this.t += dt;
    this.shotT += dt;
    let sh = SHOTS[this.shot];
    if (this.shotT > sh.dur) { this.shot = (this.shot + 1) % SHOTS.length; this.shotT = 0; sh = SHOTS[this.shot]; }
    const k = this.shotT / sh.dur;
    const e = k * k * (3 - 2 * k);
    const o = this.offset;
    this.camera.position.set(lerp(sh.from[0], sh.to[0], e) + o.x, lerp(sh.from[1], sh.to[1], e), lerp(sh.from[2], sh.to[2], e));
    this.camera.lookAt(sh.look[0] + o.x + Math.sin(this.t * 0.3) * 0.2, sh.look[1], sh.look[2]);
    this.camera.fov = sh.fov;
    this.camera.aspect = window.innerWidth / window.innerHeight;
    // tela estreita: afasta a câmera para caber os jogadores
    if (this.camera.aspect < 1.2) this.camera.fov = sh.fov * 1.35;
    this.camera.updateProjectionMatrix();
    for (const av of this.avatars) av.update(dt);
    // embaixadinhas do craque
    const hero = this.avatars[0];
    if (hero) {
      const ph = (this.t * 1.6) % 1;
      const h = 0.11 + Math.sin(ph * Math.PI) * 0.9;
      const p = new THREE.Vector3(hero.root.position.x + 0.32, h, hero.root.position.z + 0.45);
      this.ball.sync(p, new THREE.Vector3(0, 0, 0), dt, 0);
      this.ball.mesh.rotation.x += dt * 6;
    }
    this.stadium.update(dt);
    this.particles.update(dt);
    this.particles2.update(dt);
    this.fireworks.update(dt);
  }

  get view() { return { scene: this.scene, camera: this.camera }; }

  dispose() {
    if (!this.built) return;
    this.stadium.dispose();
    for (const av of this.avatars) { av.root.removeFromParent(); av.dispose(); }
    this.ball.group.removeFromParent(); this.ball.dispose();
    this.particles.dispose(); this.particles2.dispose(); this.fireworks.dispose();
    for (const l of this.lights) l.removeFromParent();
    this.built = false;
  }
}
