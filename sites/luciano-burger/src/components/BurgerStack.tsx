import { normalize } from '../lib/format.ts';

/**
 * Ilustração de lanche montada a partir dos ingredientes oficiais da descrição.
 * Cada produto mostra só o que realmente leva — sem foto de outro lanche.
 */

export type Layer =
  | 'bunTop' | 'tomato' | 'onion' | 'cornPeas' | 'egg' | 'cheese' | 'cheddar' | 'catupiry'
  | 'ham' | 'bacon' | 'calabresa' | 'sausage' | 'chicken' | 'coalho' | 'steak' | 'carneSol'
  | 'patty' | 'bunBottom';

const H: Record<Layer, number> = {
  bunTop: 74, tomato: 14, onion: 16, cornPeas: 12, egg: 20, cheese: 12, cheddar: 14, catupiry: 12,
  ham: 12, bacon: 14, calabresa: 14, sausage: 18, chicken: 18, coalho: 16, steak: 22, carneSol: 18,
  patty: 28, bunBottom: 34,
};

/** Converte a descrição oficial em camadas (de cima para baixo). */
export function layersFromDescription(description: string): Layer[] {
  const d = normalize(description);
  const has = (s: string) => d.includes(s);
  const out: Layer[] = ['bunTop'];
  if (has('tomate')) out.push('tomato');
  if (has('cebola caramelizada')) out.push('onion');
  if (has('milho') || has('ervilha')) out.push('cornPeas');
  if (has('ovo')) out.push('egg');
  if (has('cheddar')) out.push('cheddar');
  const plainCheese = d.replace(/queijo (de )?coalho/g, '').replace(/queijo cheddar/g, '');
  if (/queijo/.test(plainCheese)) out.push('cheese');
  if (has('catupiry')) out.push('catupiry');
  if (has('presunto')) out.push('ham');
  if (has('bacon')) out.push('bacon');
  if (has('calabresa')) out.push('calabresa');
  if (has('salsicha')) out.push('sausage');
  if (has('frango')) out.push('chicken');
  if (has('coalho')) out.push('coalho');
  if (has('file mignon')) out.push('steak');
  if (has('carne de sol')) out.push('carneSol');
  if (has('hamburguer')) {
    out.push('patty');
    if (has('duplo')) out.push('patty');
  }
  if (has('2 salsichas')) out.splice(out.indexOf('sausage') + 1, 0, 'sausage');
  out.push('bunBottom');
  return out;
}

const X = 80;
const W = 240;

