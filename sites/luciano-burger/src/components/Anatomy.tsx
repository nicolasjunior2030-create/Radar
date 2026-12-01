import { useEffect, useRef, useState } from 'react';
import type { Product } from '../types.ts';
import { Reveal } from './Reveal.tsx';

/** Camadas do X-Gourmet com os ingredientes oficiais (de cima para baixo). */
const LAYERS = [
  { id: 'top', label: 'Pão', side: 'L', y: 40, h: 92 },
  { id: 'tomato', label: 'Tomate', side: 'R', y: 150, h: 22 },
  { id: 'onion', label: 'Cebola caramelizada', sub: 'no molho barbecue', side: 'L', y: 192, h: 26 },
  { id: 'bacon', label: 'Bacon em fatias', side: 'R', y: 236, h: 24 },
  { id: 'cheddar', label: 'Queijo cheddar', side: 'L', y: 278, h: 22 },
  { id: 'patty1', label: 'Hambúrguer caseiro', side: 'R', y: 316, h: 40 },
  { id: 'patty2', label: 'Hambúrguer caseiro', sub: 'duplo', side: 'L', y: 374, h: 40 },
  { id: 'bottom', label: 'Pão', side: 'R', y: 432, h: 46 },
] as { id: 'top' | 'tomato' | 'onion' | 'bacon' | 'cheddar' | 'patty1' | 'patty2' | 'bottom'; label: string; sub?: string; side: 'L' | 'R'; y: number; h: number }[];

const CENTER = 260;

function Shape({ id }: { id: (typeof LAYERS)[number]['id'] }) {
  switch (id) {
    case 'top':
      return (
        <g>
          <path d="M270 132c0-58 58-92 130-92s130 34 130 92z" fill="url(#a-bun)" />
          <path d="M290 100c20-36 62-50 110-50" stroke="#fff" strokeOpacity=".18" strokeWidth="8" fill="none" strokeLinecap="round" />
          {[[340, 80], [372, 64], [410, 60], [446, 70], [478, 88], [360, 104], [400, 92], [440, 100], [320, 112]].map(([x, y], i) => (
            <ellipse key={i} cx={x} cy={y} rx="5" ry="2.6" fill="#fde9c4" transform={`rotate(${i * 23} ${x} ${y})`} />
          ))}
        </g>
      );
    case 'tomato':
      return (
        <g>
          <rect x="282" y="150" width="236" height="22" rx="11" fill="#d6352a" />
          <rect x="292" y="154" width="216" height="6" rx="3" fill="#ff7a5c" opacity=".6" />
        </g>
      );
    case 'onion':
      return <path d="M276 196c20-8 34 8 54 0s34 10 54 2 34 8 54 0 34 8 54 0 22 4 24 6v12c-24 10-60 6-120 6s-100 2-120-6z" fill="#7a3510" />;
    case 'bacon':
      return (
        <g>
          <path d="M270 240c26-10 40 10 66 0s40 10 66 0 40 10 66 0 40 10 62 0v16c-22 10-36-10-62 0s-40-10-66 0-40-10-66 0-40-10-66 0z" fill="#b5442b" />
          <path d="M270 248c26-10 40 10 66 0s40 10 66 0 40 10 66 0 40 10 62 0" stroke="#f3c1a1" strokeWidth="3" fill="none" />
        </g>
      );
    case 'cheddar':
      return <path d="M268 278h264l-14 22-16-10-14 16-18-12-14 16-18-12-14 16-18-12-14 16-18-12-14 16-18-12-14 14-18-10-14 12z" fill="#f2a516" />;
    case 'patty1':
    case 'patty2': {
      const y = id === 'patty1' ? 316 : 374;
      return (
        <g>
          <rect x="268" y={y} width="264" height="40" rx="18" fill="url(#a-meat)" />
          {[300, 340, 380, 420, 460, 500].map((x) => (
            <circle key={x} cx={x} cy={y + 14 + (x % 3) * 4} r="3" fill="#2a1006" opacity=".7" />
          ))}
        </g>
      );
    }
    case 'bottom':
      return <path d="M272 432h256c0 30-30 46-128 46s-128-16-128-46z" fill="url(#a-bun)" />;
  }
}

