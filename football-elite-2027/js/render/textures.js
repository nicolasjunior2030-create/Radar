// Texturas procedurais (canvas) — nada de arquivos pesados para baixar.
import * as THREE from 'three';
import { makeRng } from '../core/util.js';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function tex(c, { repeat = null, srgb = true, aniso = 4, mip = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (!mip) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

/** Gramado com faixas de corte. Cobre a área de jogo + entorno (W x H metros). */
export function grassTexture(quality = 'high', pattern = 0) {
  const W = 130, H = 92;
  const res = quality === 'low' ? 512 : 1024;
  const [c, g] = canvas(res, Math.round(res * H / W));
  const sx = c.width / W, sz = c.height / H;
  const rng = makeRng(7);
  g.fillStyle = '#3f8a35';
  g.fillRect(0, 0, c.width, c.height);
  // faixas paralelas à linha de fundo (padrão 0) ou xadrez (padrão 1)
  const stripe = 105 / 18;
  for (let i = -4; i < 26; i++) {
    const x0 = (W / 2 - 52.5 + i * stripe) * sx;
    if (pattern === 1) {
      for (let j = -2; j < 18; j++) {
        if ((i + j) % 2) continue;
        g.fillStyle = 'rgba(255,255,255,0.055)';
        g.fillRect(x0, (H / 2 - 34 + j * 6.8) * sz, stripe * sx, 6.8 * sz);
      }
    } else if (i % 2 === 0) {
      g.fillStyle = 'rgba(255,255,255,0.06)';
      g.fillRect(x0, 0, stripe * sx, c.height);
    } else {
      g.fillStyle = 'rgba(0,0,0,0.05)';
      g.fillRect(x0, 0, stripe * sx, c.height);
    }
  }
  // variação de tom (manchas suaves)
  for (let i = 0; i < 260; i++) {
    const x = rng() * c.width, y = rng() * c.height, r = (3 + rng() * 10) * sx;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    const dark = rng() < 0.5;
    gr.addColorStop(0, dark ? 'rgba(20,50,10,0.10)' : 'rgba(180,220,120,0.06)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // desgaste nas áreas (pequena área e marca do pênalti)
  for (const side of [-1, 1]) {
    const cx = (W / 2 + side * 49) * sx, cy = (H / 2) * sz;
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, 6 * sx);
    gr.addColorStop(0, 'rgba(120,100,50,0.22)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(cx - 6 * sx, cy - 6 * sx, 12 * sx, 12 * sx);
  }
  return tex(c, { aniso: 8 });
}

/** Ruído fino de grama, repetido muitas vezes (detalhe de perto). */
export function grassDetailTexture() {
  const [c, g] = canvas(256, 256);
  const img = g.createImageData(256, 256);
  const rng = makeRng(11);
  for (let i = 0; i < 256 * 256; i++) {
    const v = 150 + rng() * 105;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // fios de grama
  for (let i = 0; i < 1800; i++) {
    const x = rng() * 256, y = rng() * 256;
    g.strokeStyle = rng() < 0.5 ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.25)';
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rng() - 0.5) * 3, y - 3 - rng() * 4); g.stroke();
  }
  return tex(c, { repeat: [1, 1], srgb: false });
}

export function netTexture() {
  const [c, g] = canvas(128, 128);
  g.clearRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(255,255,255,1)';
  g.lineWidth = 7;
  g.beginPath();
  for (let i = 0; i <= 128; i += 32) {
    g.moveTo(i, 0); g.lineTo(i, 128);
    g.moveTo(0, i); g.lineTo(128, i);
  }
  g.stroke();
  const t = tex(c, { repeat: [1, 1], srgb: true });
  return t;
}

export const SPONSORS = [
  ['VOLTEX', '#c8ff2e', '#0b0f19'], ['NOVA AIR', '#ffffff', '#0d47a1'], ['KAIROS BANK', '#ffd54a', '#1a1a1a'],
  ['ZENITH MOBILE', '#ffffff', '#6a1b9a'], ['ELITE SPORTS', '#0b0f19', '#c8ff2e'], ['TERRA ENERGY', '#ffffff', '#1b5e20'],
  ['ORBIT TELECOM', '#2bd9ff', '#0a0f1f'], ['MAGMA', '#ffffff', '#d32f2f'], ['FUTURA MOTORS', '#e0e0e0', '#263238'],
  ['PULSE GAMES', '#ff3d8b', '#120a1f'], ['AQUA PURA', '#0277bd', '#e1f5fe'], ['FALCO WATCHES', '#d4af37', '#101010'],
];

/** Faixa de LED das placas de publicidade (marcas fictícias). */
export function adBoardTexture() {
  const [c, g] = canvas(3200, 96);
  const n = 8;
  const w = c.width / n;
  for (let i = 0; i < n; i++) {
    const [name, fg, bg] = SPONSORS[i % SPONSORS.length];
    g.fillStyle = bg;
    g.fillRect(i * w, 0, w, c.height);
    const gr = g.createLinearGradient(0, 0, 0, c.height);
    gr.addColorStop(0, 'rgba(255,255,255,0.12)');
    gr.addColorStop(0.5, 'rgba(255,255,255,0)');
    gr.addColorStop(1, 'rgba(0,0,0,0.25)');
    g.fillStyle = gr;
    g.fillRect(i * w, 0, w, c.height);
    g.fillStyle = fg;
    let fs = 62;
    g.font = `800 italic ${fs}px "Barlow Condensed", Arial Narrow, sans-serif`;
    while (g.measureText(name).width > w * 0.84 && fs > 20) { fs -= 2; g.font = `800 italic ${fs}px "Barlow Condensed", Arial Narrow, sans-serif`; }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(name, i * w + w / 2, c.height / 2 + 3);
  }
  // grade de LEDs
  g.fillStyle = 'rgba(0,0,0,0.22)';
  for (let x = 0; x < c.width; x += 4) g.fillRect(x, 0, 1, c.height);
  for (let y = 0; y < c.height; y += 4) g.fillRect(0, y, c.width, 1);
  const t = tex(c, { aniso: 4 });
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** Fileiras de cadeiras para as arquibancadas. */
export function seatTexture(seatColor, standColor) {
  const [c, g] = canvas(128, 128);
  g.fillStyle = standColor;
  g.fillRect(0, 0, 128, 128);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 8; col++) {
      const x = col * 16 + 2, y = row * 32 + 6;
      g.fillStyle = seatColor;
      g.fillRect(x, y, 12, 14);
      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.fillRect(x, y, 12, 3);
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.fillRect(x, y + 14, 12, 6);
    }
    g.fillStyle = 'rgba(0,0,0,0.3)';
    g.fillRect(0, row * 32 + 26, 128, 6);
  }
  return tex(c, { repeat: [1, 1] });
}

/** Atlas de silhuetas da torcida (R = roupa, G = pele/cabeça). 4 variações. */
export function crowdAtlas() {
  const [c, g] = canvas(256, 64);
  g.clearRect(0, 0, 256, 64);
  for (let v = 0; v < 4; v++) {
    const ox = v * 64;
    // corpo (vermelho)
    g.fillStyle = '#ff0000';
    g.beginPath();
    g.moveTo(ox + 14, 64); g.lineTo(ox + 16, 36); g.quadraticCurveTo(ox + 32, 28, ox + 48, 36); g.lineTo(ox + 50, 64);
    g.fill();
    // braços
    g.lineWidth = 7; g.lineCap = 'round'; g.strokeStyle = '#ff0000';
    g.beginPath();
    if (v === 0) { g.moveTo(ox + 18, 40); g.lineTo(ox + 12, 58); g.moveTo(ox + 46, 40); g.lineTo(ox + 52, 58); }
    if (v === 1) { g.moveTo(ox + 18, 40); g.lineTo(ox + 8, 14); g.moveTo(ox + 46, 40); g.lineTo(ox + 56, 14); }
    if (v === 2) { g.moveTo(ox + 18, 40); g.lineTo(ox + 12, 58); g.moveTo(ox + 46, 40); g.lineTo(ox + 54, 12); }
    if (v === 3) { g.moveTo(ox + 18, 40); g.lineTo(ox + 22, 50); g.lineTo(ox + 30, 44); g.moveTo(ox + 46, 40); g.lineTo(ox + 42, 50); g.lineTo(ox + 34, 44); }
    g.stroke();
    // cabeça (verde)
    g.fillStyle = '#00ff00';
    g.beginPath(); g.arc(ox + 32, 22, 9, 0, Math.PI * 2); g.fill();
    if (v === 1 || v === 2) {
      g.beginPath(); g.arc(ox + (v === 1 ? 8 : 54), 12, 4, 0, Math.PI * 2); g.fill();
      if (v === 1) { g.beginPath(); g.arc(ox + 56, 12, 4, 0, Math.PI * 2); g.fill(); }
    }
  }
  const t = tex(c, { srgb: false, mip: true });
  return t;
}

/** Textura da bola (mapa equiretangular). design: 0 Elite Pro, 1 Clássica, 2 Noite (laranja) */
export function ballTexture(design = 0) {
  const [c, g] = canvas(512, 256);
  const pal = [['#f5f5f5', '#0b0f19', '#c8ff2e'], ['#ffffff', '#111111', '#111111'], ['#ffb300', '#1a1a1a', '#e53935']][design] || ['#fff', '#111', '#c8ff2e'];
  g.fillStyle = pal[0];
  g.fillRect(0, 0, 512, 256);
  if (design === 1) {
    // gomos pretos estilo clássico
    g.fillStyle = pal[1];
    const pts = [[64, 40], [192, 40], [320, 40], [448, 40], [0, 128], [128, 128], [256, 128], [384, 128], [512, 128], [64, 216], [192, 216], [320, 216], [448, 216]];
    for (const [x, y] of pts) {
      g.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * Math.PI * 2 - Math.PI / 2;
        g.lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 22);
      }
      g.closePath(); g.fill();
    }
  } else {
    // painéis modernos: faixas curvas e triângulos
    for (let i = 0; i < 6; i++) {
      const x = i * 85;
      g.fillStyle = i % 2 ? pal[1] : pal[2];
      g.beginPath();
      g.moveTo(x, 128); g.quadraticCurveTo(x + 40, 60, x + 85, 128); g.quadraticCurveTo(x + 40, 196, x, 128);
      g.fill();
      g.strokeStyle = pal[1]; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x + 20, 0); g.lineTo(x + 60, 256); g.stroke();
    }
    g.fillStyle = pal[1];
    g.fillRect(0, 0, 512, 14); g.fillRect(0, 242, 512, 14);
  }
  // costuras
  g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2;
  for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 32, 256); g.stroke(); }
  return tex(c, { aniso: 4 });
}