function Shape({ layer, y }: { layer: Layer; y: number }) {
  switch (layer) {
    case 'bunTop':
      return (
        <g>
          <path d={`M${X + 4} ${y + 74}c0-44 52-74 116-74s116 30 116 74z`} fill="url(#bs-bun)" />
          <path d={`M${X + 30} ${y + 46}c18-26 52-36 90-36`} stroke="#fff" strokeOpacity=".2" strokeWidth="8" fill="none" strokeLinecap="round" />
          {[[150, 24], [180, 16], [212, 18], [244, 26], [270, 42], [166, 44], [202, 38], [236, 46], [126, 52]].map(([sx, sy], i) => (
            <ellipse key={i} cx={sx} cy={y + sy} rx="4.5" ry="2.3" fill="#fde9c4" transform={`rotate(${i * 23} ${sx} ${y + sy})`} />
          ))}
        </g>
      );
    case 'tomato':
      return (
        <g>
          <rect x={X + 10} y={y} width={W - 20} height="14" rx="7" fill="#d6352a" />
          <rect x={X + 20} y={y + 3} width={W - 40} height="4" rx="2" fill="#ff7a5c" opacity=".6" />
        </g>
      );
    case 'onion':
      return <path d={`M${X + 4} ${y + 4}c20-6 30 6 50 0s30 8 50 2 30 6 50 0 30 6 50 0 26 2 30 4v8c-30 8-70 4-115 4s-90 2-115-4z`} fill="#7a3510" />;
    case 'cornPeas':
      return (
        <g>
          <rect x={X + 8} y={y + 2} width={W - 16} height="9" rx="4.5" fill="#3a2a12" />
          {Array.from({ length: 22 }, (_, i) => (
            <circle key={i} cx={X + 18 + i * 9.8} cy={y + 5 + (i % 2) * 3} r="3.6" fill={i % 3 === 0 ? '#5fae3a' : '#f5c443'} />
          ))}
        </g>
      );
    case 'egg':
      return (
        <g>
          <path d={`M${X + 6} ${y + 10}c10-12 40-10 70-8s70-6 100-4 50 4 58 12c-8 10-60 10-114 10s-110 0-114-10z`} fill="#fbf6ea" />
          <ellipse cx={X + W / 2 + 14} cy={y + 9} rx="22" ry="8" fill="#f6a91a" />
          <ellipse cx={X + W / 2 + 8} cy={y + 6} rx="7" ry="2.5" fill="#fff" opacity=".5" />
        </g>
      );
    case 'cheese':
      return <path d={`M${X - 2} ${y}h${W + 4}l-14 12-12-6-12 9-14-7-12 9-14-7-12 9-14-7-12 9-14-7-12 9-14-7-12 9-14-7-12 9-12-6z`} fill="#f7d56b" />;
    case 'cheddar':
      return <path d={`M${X - 4} ${y}h${W + 8}l-14 14-14-8-12 12-16-9-12 12-16-9-12 12-16-9-12 12-16-9-12 12-16-9-12 12-14-8z`} fill="#f2a516" />;
    case 'catupiry':
      return <path d={`M${X + 6} ${y + 6}c16-8 30 4 46-2s30 6 46 0 30 6 46 0 30 6 46 0 20 0 22 4c-10 8-50 8-104 8s-100 0-102-10z`} fill="#fffaf0" />;
    case 'ham':
      return <path d={`M${X} ${y + 2}c26-6 40 8 60 2s40 8 60 2 40 8 60 2 40 6 60 0v8c-20 6-40-8-60-2s-40-8-60-2-40-8-60-2-40-6-60 2z`} fill="#f09aa0" />;
    case 'bacon':
      return (
        <g>
          <path d={`M${X} ${y + 4}c24-9 36 9 60 0s36 9 60 0 36 9 60 0 36 9 60 0v10c-24 9-36-9-60 0s-36-9-60 0-36-9-60 0-36-9-60 0z`} fill="#b5442b" />
          <path d={`M${X} ${y + 9}c24-9 36 9 60 0s36 9 60 0 36 9 60 0 36 9 60 0`} stroke="#f3c1a1" strokeWidth="2.5" fill="none" />
        </g>
      );
    case 'calabresa':
      return (
        <g>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i}>
              <ellipse cx={X + 22 + i * 39} cy={y + 7} rx="20" ry="7" fill="#9e2a1c" />
              <ellipse cx={X + 22 + i * 39} cy={y + 6} rx="15" ry="4.5" fill="#d0533f" />
            </g>
          ))}
        </g>
      );
    case 'sausage':
      return (
        <g>
          <rect x={X + 2} y={y + 1} width={W - 4} height="16" rx="8" fill="#b4532f" />
          <rect x={X + 14} y={y + 4} width={W - 28} height="4" rx="2" fill="#e0895c" opacity=".7" />
        </g>
      );
    case 'chicken':
      return (
        <g>
          <rect x={X + 6} y={y + 2} width={W - 12} height="15" rx="7" fill="#e3b77a" />
          {Array.from({ length: 16 }, (_, i) => (
            <path key={i} d={`M${X + 14 + i * 14} ${y + 4 + (i % 3) * 3}l10 ${i % 2 ? 4 : -2}`} stroke="#c48d4d" strokeWidth="2.5" strokeLinecap="round" />
          ))}
        </g>
      );
    case 'coalho':
      return (
        <g>
          <rect x={X + 8} y={y + 1} width={W - 16} height="14" rx="5" fill="#f4ecd8" />
          <rect x={X + 8} y={y + 9} width={W - 16} height="6" rx="3" fill="#d9a55a" opacity=".55" />
          {Array.from({ length: 9 }, (_, i) => (
            <path key={i} d={`M${X + 22 + i * 24} ${y + 3}q6 -6 12 0`} stroke="#b38bd6" strokeWidth="2.5" fill="none" />
          ))}
        </g>
      );
    case 'steak':
      return (
        <g>
          <path d={`M${X + 2} ${y + 4}c30-6 70-4 118 0s88 4 118-2v18c-30 6-70 4-118 0s-88-4-118 2z`} fill="url(#bs-meat)" />
          {[40, 80, 120, 160, 200].map((dx) => (
            <path key={dx} d={`M${X + dx} ${y + 6}l14 10`} stroke="#1f0b03" strokeWidth="3" strokeLinecap="round" />
          ))}
        </g>
      );
    case 'carneSol':
      return (
        <g>
          {Array.from({ length: 8 }, (_, i) => (
            <rect key={i} x={X + 6 + i * 29} y={y + 2 + (i % 2) * 3} width="30" height="13" rx="5" fill={i % 2 ? '#7a3a1c' : '#5a2a12'} transform={`rotate(${i % 2 ? 6 : -6} ${X + 21 + i * 29} ${y + 9})`} />
          ))}
        </g>
      );
    case 'patty':
      return (
        <g>
          <rect x={X} y={y} width={W} height="28" rx="13" fill="url(#bs-meat)" />
          {[24, 56, 92, 128, 164, 200].map((dx, i) => (
            <circle key={dx} cx={X + dx} cy={y + 10 + (i % 3) * 4} r="2.6" fill="#1f0b03" opacity=".7" />
          ))}
        </g>
      );
    case 'bunBottom':
      return <path d={`M${X + 6} ${y}h${W - 12}c0 22-26 34-${(W - 12) / 2} 34s-${(W - 12) / 2}-12-${(W - 12) / 2}-34z`} fill="url(#bs-bun2)" />;
  }
}

