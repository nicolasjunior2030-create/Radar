// Escudos e camisas em SVG gerados a partir dos dados (todos originais/fictícios).
import { luminance } from '../core/util.js';

const ICONS = {
  star: 'M50 22 L57 41 L77 41 L61 53 L67 72 L50 60 L33 72 L39 53 L23 41 L43 41 Z',
  phoenix: 'M50 26 C58 36 72 34 80 28 C76 42 66 48 58 50 C66 54 70 62 70 72 C62 66 56 62 50 62 C44 62 38 66 30 72 C30 62 34 54 42 50 C34 48 24 42 20 28 C28 34 42 36 50 26 Z',
  leaf: 'M50 22 C70 32 74 56 50 78 C26 56 30 32 50 22 Z M50 30 L50 74',
  crown: 'M24 66 L28 36 L40 50 L50 30 L60 50 L72 36 L76 66 Z M26 70 L74 70 L74 76 L26 76 Z',
  mountain: 'M18 72 L40 36 L50 50 L60 34 L82 72 Z M54 42 L60 34 L66 44 Z',
  anchor: 'M47 24 h6 v8 h8 v6 h-8 v26 c8 -1 14 -6 16 -12 l6 3 c-3 10 -13 18 -25 18 c-12 0 -22 -8 -25 -18 l6 -3 c2 6 8 11 16 12 v-26 h-8 v-6 h8 Z',
  bolt: 'M56 20 L30 54 L48 54 L42 80 L70 42 L52 42 Z',
  lion: 'M50.0 16.0 L56.7 24.9 L67.0 20.6 L68.4 31.6 L79.4 33.0 L75.1 43.3 L84.0 50.0 L75.1 56.7 L79.4 67.0 L68.4 68.4 L67.0 79.4 L56.7 75.1 L50.0 84.0 L43.3 75.1 L33.0 79.4 L31.6 68.4 L20.6 67.0 L24.9 56.7 L16.0 50.0 L24.9 43.3 L20.6 33.0 L31.6 31.6 L33.0 20.6 L43.3 24.9 Z M50 32 C61 32 68 40 68 50 C68 62 59 70 50 70 C41 70 32 62 32 50 C32 40 39 32 50 32 Z M41 46 L46 44 L46 48 Z M59 46 L54 44 L54 48 Z M45 55 L55 55 L50 62 Z',
  tree: 'M50 20 L72 50 L60 50 L74 66 L54 66 L54 78 L46 78 L46 66 L26 66 L40 50 L28 50 Z',
  bird: 'M20 50 C34 36 46 40 50 48 C54 40 66 36 80 50 C68 46 60 50 54 60 L50 72 L46 60 C40 50 32 46 20 50 Z',
  wolf: 'M30 24 L42 40 L58 40 L70 24 L72 52 L60 72 L50 78 L40 72 L28 52 Z',
  wave: 'M18 56 C28 44 38 44 48 56 C58 68 68 68 82 52 L82 66 C68 80 58 80 48 68 C38 56 28 56 18 68 Z M18 40 C28 28 38 28 48 40 C58 52 68 52 82 36 L82 46 C68 60 58 60 48 50 C38 40 28 40 18 50 Z',
  sun: 'M50 36 a14 14 0 1 0 0.1 0 Z M50 18 L54 30 L46 30 Z M50 82 L46 70 L54 70 Z M18 50 L30 46 L30 54 Z M82 50 L70 54 L70 46 Z M27 27 L38 33 L33 38 Z M73 73 L62 67 L67 62 Z M73 27 L67 38 L62 33 Z M27 73 L33 62 L38 67 Z',
  tower: 'M36 78 L38 40 L34 40 L34 28 L40 28 L40 34 L46 34 L46 28 L54 28 L54 34 L60 34 L60 28 L66 28 L66 40 L62 40 L64 78 Z M46 78 L46 62 Q50 56 54 62 L54 78 Z',
};

const SHAPES = [
  'M10 8 H90 V48 C90 72 72 88 50 96 C28 88 10 72 10 48 Z',
  'M50 4 A46 46 0 1 1 49.9 4 Z',
  'M50 2 L96 50 L50 98 L4 50 Z',
  'M14 16 L30 4 L50 14 L70 4 L86 16 V52 C86 74 70 88 50 96 C30 88 14 74 14 52 Z',
  'M50 3 L91 26 V74 L50 97 L9 74 V26 Z',
];

