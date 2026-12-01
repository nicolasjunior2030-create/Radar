// FOOTBALL ELITE 2027 — inicialização, laço principal e navegação entre modos.
import * as THREE from 'three';
import { Renderer } from './render/renderer.js';
import { initUI, ui, LOGO_BIG } from './ui/ui.js';
import { input } from './core/input.js';
import { audio } from './core/audio.js';
import { getSettings, onSettingsChange } from './core/settings.js';
import { getWorld, pickKits, STADIUMS, clubList } from './data/database.js';
import { loadPlayerAsset } from './render/playerModel.js';
import { MatchScreen } from './ui/screens/matchScreen.js';
import { MenuBackground } from './ui/menuScene.js';
import { isMobile, el } from './core/util.js';

const app = {
  view: null,
  world: null,
  renderer: null,
  setView(v) { this.view = v; },
  menuBg: null,
  /** Liga o estádio 3D do menu como fundo (reutilizado entre as telas de menu). */
  useMenuBg() {
    if (!this.menuBg) this.menuBg = new MenuBackground(this);
    if (!this.menuBg.built) this.menuBg.build();
    this.setView(this.menuBg.view);
  },
  dropMenuBg() { if (this.menuBg) this.menuBg.dispose(); },
  async startMatch(cfg) {
    await ui.go(new MatchScreen(app, cfg));
  },
  async mainMenu() {
    const { MainMenu } = await import('./ui/screens/mainMenu.js');
    await ui.go(new MainMenu(app));
  },
  async open(name, ...args) {
    const mod = await import(`./ui/screens/${name}.js`);
    const Cls = Object.values(mod).find((v) => typeof v === 'function' && v.prototype && v.prototype.enter);
    await ui.go(new Cls(app, ...args));
  },
  /** Monta a configuração padrão de uma partida entre dois clubes. */
  matchConfig(home, away, extra = {}) {
    const kits = pickKits(home, away, extra.homeKit || 'home', extra.awayKit || 'auto');
    const st = extra.stadiumIdx ?? home.stadium.style;
    return {
      world: extra.world || app.world, home, away, kits,
      stadium: { style: st }, stadiumName: extra.stadiumName || (extra.stadiumIdx != null ? STADIUMS[st].name : home.stadium.name),
      time: extra.time || 'night', humanTeam: extra.humanTeam ?? 0, ...extra,
    };
  },
};
window.__app = app;

function setBoot(p, msg) {
  const f = document.getElementById('boot-fill');
  if (f) f.style.width = `${Math.round(p * 100)}%`;
  if (msg) document.getElementById('boot-msg').textContent = msg;
}

async function boot() {
  document.getElementById('boot-logo').innerHTML = LOGO_BIG;
  setBoot(0.05, 'Carregando fontes');
  try {
    await Promise.race([
      Promise.all(['900 italic 40px "Barlow Condensed"', '800 italic 40px "Barlow Condensed"', '700 italic 20px "Barlow Condensed"', '600 16px "Barlow"'].map((f) => document.fonts.load(f))),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  } catch (e) { /* segue com fontes do sistema */ }
  setBoot(0.15, 'Iniciando renderizador');
  const canvas = document.getElementById('gl');
  try {
    app.renderer = new Renderer(canvas);
  } catch (e) {
    document.getElementById('boot-msg').textContent = 'Seu navegador não suporta WebGL 2. Atualize o navegador para jogar.';
    throw e;
  }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); console.warn('WebGL context lost'); app.contextLost = true; });
  canvas.addEventListener('webglcontextrestored', () => { console.warn('WebGL context restored'); app.contextLost = false; });
  initUI();
  setBoot(0.25, 'Carregando jogadores 3D');
  await loadPlayerAsset('assets/models/player.glb', (p) => setBoot(0.25 + p * 0.5));
  setBoot(0.8, 'Gerando ligas e elencos');
  app.world = getWorld();
  setBoot(1, 'Pronto');
  // laço principal
  let last = performance.now();
  const fpsEl = el('div', { class: 'fps' });
  document.body.appendChild(fpsEl);
  let fpsAcc = 0, fpsN = 0;
  const frame = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    input.update();
    ui.update(dt);
    if (app.view) {
      app.renderer.render(app.view.scene, app.view.camera);
      app.renderer.trackFps(dt);
    }
    // prévias 3D em painéis (canvas próprio)
    if (app.overlay && app.overlay.frame) app.overlay.frame(dt);
    fpsAcc += dt; fpsN++;
    if (fpsAcc > 0.5) {
      fpsEl.style.display = getSettings().fpsCounter ? '' : 'none';
      fpsEl.textContent = `${Math.round(fpsN / fpsAcc)} FPS`;
      fpsAcc = 0; fpsN = 0;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  onSettingsChange((k) => { if (k === 'quality' || k === 'resolution' || k === 'shadows' || k === '*') app.renderer.applyQuality(); });
  // aviso de orientação no celular
  const rot = document.getElementById('rotate-hint');
  const checkRot = () => rot.classList.toggle('need', isMobile() && window.innerHeight > window.innerWidth);
  window.addEventListener('resize', checkRot); checkRot();

  const params = new URLSearchParams(location.search);
  const bootEl = document.getElementById('boot');
  const start = async () => {
    audio.unlock();
    tryFullscreen();
    bootEl.classList.add('hide');
    setTimeout(() => bootEl.remove(), 700);
    if (params.get('test') === 'match') {
      const clubs = clubList(app.world);
      const h = app.world.clubs[params.get('home') || 'ASA'] || clubs[0];
      const a = app.world.clubs[params.get('away') || 'KBU'] || clubs[1];
      const human = params.get('human');
      await app.startMatch(app.matchConfig(h, a, { humanTeam: human === 'none' ? null : +(human || 0), time: params.get('time') || 'night', halfLength: +(params.get('half') || getSettings().halfLength), knockout: params.get('ko') === '1' }));
    } else await app.mainMenu();
  };
  if (params.has('test') || params.has('autostart')) { start(); return; }
  // tela de "pressione para começar" (necessária para liberar o áudio)
  document.getElementById('boot-tap').style.display = 'block';
  document.querySelector('#boot .boot-bar').style.display = 'none';
  document.getElementById('boot-msg').textContent = 'Edição 2027';
  const go = () => {
    window.removeEventListener('keydown', go); window.removeEventListener('pointerdown', go);
    start();
  };
  window.addEventListener('keydown', go); window.addEventListener('pointerdown', go);
  const padWait = setInterval(() => {
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    if (pads.some((p) => p.buttons.some((b) => b.pressed))) { clearInterval(padWait); go(); }
  }, 100);
}

function tryFullscreen() {
  if (!isMobile()) return;
  const d = document.documentElement;
  try {
    const p = d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : d.webkitRequestFullscreen?.();
    if (p && p.then) p.then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
  } catch (e) { /* ignorado */ }
}

boot().catch((e) => { console.error(e); const m = document.getElementById('boot-msg'); if (m) m.textContent = 'Erro ao iniciar: ' + e.message; });
