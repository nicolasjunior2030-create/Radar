// Tela de partida: monta estádio + partida, liga HUD, áudio, narração,
// controles (teclado/controle/toque), pausa, intervalo e fim de jogo.
import * as THREE from 'three';
import { el, nextFrame, isTouchDevice, clamp } from '../../core/util.js';
import { getSettings, setSetting } from '../../core/settings.js';
import { input } from '../../core/input.js';
import { audio } from '../../core/audio.js';
import { t } from '../../core/i18n.js';
import { Stadium } from '../../render/stadium.js';
import { BallModel } from '../../render/ballModel.js';
import { Match } from '../../game/match.js';
import { HumanControl } from '../../game/control.js';
import { CameraDirector, CAMERA_MODES } from '../../game/camera.js';
import { Hud } from '../../game/hud.js';
import { phrase } from '../../game/commentary.js';
import { PITCH } from '../../game/constants.js';
import { STADIUMS } from '../../data/database.js';
import { ui, button, ICONS, selector, slider } from '../ui.js';
import { crestSVG } from '../crest.js';
import { TouchControls } from '../touch.js';
import { Confetti } from '../../render/effects.js';

const TIPS = [
  'Segure o botão de chute para aumentar a força — cuidado para não isolar a bola!',
  'Use o Chute Colocado (O / RB) para curvar a bola no canto oposto do goleiro.',
  'Segure Marcação (L / X) na defesa para conter o atacante sem dar o bote.',
  'Lançamento (I / Y) coloca a bola no espaço para quem está correndo.',
  'Na lateral do campo, o Passe longo vira cruzamento para a área.',
  'Troque de jogador com Q / LB para chegar antes na bola.',
  'Carrinho por trás quase sempre é falta — e pode render cartão.',
  'Drible (E / R3) dá uma arrancada lateral difícil de desarmar.',
];

export class MatchScreen {
  constructor(app, cfg) {
    this.app = app;
    this.cfg = cfg;
    this.el = el('div', { class: 'screen match-screen' });
    this.gameActive = true;
    this.paused = false;
    this.excite = 0.25;
    this.goalExcite = 0;
  }

