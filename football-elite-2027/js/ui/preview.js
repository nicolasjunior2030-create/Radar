// Prévia 3D de um jogador (uniforme/aparência) renderizada dentro de um painel.
import * as THREE from 'three';
import { PlayerAvatar } from '../render/playerModel.js';
import { BallModel } from '../render/ballModel.js';
import { getSettings } from '../core/settings.js';

export class PlayerPreview {
  constructor(app, holder, look, { anim = 'idle', ball = false } = {}) {
    this.app = app;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    this.camera.position.set(0, 1.15, 4.6);
    this.camera.lookAt(0, 0.95, 0);
    this.scene.add(new THREE.HemisphereLight('#dfe8ff', '#20304a', 1.3));
    const key = new THREE.DirectionalLight('#ffffff', 2.4);
    key.position.set(2, 4, 4);
    const rim = new THREE.DirectionalLight('#c8ff2e', 1.4);
    rim.position.set(-3, 2, -3);
    this.scene.add(key, rim);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.9, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#c8ff2e', transparent: true, opacity: 0.18 }));
    this.scene.add(disc);
    this.avatar = new PlayerAvatar(look, { quality: getSettings().resolvedQuality });
    this.scene.add(this.avatar.root);
    this.setAnim(anim);
    if (ball) {
      this.ball = new BallModel(getSettings().ball || 0);
      this.scene.add(this.ball.group);
    }
    this.rot = 0.4;
    this.dragging = false;
    this.el = holder;
    this.canvas = document.createElement('canvas');
    holder.appendChild(this.canvas);
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    holder.addEventListener('pointerdown', (e) => { this.dragging = true; this.lx = e.clientX; holder.setPointerCapture?.(e.pointerId); });
    holder.addEventListener('pointermove', (e) => { if (this.dragging) { this.rot += (e.clientX - this.lx) * 0.012; this.lx = e.clientX; } });
    holder.addEventListener('pointerup', () => { this.dragging = false; });
    app.overlay = this;
  }

  setAnim(a) {
    if (['idle', 'jog', 'sprint', 'gk_ready', 'dribble'].includes(a)) { this.avatar.stopOneShot(); this.avatar.setLocomotion({ [a]: 1 }, a === 'jog' ? 5 : 0); }
    else this.avatar.play(a, { loop: true });
  }

  setLook(look) {
    this.avatar.setLook(look);
    this.avatar.setBuild(look.build ?? 0);
    const s = look.height ? look.height / 1.8 : 1;
    this.avatar.root.scale.setScalar(s);
  }

  update(dt) {
    if (!this.dragging) this.rot += dt * 0.45;
    this.avatar.root.rotation.y = this.rot;
    this.avatar.update(dt);
    if (this.ball) {
      this.ball.sync(new THREE.Vector3(Math.sin(this.rot) * 0.5 + 0.5, 0.11, Math.cos(this.rot) * 0.5), new THREE.Vector3(), dt);
      this.ball.mesh.rotation.y += dt;
    }
  }

  frame(dt) {
    if (!this.el.isConnected) return;
    const w = this.el.clientWidth, h = this.el.clientHeight;
    if (w < 4 || h < 4) return;
    if (w !== this.w || h !== this.h) { this.w = w; this.h = h; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
    this.update(dt);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    if (this.app.overlay === this) this.app.overlay = null;
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
    this.canvas.remove();
    this.avatar.dispose();
    this.ball?.dispose();
  }
}
