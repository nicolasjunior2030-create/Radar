// Persistência local (localStorage) com proteção contra modo privado/bloqueio.
const PREFIX = 'fe27.';
const mem = {};

export function load(key, fallback = null) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw == null) return mem[key] ?? fallback;
    return JSON.parse(raw);
  } catch (e) {
    return mem[key] ?? fallback;
  }
}

export function save(key, value) {
  mem[key] = value;
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch (e) {
    return false;
  }
}

export function remove(key) {
  delete mem[key];
  try { localStorage.removeItem(PREFIX + key); } catch (e) { /* ignore */ }
}

export function has(key) {
  try { return localStorage.getItem(PREFIX + key) != null || key in mem; } catch (e) { return key in mem; }
}