export function crestSVG(club, size = 64) {
  const c = club.crest || { shape: 0, icon: 'star', c1: '#333', c2: '#fff' };
  const c1 = c.c1, c2 = c.c2;
  const ink = luminance(c1) > 0.6 ? '#111111' : c2;
  const shape = SHAPES[c.shape % SHAPES.length];
  const icon = ICONS[c.icon] || ICONS.star;
  const abbr = (club.short || club.id || '').slice(0, 3);
  const id = 'g' + Math.random().toString(36).slice(2, 8);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100" aria-label="${club.name}">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.35"/><stop offset="0.55" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
    <clipPath id="${id}c"><path d="${shape}"/></clipPath></defs>
    <path d="${shape}" fill="${c1}" stroke="${c2}" stroke-width="5"/>
    <g clip-path="url(#${id}c)"><rect x="0" y="70" width="100" height="30" fill="${c2}" opacity="0.9"/></g>
    <g transform="translate(50 46) scale(0.62) translate(-50 -50)"><path d="${icon}" fill="${ink}" fill-rule="evenodd" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round"/></g>
    <text x="50" y="91" text-anchor="middle" font-family="Barlow Condensed, Arial Narrow, sans-serif" font-weight="800" font-size="17" fill="${luminance(c2) > 0.6 ? '#111' : '#fff'}">${abbr}</text>
    <path d="${shape}" fill="url(#${id})"/>
  </svg>`;
}

/** Camisa (vista frontal) com padrão do uniforme. */
export function kitSVG(kit, size = 80, number = null) {
  const id = 'k' + Math.random().toString(36).slice(2, 8);
  const p = kit.pattern || 0;
  let pat = '';
  const c2 = kit.shirt2;
  if (p === 1) for (let x = 14; x < 90; x += 12) pat += `<rect x="${x}" y="0" width="6" height="100" fill="${c2}"/>`;
  if (p === 2) for (let y = 20; y < 100; y += 14) pat += `<rect x="0" y="${y}" width="100" height="7" fill="${c2}"/>`;
  if (p === 3) pat = `<rect x="50" y="0" width="50" height="100" fill="${c2}"/>`;
  if (p === 4) pat = `<polygon points="20,0 36,0 86,100 70,100" fill="${c2}"/>`;
  if (p === 5) pat = `<rect x="0" y="0" width="24" height="100" fill="${c2}"/><rect x="76" y="0" width="24" height="100" fill="${c2}"/>`;
  if (p === 6) for (let x = 12; x < 90; x += 7) pat += `<rect x="${x}" y="0" width="1.6" height="100" fill="${c2}"/>`;
  if (p === 7) for (let x = 0; x < 100; x += 12) for (let y = 0; y < 100; y += 12) if (((x + y) / 12) % 2 === 0) pat += `<rect x="${x}" y="${y}" width="12" height="12" fill="${c2}"/>`;
  const shirt = 'M30 10 L40 6 Q50 14 60 6 L70 10 L92 26 L82 42 L72 36 L72 92 L28 92 L28 36 L18 42 L8 26 Z';
  const ink = luminance(kit.shirt) > 0.6 ? '#111' : '#fff';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
    <defs><clipPath id="${id}"><path d="${shirt}"/></clipPath>
    <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.25"/><stop offset="1" stop-color="#000" stop-opacity="0.25"/></linearGradient></defs>
    <path d="${shirt}" fill="${kit.shirt}"/>
    <g clip-path="url(#${id})">${pat}<path d="M40 6 Q50 14 60 6 L58 4 Q50 10 42 4 Z" fill="${c2}"/></g>
    <path d="${shirt}" fill="url(#${id}s)" stroke="rgba(0,0,0,0.35)" stroke-width="1.5"/>
    ${number != null ? `<text x="50" y="66" text-anchor="middle" font-family="Barlow Condensed, Arial Narrow, sans-serif" font-weight="800" font-style="italic" font-size="30" fill="${ink}">${number}</text>` : ''}
    <rect x="30" y="93" width="40" height="5" rx="1" fill="${kit.shorts}" stroke="rgba(0,0,0,0.3)"/>
  </svg>`;
}

export function flagSVG(colors, w = 24, h = 16) {
  const [a, b, c] = colors;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 3 2"><rect width="1" height="2" fill="${a}"/><rect x="1" width="1" height="2" fill="${b}"/><rect x="2" width="1" height="2" fill="${c}"/></svg>`;
}
