// Renderizador WebGL único, com presets de qualidade e resolução dinâmica.
import * as THREE from 'three';
import { getSettings } from '../core/settings.js';

export class Renderer {
  constructor(canvas) {
    const s = getSettings();
    this.quality = s.resolvedQuality;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: this.quality !== 'low',
      powerPreference: 'high-performance',
      stencil: false,
      preserveDrawingBuffer: false,
    });
    const r = this.renderer;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.0;
    r.shadowMap.enabled = this.quality === 'high' && s.shadows;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.dynScale = 1;
    this.fpsHist = [];
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));
  }

  basePixelRatio() {
    const s = getSettings();
    const dpr = window.devicePixelRatio || 1;
    const cap = this.quality === 'low' ? 1.0 : this.quality === 'medium' ? 1.5 : 2;
    return Math.min(dpr, cap) * s.resolution;
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setPixelRatio(Math.max(0.5, this.basePixelRatio() * this.dynScale));
    this.renderer.setSize(w, h, false);
    this.width = w; this.height = h;
    if (this.onResize) this.onResize(w, h);
  }

  /** Ajusta a resolução automaticamente para manter ~55+ FPS. */
  trackFps(dt) {
    this.fpsHist.push(dt);
    if (this.fpsHist.length < 90) return;
    const avg = this.fpsHist.reduce((a, b) => a + b, 0) / this.fpsHist.length;
    this.fpsHist.length = 0;
    const fps = 1 / avg;
    this.fps = fps;
    const old = this.dynScale;
    if (fps < 42 && this.dynScale > 0.55) this.dynScale = Math.max(0.55, this.dynScale - 0.12);
    else if (fps > 57 && this.dynScale < 1) this.dynScale = Math.min(1, this.dynScale + 0.06);
    if (old !== this.dynScale) this.resize();
  }

  applyQuality() {
    const s = getSettings();
    this.quality = s.resolvedQuality;
    this.renderer.shadowMap.enabled = this.quality === 'high' && s.shadows;
    this.dynScale = 1;
    this.resize();
  }

  render(scene, camera) { this.renderer.render(scene, camera); }
}
