// Áudio 100% sintetizado (Web Audio API): trilha do menu, torcida, apito,
// chutes, bola, trave, rede, interface e narração por síntese de voz.
import { getSettings, onSettingsChange } from './settings.js';
import { t } from './i18n.js';

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.ready = false;
    this.musicOn = false;
    this.crowdOn = false;
    this.excite = 0.2;
    this.lastSpeak = 0;
    onSettingsChange(() => this.applyVolumes());
  }

  /** Precisa ser chamado num gesto do usuário (clique/toque/tecla). */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain();
    this.comp = ctx.createDynamicsCompressor();
    this.comp.threshold.value = -14; this.comp.ratio.value = 4;
    this.master.connect(this.comp).connect(ctx.destination);
    this.musicBus = ctx.createGain(); this.musicBus.connect(this.master);
    this.sfxBus = ctx.createGain(); this.sfxBus.connect(this.master);
    this.crowdBus = ctx.createGain(); this.crowdBus.connect(this.master);
    this.noise = this.makeNoise(2.5);
    this.pink = this.makeNoise(4, true);
    this.ready = true;
    this.applyVolumes();
    if (this.wantMusic) this.startMusic();
    if (this.wantCrowd) this.startCrowd();
  }

  applyVolumes() {
    if (!this.ready) return;
    const s = getSettings();
    const tm = this.ctx.currentTime;
    this.musicBus.gain.setTargetAtTime(s.musicVolume * 0.55, tm, 0.1);
    this.sfxBus.gain.setTargetAtTime(s.sfxVolume, tm, 0.05);
    this.crowdBus.gain.setTargetAtTime(s.crowdVolume * 0.9, tm, 0.1);
  }

  makeNoise(seconds, pink = false) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (pink) {
        b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913;
        d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.18;
      } else d[i] = w;
    }
    return buf;
  }

  noiseSrc(buf = this.noise, loop = false) {
    const s = this.ctx.createBufferSource();
    s.buffer = buf; s.loop = loop;
    return s;
  }

  env(g, t0, a, peak, d, sustain = 0) {
    g.gain.cancelScheduledValues(t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t0 + a);
    g.gain.exponentialRampToValueAtTime(Math.max(sustain, 0.0001), t0 + a + d);
  }

  // ------------------------------------------------------------ efeitos
  play(name, opts = {}) {
    if (!this.ready) return;
    const ctx = this.ctx, t0 = ctx.currentTime + 0.005, out = this.sfxBus;
    const v = opts.vol ?? 1;
    switch (name) {
      case 'kick': {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(150 + (opts.power || 0.5) * 60, t0);
        o.frequency.exponentialRampToValueAtTime(45, t0 + 0.12);
        this.env(g, t0, 0.004, 0.9 * v, 0.16);
        o.connect(g).connect(out); o.start(t0); o.stop(t0 + 0.2);
        const n = this.noiseSrc(), f = ctx.createBiquadFilter(), g2 = ctx.createGain();
        f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.8;
        this.env(g2, t0, 0.002, 0.35 * v, 0.05);
        n.connect(f).connect(g2).connect(out); n.start(t0); n.stop(t0 + 0.08);
        break;
      }
      case 'bounce': {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.setValueAtTime(110, t0); o.frequency.exponentialRampToValueAtTime(50, t0 + 0.08);
        this.env(g, t0, 0.003, Math.min(0.5, (opts.strength || 3) * 0.06) * v, 0.1);
        o.connect(g).connect(out); o.start(t0); o.stop(t0 + 0.12);
        break;
      }
      case 'post': {
        for (const [f, a] of [[520, 0.35], [1310, 0.22], [2240, 0.12], [3460, 0.06]]) {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'sine'; o.frequency.value = f;
          this.env(g, t0, 0.002, a * v, 1.1);
          o.connect(g).connect(out); o.start(t0); o.stop(t0 + 1.2);
        }
        break;
      }
      case 'net': {
        const n = this.noiseSrc(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        f.type = 'highpass'; f.frequency.value = 2500;
        this.env(g, t0, 0.01, 0.25 * v, 0.35);
        n.connect(f).connect(g).connect(out); n.start(t0); n.stop(t0 + 0.4);
        break;
      }
      case 'whistle': {
        const pattern = opts.kind === 'end' ? [[0, 0.32], [0.42, 0.32], [0.84, 0.9]] : opts.kind === 'foul' ? [[0, 0.42]] : opts.kind === 'start' ? [[0, 0.55]] : [[0, 0.22]];
        for (const [d, len] of pattern) {
          const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain();
          o.type = 'sine'; o.frequency.value = 2850;
          lfo.frequency.value = 32; lg.gain.value = 90;
          lfo.connect(lg).connect(o.frequency);
          const s = t0 + d;
          g.gain.setValueAtTime(0.0001, s);
          g.gain.exponentialRampToValueAtTime(0.32 * v, s + 0.02);
          g.gain.setValueAtTime(0.32 * v, s + len - 0.04);
          g.gain.exponentialRampToValueAtTime(0.0001, s + len);
          const n = this.noiseSrc(), nf = ctx.createBiquadFilter(), ng = ctx.createGain();
          nf.type = 'bandpass'; nf.frequency.value = 2850; nf.Q.value = 6;
          ng.gain.value = 0.1 * v;
          n.connect(nf).connect(ng).connect(g);
          o.connect(g).connect(out);
          o.start(s); lfo.start(s); n.start(s); o.stop(s + len + 0.05); lfo.stop(s + len + 0.05); n.stop(s + len + 0.05);
        }
        break;
      }
      case 'ui': {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(opts.hi ? 1320 : 880, t0);
        o.frequency.exponentialRampToValueAtTime(opts.hi ? 1760 : 660, t0 + 0.06);
        this.env(g, t0, 0.003, 0.12 * v, 0.08);
        o.connect(g).connect(out); o.start(t0); o.stop(t0 + 0.1);
        break;
      }
      case 'select': {
        const n = this.noiseSrc(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        f.type = 'bandpass'; f.Q.value = 2;
        f.frequency.setValueAtTime(600, t0); f.frequency.exponentialRampToValueAtTime(5200, t0 + 0.25);
        this.env(g, t0, 0.02, 0.3 * v, 0.28);
        n.connect(f).connect(g).connect(out); n.start(t0); n.stop(t0 + 0.32);
        const o = ctx.createOscillator(), g2 = ctx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(220, t0); o.frequency.exponentialRampToValueAtTime(880, t0 + 0.18);
        this.env(g2, t0, 0.01, 0.15 * v, 0.22);
        o.connect(g2).connect(out); o.start(t0); o.stop(t0 + 0.26);
        break;
      }
      case 'back': {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(700, t0); o.frequency.exponentialRampToValueAtTime(300, t0 + 0.12);
        this.env(g, t0, 0.004, 0.14 * v, 0.12);
        o.connect(g).connect(out); o.start(t0); o.stop(t0 + 0.16);
        break;
      }
      case 'horn': {
        for (const f of [233, 294, 349]) {
          const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
          o.type = 'sawtooth'; o.frequency.value = f;
          lp.type = 'lowpass'; lp.frequency.value = 1400;
          g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.09 * v, t0 + 0.05);
          g.gain.setValueAtTime(0.09 * v, t0 + 1.0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.4);
          o.connect(lp).connect(g).connect(out); o.start(t0); o.stop(t0 + 1.5);
        }
        break;
      }
      case 'roar': this.crowdBurst(opts.amount ?? 1, opts.dur ?? 4); break;
      case 'ooh': this.crowdOoh(); break;
      case 'tackle': {
        const n = this.noiseSrc(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        f.type = 'lowpass'; f.frequency.value = 900;
        this.env(g, t0, 0.005, 0.3 * v, 0.18);
        n.connect(f).connect(g).connect(out); n.start(t0); n.stop(t0 + 0.22);
        break;
      }
      default: break;
    }
  }

  // ------------------------------------------------------------ torcida
  startCrowd() {
    this.wantCrowd = true;
    if (!this.ready || this.crowdOn) return;
    this.crowdOn = true;
    const ctx = this.ctx;
    const mk = (freq, q, gain) => {
      const src = this.noiseSrc(this.pink, true);
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
      const g = ctx.createGain(); g.gain.value = gain;
      src.connect(f).connect(g).connect(this.crowdBus);
      src.start(ctx.currentTime + Math.random() * 0.5, Math.random() * 3);
      return { src, f, g };
    };
    this.crowdLayers = [mk(420, 0.7, 0.5), mk(950, 0.9, 0.35), mk(2100, 1.2, 0.12)];
    // modulação lenta (ondas de murmúrio)
    this.crowdLfo = ctx.createOscillator();
    this.crowdLfoG = ctx.createGain();
    this.crowdLfo.frequency.value = 0.13;
    this.crowdLfoG.gain.value = 0.12;
    this.crowdLfo.connect(this.crowdLfoG).connect(this.crowdLayers[0].g.gain);
    this.crowdLfo.start();
    this.chantT = setInterval(() => this.chant(), 9000 + Math.random() * 6000);
    this.setExcitement(this.excite);
  }

  stopCrowd() {
    this.wantCrowd = false;
    if (!this.crowdOn) return;
    this.crowdOn = false;
    clearInterval(this.chantT);
    const tm = this.ctx.currentTime;
    for (const l of this.crowdLayers) { l.g.gain.setTargetAtTime(0, tm, 0.4); l.src.stop(tm + 2); }
    this.crowdLfo.stop(tm + 2);
  }

  setExcitement(x) {
    this.excite = x;
    if (!this.crowdOn) return;
    const tm = this.ctx.currentTime;
    const [a, b, c] = this.crowdLayers;
    a.g.gain.setTargetAtTime(0.42 + x * 0.35, tm, 0.6);
    b.g.gain.setTargetAtTime(0.22 + x * 0.55, tm, 0.5);
    c.g.gain.setTargetAtTime(0.06 + x * 0.3, tm, 0.5);
    b.f.frequency.setTargetAtTime(850 + x * 500, tm, 0.5);
  }

  crowdBurst(amount = 1, dur = 4) {
    if (!this.ready) return;
    const ctx = this.ctx, t0 = ctx.currentTime;
    const src = this.noiseSrc(this.pink, true);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 0.6;
    const f2 = ctx.createBiquadFilter(); f2.type = 'peaking'; f2.frequency.value = 600; f2.gain.value = 8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(1.6 * amount, t0 + 0.35);
    g.gain.setTargetAtTime(0.9 * amount, t0 + 0.6, 0.8);
    g.gain.setTargetAtTime(0.0001, t0 + dur * 0.7, dur * 0.25);
    src.connect(f).connect(f2).connect(g).connect(this.crowdBus);
    src.start(t0, Math.random() * 3); src.stop(t0 + dur + 2);
  }

  crowdOoh() {
    if (!this.ready) return;
    const ctx = this.ctx, t0 = ctx.currentTime;
    for (const [base, q] of [[400, 6], [800, 8]]) {
      const src = this.noiseSrc(this.pink, true);
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q;
      f.frequency.setValueAtTime(base * 1.3, t0); f.frequency.exponentialRampToValueAtTime(base * 0.8, t0 + 1.3);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(2.2, t0 + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.6);
      src.connect(f).connect(g).connect(this.crowdBus); src.start(t0, Math.random() * 2); src.stop(t0 + 1.7);
    }
  }

  chant() {
    if (!this.crowdOn || !this.ready) return;
    const ctx = this.ctx, t0 = ctx.currentTime + 0.05;
    const beat = 0.42;
    const pattern = [0, 1, 2, 2.5, 3, 4, 5, 6, 6.5, 7];
    for (let rep = 0; rep < 2; rep++) for (const b of pattern) {
      const s = t0 + (rep * 8 + b) * beat;
      const n = this.noiseSrc(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass'; f.frequency.value = 1500 + Math.random() * 300; f.Q.value = 1.2;
      g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.5, s + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.12);
      n.connect(f).connect(g).connect(this.crowdBus); n.start(s, Math.random()); n.stop(s + 0.15);
    }
    // "ôôô" da torcida (formantes)
    const notes = [220, 220, 247, 262, 247, 220];
    notes.forEach((fr, i) => {
      const s = t0 + i * beat * 2;
      for (const det of [-6, 0, 7]) {
        const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.detune.value = det * 3;
        const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 500; f1.Q.value = 3;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.05, s + 0.08); g.gain.setTargetAtTime(0.0001, s + beat * 1.6, 0.1);
        o.connect(f1).connect(g).connect(this.crowdBus); o.start(s); o.stop(s + beat * 2.2);
      }
    });
  }

  // ------------------------------------------------------------ música
  startMusic() {
    this.wantMusic = true;
    if (!this.ready || this.musicOn) return;
    this.musicOn = true;
    const ctx = this.ctx;
    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = 0.0001;
    this.musicGain.gain.setTargetAtTime(1, ctx.currentTime, 0.8);
    this.musicGain.connect(this.musicBus);
    this.bpm = 122;
    this.step = 0;
    this.nextTime = ctx.currentTime + 0.1;
    this.musicTimer = setInterval(() => this.schedule(), 25);
  }

  stopMusic() {
    this.wantMusic = false;
    if (!this.musicOn) return;
    this.musicOn = false;
    clearInterval(this.musicTimer);
    const g = this.musicGain;
    g.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.35);
    setTimeout(() => g.disconnect(), 2000);
  }

  schedule() {
    const ctx = this.ctx;
    const spb = 60 / this.bpm / 4; // semicolcheia
    while (this.nextTime < ctx.currentTime + 0.12) {
      this.musicStep(this.step, this.nextTime, spb);
      this.nextTime += spb;
      this.step = (this.step + 1) % 256;
    }
  }

  musicStep(step, time, spb) {
    const bar = Math.floor(step / 16) % 16;
    const s = step % 16;
    // progressão: Am F C G | Am F C E
    const prog = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62], [57, 60, 64], [53, 57, 60], [48, 52, 55], [52, 56, 59]];
    const chord = prog[Math.floor(bar / 2) % 8];
    const section = Math.floor(bar / 8); // 0 = intro mais leve, 1 = completo
    const out = this.musicGain;
    const mf = (n) => 440 * Math.pow(2, (n - 69) / 12);
    // bumbo
    if (s % 4 === 0 && (section || bar % 2 || s === 0)) this.drum('kick', time, out);
    if (section && (s === 4 || s === 12)) this.drum('clap', time, out);
    if (s % 2 === 0) this.drum(s % 4 === 2 ? 'hatOpen' : 'hat', time, out, section ? 1 : 0.6);
    // baixo
    if ([0, 3, 6, 8, 11, 14].includes(s)) this.synth(mf(chord[0] - 24), time, spb * 1.6, out, 'bass');
    // pad no início de cada compasso
    if (s === 0) for (const n of chord) this.synth(mf(n), time, spb * 15, out, 'pad');
    // arpejo
    if (section || bar >= 4) {
      const arp = [0, 1, 2, 1, 2, 0, 2, 1];
      if (s % 2 === 0) this.synth(mf(chord[arp[(s / 2) % 8]] + 12), time, spb * 1.2, out, 'pluck');
    }
    // lead (melodia simples) na seção completa
    if (section && s % 8 === 0) {
      const mel = [76, 74, 72, 71, 72, 74, 76, 79];
      this.synth(mf(mel[(bar * 2 + s / 8) % 8]), time, spb * 6, out, 'lead');
    }
  }

  drum(kind, t, out, vol = 1) {
    const ctx = this.ctx;
    if (kind === 'kick') {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      o.connect(g).connect(out); o.start(t); o.stop(t + 0.32);
    } else {
      const n = this.noiseSrc(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      const clap = kind === 'clap';
      f.type = clap ? 'bandpass' : 'highpass';
      f.frequency.value = clap ? 1600 : 7500;
      const len = kind === 'hatOpen' ? 0.12 : clap ? 0.16 : 0.04;
      const amp = (clap ? 0.45 : kind === 'hatOpen' ? 0.09 : 0.06) * vol;
      g.gain.setValueAtTime(amp, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
      n.connect(f).connect(g).connect(out); n.start(t, Math.random()); n.stop(t + len + 0.02);
    }
  }

  synth(freq, t, dur, out, kind) {
    const ctx = this.ctx;
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
    const oscs = [];
    if (kind === 'bass') {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq; oscs.push(o);
      lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(180, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    } else if (kind === 'pad') {
      for (const d of [-9, 0, 9]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq; o.detune.value = d; oscs.push(o); }
      lp.frequency.value = 1300;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.035, t + 0.6); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    } else if (kind === 'pluck') {
      const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = freq; oscs.push(o);
      lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(500, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    } else {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq; oscs.push(o);
      const v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = 5.5; vg.gain.value = 6;
      v.connect(vg).connect(o.detune); v.start(t); v.stop(t + dur + 0.1);
      lp.frequency.value = 2400;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.04); g.gain.setTargetAtTime(0.0001, t + dur * 0.7, dur * 0.2);
    }
    for (const o of oscs) { o.connect(lp); o.start(t); o.stop(t + dur + 0.1); }
    lp.connect(g).connect(out);
  }

  // ------------------------------------------------------------ narração
  speak(text, priority = 1) {
    const s = getSettings();
    if (!s.commentary || !('speechSynthesis' in window)) return;
    const now = performance.now();
    if (priority < 2 && now - this.lastSpeak < 2500) return;
    if (priority < 2 && speechSynthesis.speaking) return;
    if (priority >= 2) speechSynthesis.cancel();
    this.lastSpeak = now;
    const u = new SpeechSynthesisUtterance(text);
    const lang = s.lang === 'en' ? 'en' : s.lang === 'es' ? 'es' : 'pt';
    const voices = speechSynthesis.getVoices();
    const v = voices.find((x) => x.lang && x.lang.toLowerCase().startsWith(lang === 'pt' ? 'pt-br' : lang)) || voices.find((x) => x.lang && x.lang.toLowerCase().startsWith(lang));
    if (v) u.voice = v;
    u.lang = lang === 'pt' ? 'pt-BR' : lang === 'en' ? 'en-GB' : 'es-ES';
    u.rate = priority >= 2 ? 1.12 : 1.05;
    u.pitch = priority >= 2 ? 1.15 : 1.0;
    u.volume = Math.min(1, s.sfxVolume + 0.2);
    try { speechSynthesis.speak(u); } catch (e) { /* ignorado */ }
  }

  tr(text) { return t(text); }
}

export const audio = new AudioEngine();
