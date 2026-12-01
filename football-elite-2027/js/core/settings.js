// Configurações do jogo (persistidas).
import { load, save } from './storage.js';
import { isMobile } from './util.js';

export const DEFAULT_KEYS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  pass: ['KeyJ', 'Numpad1'],          // passe curto / desarme
  shoot: ['KeyK', 'Numpad2'],         // chute / carrinho
  through: ['KeyI', 'Numpad4'],       // lançamento / pressão
  lob: ['KeyL', 'Numpad3'],           // passe longo-cruzamento / marcação
  switch: ['KeyQ', 'Numpad0'],        // trocar jogador
  skill: ['KeyE', 'Numpad5'],         // drible
  finesse: ['KeyO', 'Numpad6'],       // chute colocado
  power: ['Space'],                    // chute forte
  pause: ['Escape', 'KeyP'],
  camera: ['KeyC'],
};

export const ACTION_LABELS = {
  up: 'Mover para cima', down: 'Mover para baixo', left: 'Mover para a esquerda', right: 'Mover para a direita',
  sprint: 'Corrida', pass: 'Passe curto / Desarme', shoot: 'Chute / Carrinho', through: 'Lançamento / Pressão',
  lob: 'Passe longo · Cruzamento / Marcação', switch: 'Trocar jogador', skill: 'Drible',
  finesse: 'Chute colocado', power: 'Chute forte', pause: 'Pausa', camera: 'Trocar câmera',
};

const DEFAULTS = {
  version: 3,
  lang: 'pt',
  quality: 'auto',          // low | medium | high | auto
  resolution: 1.0,           // multiplicador do pixel ratio
  shadows: true,
  crowdDensity: 1.0,
  fpsCounter: false,
  musicVolume: 0.55,
  sfxVolume: 0.8,
  crowdVolume: 0.7,
  commentary: true,
  vibration: true,
  camera: 'broadcast',       // broadcast | side | close | custom
  camHeight: 1.0,
  camDistance: 1.0,
  camFov: 1.0,
  sensitivity: 1.0,
  deadzone: 0.18,
  autoSwitch: true,
  difficulty: 2,             // 0..4
  halfLength: 3,             // minutos reais por tempo
  offside: true,
  showRadar: true,
  showNames: true,
  touchScale: 1.0,
  touchOpacity: 0.85,
  touchLayout: null,         // posições personalizadas dos botões
  keys: DEFAULT_KEYS,
  favoriteTeam: null,
  ball: 0,
};

let current = null;
const listeners = new Set();

export function getSettings() {
  if (!current) {
    const saved = load('settings', {});
    current = { ...DEFAULTS, ...saved, keys: { ...DEFAULT_KEYS, ...(saved.keys || {}) } };
    if (current.quality === 'auto') current.resolvedQuality = isMobile() ? 'low' : 'high';
    else current.resolvedQuality = current.quality;
  }
  return current;
}

export function setSetting(key, value) {
  const s = getSettings();
  s[key] = value;
  if (key === 'quality') s.resolvedQuality = value === 'auto' ? (isMobile() ? 'low' : 'high') : value;
  const { resolvedQuality, ...persist } = s;
  save('settings', persist);
  for (const l of listeners) l(key, value);
}

export function resetSettings() {
  current = null;
  save('settings', {});
  const s = getSettings();
  for (const l of listeners) l('*', null);
  return s;
}

export function onSettingsChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

export const DIFFICULTIES = ['Amador', 'Semiprofissional', 'Profissional', 'Classe Mundial', 'Lendário'];