/** Mancha circular para sombras falsas e brilhos. */
export function radialTexture(inner = 'rgba(0,0,0,0.55)', outer = 'rgba(0,0,0,0)', size = 64) {
  const [c, g] = canvas(size, size);
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, inner);
  gr.addColorStop(1, outer);
  g.fillStyle = gr;
  g.fillRect(0, 0, size, size);
  return tex(c, { srgb: false });
}

export function glowTexture() {
  const [c, g] = canvas(128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.15, 'rgba(255,255,255,0.75)');
  gr.addColorStop(0.4, 'rgba(255,255,255,0.18)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  return tex(c, { srgb: false });
}

/** Painel de vidro dos camarotes com janelas iluminadas. */
export function boxesTexture(accent = '#c8ff2e') {
  const [c, g] = canvas(256, 32);
  g.fillStyle = '#0a0e16';
  g.fillRect(0, 0, 256, 32);
  for (let i = 0; i < 16; i++) {
    const gr = g.createLinearGradient(0, 0, 0, 32);
    gr.addColorStop(0, 'rgba(255,230,180,0.85)');
    gr.addColorStop(1, 'rgba(255,190,120,0.35)');
    g.fillStyle = gr;
    g.fillRect(i * 16 + 2, 4, 12, 20);
  }
  g.fillStyle = accent;
  g.fillRect(0, 28, 256, 4);
  return tex(c, { repeat: [1, 1] });
}

/** Silhueta de cidade para o horizonte (visível pelas aberturas do estádio). */
export function skylineTexture(night) {
  const [c, g] = canvas(1024, 128);
  const rng = makeRng(31);
  g.clearRect(0, 0, 1024, 128);
  let x = 0;
  while (x < 1024) {
    const w = 18 + rng() * 46, h = 20 + rng() * 96;
    g.fillStyle = night ? '#070a12' : '#8fa3b8';
    g.fillRect(x, 128 - h, w, h);
    if (night) {
      for (let wy = 128 - h + 6; wy < 124; wy += 7) for (let wx = x + 4; wx < x + w - 4; wx += 6) {
        if (rng() < 0.35) { g.fillStyle = rng() < 0.7 ? 'rgba(255,210,140,0.85)' : 'rgba(170,210,255,0.8)'; g.fillRect(wx, wy, 2, 3); }
      }
    } else {
      g.fillStyle = 'rgba(255,255,255,0.18)';
      for (let wy = 128 - h + 6; wy < 124; wy += 8) g.fillRect(x + 3, wy, w - 6, 2);
    }
    x += w + rng() * 8;
  }
  const t = tex(c, { aniso: 2 });
  t.wrapS = THREE.RepeatWrapping;
  return t;
}