interface Props {
  layers: Layer[];
  /** espaço entre camadas (px no viewBox); negativo = mais compacto */
  gap?: number;
  className?: string;
  title?: string;
  glow?: boolean;
}

export function BurgerStack({ layers, gap = -2, className = '', title, glow = true }: Props) {
  let y = 10;
  const placed = layers.map((l) => {
    const item = { l, y };
    y += H[l] + gap;
    return item;
  });
  const total = y + 24;
  return (
    <svg viewBox={`0 0 400 ${total}`} className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <linearGradient id="bs-bun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#eaa553" />
          <stop offset="1" stopColor="#a4521b" />
        </linearGradient>
        <linearGradient id="bs-bun2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d98a3c" />
          <stop offset="1" stopColor="#8f4514" />
        </linearGradient>
        <linearGradient id="bs-meat" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#71391b" />
          <stop offset="1" stopColor="#331607" />
        </linearGradient>
        <radialGradient id="bs-glow" cx="50%" cy="55%" r="55%">
          <stop offset="0" stopColor="#f26a1b" stopOpacity=".32" />
          <stop offset="1" stopColor="#f26a1b" stopOpacity="0" />
        </radialGradient>
      </defs>
      {glow && <ellipse cx="200" cy={total / 2} rx="200" ry={total / 2} fill="url(#bs-glow)" />}
      <ellipse cx="200" cy={total - 12} rx="130" ry="9" fill="#000" opacity=".5" />
      {placed.map(({ l, y: ly }, i) => (
        <Shape key={i} layer={l} y={ly} />
      ))}
    </svg>
  );
}