  async enter() {
    const cfg = this.cfg;
    const s = getSettings();
    const q = s.resolvedQuality;
    this.app.setView(null);
    this.app.dropMenuBg();
    this.loader = this.buildLoader();
    this.el.appendChild(this.loader);
    await nextFrame();
    this.setProgress(0.1);
    const scene = new THREE.Scene();
    this.scene = scene;
    const st = STADIUMS[cfg.stadium?.style ?? 0] || STADIUMS[0];
    this.stadium = new Stadium({
      style: st.style, time: cfg.time || 'night', quality: q, crowdDensity: s.crowdDensity, shadows: s.shadows, cutNear: true,
      homeColor: cfg.kits.home.shirt, awayColor: cfg.kits.away.shirt, seat: cfg.stadium?.seat || st.seat, stand: st.stand, accent: st.accent,
    });
    scene.add(this.stadium.group);
    scene.fog = null;
    await nextFrame();
    this.setProgress(0.45);
    this.ballModel = new BallModel(s.ball || 0, q);
    scene.add(this.ballModel.group);
    this.camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.5, 1400);
    this.director = new CameraDirector(this.camera);
    const match = new Match({
      world: cfg.world, home: cfg.home, away: cfg.away, kits: cfg.kits, lineups: cfg.lineups,
      difficulty: cfg.difficulty ?? s.difficulty, halfLength: cfg.halfLength ?? s.halfLength, humanTeam: cfg.humanTeam,
      offside: s.offside, autoSwitch: s.autoSwitch, knockout: cfg.knockout, proId: cfg.proId,
    }, scene);
    this.match = match;
    await match.createVisuals(q, q === 'high' && s.shadows);
    this.setProgress(0.8);
    const humanTeam = match.teams.find((tm) => tm.human);
    if (humanTeam) {
      this.control = new HumanControl(match, humanTeam, input, this.director);
      match.humanControl = this.control;
    }
    this.hud = new Hud(this.el, match, this.control);
    this.pauseBtn = button('', () => this.togglePause(true), { cls: 'pause-btn', icon: ICONS.pause });
    this.el.appendChild(this.pauseBtn);
    if (isTouchDevice() && humanTeam) this.touch = new TouchControls(this.el);
    this.confetti = new Confetti(scene, q);
    this.stadium.setScreen(`${cfg.home.short} 0 - 0 ${cfg.away.short}`, cfg.title || 'FOOTBALL ELITE 2027');
    match.start();
    this.setProgress(1);
    // pré-compila shaders para evitar travadas no primeiro quadro
    this.app.renderer.renderer.compile(scene, this.camera);
    await nextFrame();
    this.app.setView({ scene, camera: this.camera });
    input.gameActive = true;
    audio.stopMusic();
    audio.startCrowd();
    audio.setExcitement(0.3);
    this.loader.classList.add('done');
    setTimeout(() => this.loader.remove(), 700);
    this.ready = true;
  }

  buildLoader() {
    const c = this.cfg;
    this.progressEl = el('div', { class: 'ld-fill' });
    return el('div', { class: 'loading-screen' },
      el('div', { class: 'ld-bg' }),
      el('div', { class: 'ld-vs' },
        el('div', { class: 'ld-team' }, el('div', { class: 'ld-crest', html: crestSVG(c.home, 120) }), el('div', { class: 'ld-name' }, c.home.name)),
        el('div', { class: 'ld-x' }, 'VS'),
        el('div', { class: 'ld-team' }, el('div', { class: 'ld-crest', html: crestSVG(c.away, 120) }), el('div', { class: 'ld-name' }, c.away.name))),
      el('div', { class: 'ld-info' }, `${c.title ? c.title + ' · ' : ''}${c.stadiumName || ''}`),
      el('div', { class: 'ld-bar' }, this.progressEl),
      el('div', { class: 'ld-tip' }, el('b', {}, t('Dica') + ': '), t(TIPS[Math.floor(Math.random() * TIPS.length)])));
  }

  setProgress(p) { if (this.progressEl) this.progressEl.style.width = `${Math.round(p * 100)}%`; }

  update(dt) {
    if (!this.ready) return;
    const m = this.match;
    if (input.pressed('pause') && !input.keys.has('Escape') && (!this.overlay || this.paused)) this.togglePause(!this.paused);
    if (input.pressed('camera') && !this.paused) {
      const mode = this.director.cycleMode();
      setSetting('camera', mode);
      this.hud.showBanner(t(CAMERA_MODES.find((c) => c.id === mode).name), t('Câmera'));
    }
    if (m.state === 'intro' && (input.pressed('pass') || input.pressed('shoot')) && m.stateT > 0.6) m.stateT = 99;
    if (!this.paused) {
      m.update(dt);
      this.handleEvents();
      m.syncVisuals(dt);
      this.ballModel.sync(m.ball.pos, m.ball.vel, dt, m.ball.spin);
      // empolgação da torcida
      const bx = Math.abs(m.ball.pos.x);
      const target = clamp(0.2 + (bx - 25) / 40, 0.2, 0.62);
      this.excite += (target - this.excite) * Math.min(1, dt * 0.8);
      this.goalExcite = Math.max(0, this.goalExcite - dt * 0.12);
      const ex = Math.max(this.excite, this.goalExcite);
      this.stadium.setExcitement(ex);
      this.exAudioT = (this.exAudioT || 0) + dt;
      if (this.exAudioT > 0.5) { this.exAudioT = 0; audio.setExcitement(ex); }
      if (this.touch) {
        // ataque quando o time tem a bola (ou foi o último a tocar nela); defesa quando o adversário tem
        const ct = this.control?.team;
        const o = m.ball.owner || m.ball.holder;
        let atk = o ? o.team === ct : (m.lastTouchTeam ? m.lastTouchTeam === ct : true);
        // saída de bola e bolas paradas: modo ataque para quem cobra
        if ((m.state === 'kickoff' || m.state === 'setpiece' || m.state === 'shootout') && m.restart) atk = m.restart.team === ct;
        this.touch.setContext(atk);
      }
    }
    this.stadium.update(this.paused ? 0 : dt);
    this.confetti.update(this.paused ? 0 : dt);
    this.director.update(dt, m, window.innerWidth / window.innerHeight);
    this.hud.update(dt);
  }

  handleEvents() {
    const m = this.match;
    for (const e of m.drainEvents()) {
      switch (e.type) {
        case 'kick': audio.play('kick', { power: e.power, vol: e.kind === 'shot' ? 1 : 0.7 }); if (e.player?.team?.human) input.rumble(60, 0.25); break;
        case 'bounce': audio.play('bounce', { strength: e.strength }); break;
        case 'post':
          audio.play('post'); audio.play('ooh');
          this.hud.showBanner(t('Na trave!'), '', 'warn');
          audio.speak(phrase('post'), 1);
          this.director.shake = 0.6;
          break;
        case 'net': audio.play('net'); break;
        case 'goal': this.onGoal(e); break;
        case 'save':
          audio.play('ooh');
          if (Math.random() < 0.6) audio.speak(phrase('save', { p: e.player.name }), 1);
          this.hud.feedItem(`<b>${t('Que defesa!')}</b> ${e.player.name}`);
          break;
        case 'miss': if (Math.random() < 0.7) { audio.play('ooh'); audio.speak(phrase('miss'), 1); } break;
        case 'whistle': audio.play('whistle', { kind: e.kind }); break;
        case 'restart': this.onRestart(e.restart); break;
        case 'card': {
          const red = e.card !== 'yellow';
          this.hud.showBanner(t(red ? 'Cartão vermelho' : 'Cartão amarelo'), e.player.name, red ? 'red' : 'yellow');
          this.hud.feedItem(`<span class="card ${red ? 'red' : 'yellow'}"></span> ${e.player.name}`);
          audio.speak(phrase(red ? 'red' : 'yellow', { p: e.player.name }), 2);
          break;
        }
        case 'offside':
          this.hud.showBanner(t('Impedimento'), e.player.name, 'warn');
          audio.speak(phrase('offside'), 1);
          break;
        case 'addedTime':
          this.hud.showBanner(`+${e.minutes}`, t('Acréscimos'));
          audio.speak(phrase('added', { n: e.minutes }), 1);
          break;
        case 'halftime': this.showHalftime(); break;
        case 'fulltime': this.showFulltime(); break;
        case 'state':
          if (e.state === 'kickoff' && !this.kickedOff) {
            this.kickedOff = true;
            this.director.cut();
            audio.play('whistle', { kind: 'start' });
            audio.speak(phrase('kickoff'), 1);
          }
          if (e.state === 'kickoff' || e.state === 'setpiece') this.director.cut();
          break;
        case 'shootoutStart':
          this.hud.showBanner(t('Pênaltis'), '', 'goal');
          audio.speak(phrase('shootout'), 2);
          break;
        case 'penaltyMiss':
          audio.play('ooh');
          this.hud.showBanner(e.saved ? t('Que defesa!') : 'Pra fora!', e.player.name, 'warn');
          this.updateShootoutHud();
          break;
        case 'tackleWon': audio.play('tackle', { vol: 0.6 }); break;
        default: break;
      }
    }
  }

  onRestart(r) {
    const map = { corner: 'Escanteio', throwin: 'Lateral', goalkick: 'Tiro de meta', freekick: 'Falta', penalty: 'Pênalti' };
    const name = map[r.type];
    if (!name) return;
    if (r.type !== 'throwin' && r.type !== 'goalkick') this.hud.showBanner(t(name), r.team.club.name, r.type === 'penalty' ? 'goal' : '');
    if (r.type === 'corner') audio.speak(phrase('corner'), 0);
    if (r.type === 'penalty') { audio.speak(phrase('penalty'), 2); audio.play('roar', { amount: 0.6, dur: 3 }); }
    if (r.type === 'freekick' && !r.indirect) audio.speak(phrase('foul'), 0);
  }

  onGoal(e) {
    const m = this.match;
    const team = m.teams[e.team];
    const b = m.ball.pos;
    this.stadium.netImpact(Math.sign(b.x), b.clone(), m.ball.speed + 6);
    if (e.shootout) {
      audio.play('roar', { amount: 0.8, dur: 3 });
      this.hud.showBanner(t('GOOOL!'), e.scorer?.name || '', 'goal');
      this.updateShootoutHud();
      return;
    }
    audio.play('horn');
    audio.play('roar', { amount: 1.2, dur: 6 });
    this.goalExcite = 1;
    this.hud.showGoal(team, e.own ? `${e.scorer?.name || ''} (contra)` : e.scorer?.name, e.assist?.name);
    audio.speak(phrase(e.own ? 'ownGoal' : 'goal', { p: e.scorer?.name || '', t: team.club.name }), 2);
    this.confetti.burst(new THREE.Vector3(Math.sign(b.x) * (PITCH.HL - 4), 0, 0), team.kit.shirt, team.kit.shirt2);
    this.director.shake = 1;
    this.stadium.setScreen(`${m.teams[0].club.short} ${m.teams[0].score} - ${m.teams[1].score} ${m.teams[1].club.short}`, `GOL · ${e.scorer?.name || team.club.name}`);
    if (team.human) input.rumble(400, 0.8);
  }

  updateShootoutHud() {
    const so = this.match.shootout;
    if (!so) return;
    const dots = (k) => k.map((x) => `<i class="${x ? 'ok' : 'no'}"></i>`).join('');
    this.hud.feedItem(`<span class="so">${this.match.teams[0].club.short} ${dots(so.kicks[0])}</span>`);
    this.hud.feedItem(`<span class="so">${this.match.teams[1].club.short} ${dots(so.kicks[1])}</span>`);
  }

  // ------------------------------------------------------------ overlays
  statsTable() {
    const m = this.match;
    const [h, a] = m.teams;
    const pos = m.possessionPct();
    const rows = [
      [t('Posse de bola'), pos[0] + '%', pos[1] + '%'],
      [t('Finalizações'), h.stats.shots, a.stats.shots],
      [t('No alvo'), h.stats.onTarget, a.stats.onTarget],
      [t('Passes'), `${h.stats.passesOk}/${h.stats.passes}`, `${a.stats.passesOk}/${a.stats.passes}`],
      [t('Faltas'), h.stats.fouls, a.stats.fouls],
      [t('Escanteios'), h.stats.corners, a.stats.corners],
      [t('Impedimentos'), h.stats.offsides, a.stats.offsides],
      [t('Defesas'), h.stats.saves, a.stats.saves],
      [t('Cartões'), `${h.stats.yellow}🟨 ${h.stats.red}🟥`, `${a.stats.yellow}🟨 ${a.stats.red}🟥`],
    ];
    return el('table', { class: 'stats-table' }, rows.map(([l, x, y]) => el('tr', {}, el('td', { class: 'st-v' }, String(x)), el('td', { class: 'st-l' }, l), el('td', { class: 'st-v' }, String(y)))));
  }

  scoreHeader(label) {
    const m = this.match;
    const [h, a] = m.teams;
    const goals = (idx) => m.goalsLog.filter((g) => g.team === idx).map((g) => `${g.scorerName || '?'} ${g.minute}'${g.own ? ' (c)' : ''}`).join(' · ');
    let pens = '';
    if (m.shootout && m.shootout.kicks[0].length) pens = ` (${m.shootout.kicks[0].filter(Boolean).length}-${m.shootout.kicks[1].filter(Boolean).length} pên.)`;
    return el('div', { class: 'ov-score' },
      el('div', { class: 'ov-label' }, label),
      el('div', { class: 'ov-row' },
        el('div', { class: 'ov-team' }, el('span', { html: crestSVG(h.club, 64) }), el('b', {}, h.club.name)),
        el('div', { class: 'ov-nums' }, `${h.score} - ${a.score}`, pens ? el('small', {}, pens) : null),
        el('div', { class: 'ov-team' }, el('span', { html: crestSVG(a.club, 64) }), el('b', {}, a.club.name))),
      el('div', { class: 'ov-goals' }, el('div', {}, goals(0)), el('div', {}, goals(1))));
  }

  showOverlay(content) {
    this.closeOverlay();
    this.overlay = el('div', { class: 'match-overlay' }, el('div', { class: 'mo-box' }, content));
    this.el.appendChild(this.overlay);
    requestAnimationFrame(() => this.overlay?.classList.add('show'));
    input.gameActive = false;
    setTimeout(() => ui.focusFirst(), 50);
  }

  closeOverlay() {
    if (this.overlay) { this.overlay.remove(); this.overlay = null; }
    input.gameActive = true;
  }

  showHalftime() {
    audio.speak(phrase('halftime'), 2);
    audio.play('roar', { amount: 0.5, dur: 3 });
    this.showOverlay([
      this.scoreHeader(t('Intervalo')),
      this.statsTable(),
      el('div', { class: 'mo-actions' }, button(t('Continuar') + ' · 2º tempo', () => {
        this.closeOverlay();
        this.match.startSecondHalf();
        this.director.cut();
        audio.play('whistle', { kind: 'start' });
      }, { primary: true, cls: 'autofocus' })),
    ]);
  }

  showFulltime() {
    const m = this.match;
    audio.speak(phrase('fulltime'), 2);
    audio.play('roar', { amount: 0.9, dur: 5 });
    const res = m.result();
    this.result = res;
    // melhores notas
    const all = [];
    for (const tm of m.teams) for (const p of tm.players) all.push(p);
    all.sort((a, b) => b.stats.rating - a.stats.rating);
    const motm = all[0];
    const human = m.teams.find((x) => x.human);
    if (human) {
      const won = human.score > m.opponents(human).score || (m.shootout && m.shootout.winner === human.idx);
      if (won) this.confetti.burst(new THREE.Vector3(0, 0, 0), human.kit.shirt, '#ffffff', 2);
    }
    this.showOverlay([
      this.scoreHeader(t('Fim de jogo')),
      el('div', { class: 'ov-motm' }, el('span', { class: 'motm-tag' }, 'Craque do jogo'), `${motm.name} · ${motm.team.club.short} · ${motm.stats.rating.toFixed(1)}`),
      this.statsTable(),
      el('div', { class: 'mo-actions' },
        button(t('Continuar'), () => this.finish(), { primary: true, cls: 'autofocus' })),
    ]);
  }

  finish() {
    this.closeOverlay();
    const res = this.result || this.match.result();
    if (this.cfg.onEnd) this.cfg.onEnd(res, this.match);
    else this.app.mainMenu();
  }

  togglePause(on) {
    if (!this.ready) return;
    if (on === this.paused) return;
    this.paused = on;
    this.match.paused = on;
    if (on) {
      audio.play('back');
      const s = getSettings();
      const quick = el('div', { class: 'pause-quick' },
        selector(t('Tipo de câmera'), CAMERA_MODES.map((c) => ({ value: c.id, label: t(c.name) })), this.director.mode, (v) => { this.director.setMode(v); setSetting('camera', v); }),
        slider(t('Volume da música'), s.musicVolume, 0, 1, 0.05, (v) => setSetting('musicVolume', v), (v) => Math.round(v * 100)),
        slider(t('Volume dos efeitos'), s.sfxVolume, 0, 1, 0.05, (v) => setSetting('sfxVolume', v), (v) => Math.round(v * 100)),
        slider(t('Volume da torcida'), s.crowdVolume, 0, 1, 0.05, (v) => setSetting('crowdVolume', v), (v) => Math.round(v * 100)));
      const cfgBtn = button(t('Configurações'), () => { quick.classList.toggle('open'); }, { icon: ICONS.gear });
      this.showOverlay([
        el('h2', { class: 'mo-title' }, t('Pausa')),
        this.scoreHeader(this.match.clockText()),
        el('div', { class: 'pause-menu' },
          button(t('Continuar'), () => this.togglePause(false), { primary: true, cls: 'autofocus', icon: ICONS.play }),
          button(t('Reiniciar'), async () => {
            if (await ui.confirm(t('Reiniciar'), 'Reiniciar a partida do zero?')) this.app.startMatch(this.cfg);
          }),
          button(t('Estatísticas'), () => { this.statsOpen = !this.statsOpen; statsBox.style.display = this.statsOpen ? '' : 'none'; }),
          cfgBtn,
          button(t('Sair para o menu principal'), async () => {
            if (await ui.confirm(t('Sair para o menu principal'), 'O progresso desta partida será perdido.')) {
              if (this.cfg.onQuit) this.cfg.onQuit(); else this.app.mainMenu();
            }
          })),
        quick,
      ]);
      const statsBox = this.statsTable();
      statsBox.style.display = 'none';
      this.overlay.querySelector('.mo-box').appendChild(statsBox);
    } else {
      this.closeOverlay();
      input.clear();
    }
  }

  back() {
    if (this.overlay && this.paused) this.togglePause(false);
    else if (!this.overlay) this.togglePause(true);
  }

  async exit() {
    input.gameActive = false;
    audio.stopCrowd();
    this.app.setView(null);
    this.hud?.dispose();
    this.touch?.dispose();
    this.match?.disposeVisuals();
    this.ballModel?.dispose();
    this.stadium?.dispose();
    this.confetti?.dispose();
  }
}