export function Anatomy({ product, onSelect }: { product?: Product; onSelect: (p: Product) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return setOpen(true);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setOpen(true), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section className="relative overflow-hidden border-y border-white/[.05] bg-ink-900 py-20 sm:py-28" aria-labelledby="anatomia-title">
      <div className="absolute left-1/2 top-1/2 -z-0 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-flame-500/10 blur-[120px]" />
      <div className="container-x relative">
        <Reveal className="text-center">
          <span className="eyebrow">Por dentro do lanche</span>
          <h2 id="anatomia-title" className="section-title mt-4">
            X-<span className="text-flame-500">Gourmet</span>
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-zinc-400">Camada por camada, exatamente como está no cardápio.</p>
        </Reveal>

        <div ref={ref} className={`mx-auto mt-6 max-w-4xl ${open ? '' : 'collapsed'}`}>
          <svg viewBox="0 0 800 520" className="w-full" role="img" aria-label="Ingredientes do X-Gourmet em camadas">
            <defs>
              <linearGradient id="a-bun" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#e9a052" />
                <stop offset="1" stopColor="#a4521b" />
              </linearGradient>
              <linearGradient id="a-meat" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#71391b" />
                <stop offset="1" stopColor="#331607" />
              </linearGradient>
            </defs>
            <ellipse cx="400" cy="498" rx="170" ry="12" fill="#000" opacity=".5" />
            {LAYERS.map((l) => {
              const mid = l.y + l.h / 2;
              const dy = open ? 0 : (CENTER - mid) * 0.72;
              const lx = l.side === 'L' ? 250 : 550;
              const tx = l.side === 'L' ? 236 : 564;
              const anchor = l.side === 'L' ? 'end' : 'start';
              return (
                <g key={l.id}>
                  <g className="layer" style={{ transform: `translateY(${dy}px)` }}>
                    <Shape id={l.id} />
                  </g>
                  <g className="anat-label hidden sm:inline">
                    <line x1={lx} y1={mid} x2={l.side === 'L' ? 70 : 730} y2={mid} stroke="#fff" strokeOpacity=".35" strokeWidth="1.2" />
                    <circle cx={lx} cy={mid} r="5" fill="#111113" stroke="#f26a1b" strokeWidth="2" />
                    <text x={tx} y={mid - 9} textAnchor={anchor} fill="#fff" fontFamily="Bebas Neue, Impact, sans-serif" fontSize="22" letterSpacing="1">
                      {l.label}
                    </text>
                    {l.sub && (
                      <text x={tx} y={mid + 18} textAnchor={anchor} fill="#a1a1aa" fontFamily="Manrope, sans-serif" fontSize="13">
                        {l.sub}
                      </text>
                    )}
                  </g>
                </g>
              );
            })}
          </svg>

          {/* Lista de ingredientes para telas pequenas */}
          <ul className="mt-4 grid grid-cols-2 gap-2 sm:hidden">
            {['Hambúrguer caseiro duplo', 'Queijo cheddar', 'Bacon em fatias', 'Cebola caramelizada no barbecue', 'Tomate'].map((t) => (
              <li key={t} className="flex items-center gap-2 rounded-2xl border border-white/[.07] bg-ink-850 px-3 py-2.5 text-[13px] font-semibold text-zinc-200">
                <span className="h-2 w-2 shrink-0 rounded-full bg-flame-500" /> {t}
              </li>
            ))}
          </ul>
        </div>

        {product && (
          <Reveal className="mt-10 flex justify-center">
            <button onClick={() => onSelect(product)} className="btn-primary text-base">
              Quero um X-Gourmet
            </button>
          </Reveal>
        )}
      </div>
    </section>
  );
}
