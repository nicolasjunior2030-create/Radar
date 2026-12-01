import type { ArtKind } from '../types.ts';

/**
 * Ilustrações vetoriais para itens sem fotografia (bebidas, porções, filés...).
 * Leves, nítidas em qualquer tela e coerentes com a paleta do site.
 */
export function ProductArt({ kind, className = '' }: { kind: ArtKind; className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-hidden="true">
      <defs>
        <radialGradient id={`glow-${kind}`} cx="50%" cy="60%" r="55%">
          <stop offset="0%" stopColor="#f26a1b" stopOpacity=".35" />
          <stop offset="100%" stopColor="#f26a1b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="bun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e3913f" />
          <stop offset="1" stopColor="#a8541c" />
        </linearGradient>
        <linearGradient id="meat" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6b3418" />
          <stop offset="1" stopColor="#3a1a0b" />
        </linearGradient>
        <linearGradient id="glass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity=".18" />
          <stop offset=".5" stopColor="#ffffff" stopOpacity=".05" />
          <stop offset="1" stopColor="#ffffff" stopOpacity=".14" />
        </linearGradient>
        <linearGradient id="orange" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffb347" />
          <stop offset="1" stopColor="#f2780c" />
        </linearGradient>
        <linearGradient id="can" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7a0f0a" />
          <stop offset=".45" stopColor="#e63323" />
          <stop offset="1" stopColor="#6d0c08" />
        </linearGradient>
        <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8a5a12" />
          <stop offset=".45" stopColor="#f0b545" />
          <stop offset="1" stopColor="#7a4d0c" />
        </linearGradient>
      </defs>
      <circle cx="100" cy="112" r="92" fill={`url(#glow-${kind})`} />
      <ellipse cx="100" cy="172" rx="62" ry="8" fill="#000" opacity=".45" />
      {ART[kind]}
    </svg>
  );
}

const Bun = ({ y = 0 }: { y?: number }) => (
  <g transform={`translate(0 ${y})`}>
    <path d="M42 92c0-30 26-48 58-48s58 18 58 48z" fill="url(#bun)" />
    {[70, 88, 104, 120, 134, 96, 112].map((x, i) => (
      <ellipse key={i} cx={x} cy={i > 4 ? 60 : 72 - (i % 2) * 6} rx="3" ry="1.6" fill="#fde9c4" opacity=".9" />
    ))}
  </g>
);

const ART: Record<ArtKind, JSX.Element> = {
  burger: (
    <g>
      <Bun />
      <path d="M38 98c10 8 22-2 31 6s22-6 31 2 22-6 31 0 20-2 31-8v6H38z" fill="#5fae3a" />
      <rect x="42" y="104" width="116" height="10" rx="3" fill="#e2492f" />
      <path d="M40 116h120l-8 10-10-7-10 9-12-8-10 9-12-8-10 9-12-8-10 9-12-8-10 8z" fill="#f2b632" />
      <rect x="40" y="124" width="120" height="20" rx="9" fill="url(#meat)" />
      <path d="M44 148h112c0 12-14 18-56 18s-56-6-56-18z" fill="url(#bun)" />
    </g>
  ),
  sandwich: (
    <g>
      <path d="M30 110c0-22 30-36 70-36s70 14 70 36z" fill="url(#bun)" />
      <path d="M28 112c14 8 26-4 40 4s26-6 40 2 26-6 40 0 20-2 24-6v8H28z" fill="#5fae3a" />
      <rect x="30" y="118" width="140" height="10" rx="4" fill="#f3e2c7" />
      <path d="M32 128h136l-10 10-12-6-10 8-14-6-12 8-12-6-14 8-12-6-12 8-12-8z" fill="#f2b632" />
      <rect x="32" y="136" width="136" height="12" rx="5" fill="#e9a36b" />
      <path d="M32 150h136c0 10-18 16-68 16s-68-6-68-16z" fill="url(#bun)" />
    </g>
  ),
  steak: (
    <g>
      <path d="M30 108c0-20 30-34 70-34s70 14 70 34z" fill="url(#bun)" />
      <path d="M28 110c14 8 26-4 40 4s26-6 40 2 26-6 40 0 20-2 24-6v8H28z" fill="#5fae3a" />
      <path d="M34 118c20-6 50-4 66 0s48 6 66-2v18c-20 8-46 4-66 0s-46-6-66 2z" fill="url(#meat)" />
      <path d="M50 124l14 6M80 122l14 6M110 124l14 6M140 122l14 6" stroke="#2a1006" strokeWidth="3" strokeLinecap="round" />
      <path d="M34 138h132l-10 9-12-6-10 7-14-6-12 7-12-6-14 7-12-6-12 7-12-7z" fill="#f2b632" />
      <path d="M32 148h136c0 10-18 16-68 16s-68-6-68-16z" fill="url(#bun)" />
    </g>
  ),
  toast: (
    <g>
      <path d="M40 140l60-60 60 60z" fill="#d88a3d" />
      <path d="M48 140l52-52 52 52z" fill="#f1c27d" />
      <path d="M44 140h112v10H44z" fill="#a8541c" />
      <path d="M52 136c8-10 18 4 26-6s16 6 24-4 18 6 26-4 14 4 20 8" stroke="#ffd447" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M52 156l58-14 52 14z" fill="#c9783a" opacity=".8" />
    </g>
  ),
  fries: (
    <g>
      {[64, 76, 88, 100, 112, 124, 136].map((x, i) => (
        <rect key={x} x={x} y={44 + (i % 3) * 10} width="10" height="70" rx="3" fill={i % 2 ? '#f5c443' : '#ffd866'} transform={`rotate(${(i - 3) * 4} ${x} 120)`} />
      ))}
      <path d="M52 96h96l-10 72H62z" fill="#e63323" />
      <path d="M52 96h96l-2 14H54z" fill="#c4231a" />
      <circle cx="100" cy="136" r="16" fill="none" stroke="#fff" strokeWidth="4" opacity=".9" />
      <text x="100" y="142" textAnchor="middle" fontFamily="Impact, sans-serif" fontSize="16" fill="#fff">LB</text>
    </g>
  ),
  plate: (
    <g>
      <ellipse cx="100" cy="132" rx="78" ry="30" fill="#2b2b30" />
      <ellipse cx="100" cy="128" rx="66" ry="24" fill="#3a3a41" />
      <path d="M58 126c10-14 40-20 56-12s14 22-8 26-56 2-48-14z" fill="url(#meat)" />
      <path d="M72 120l10 6M92 116l10 6" stroke="#2a1006" strokeWidth="3" strokeLinecap="round" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={112 + i * 7} y={106 + (i % 2) * 6} width="7" height="34" rx="2" fill={i % 2 ? '#f5c443' : '#ffd866'} transform={`rotate(${25 + i * 6} ${116 + i * 7} 126)`} />
      ))}
    </g>
  ),
  can: (
    <g>
      <rect x="66" y="50" width="68" height="116" rx="12" fill="url(#can)" />
      <rect x="70" y="44" width="60" height="10" rx="5" fill="#c9c9cf" />
      <rect x="70" y="160" width="60" height="8" rx="4" fill="#9a9aa2" />
      <path d="M66 96c22 10 46-10 68 0v22c-22-10-46 10-68 0z" fill="#fff" opacity=".9" />
      <rect x="76" y="58" width="6" height="96" rx="3" fill="#fff" opacity=".25" />
    </g>
  ),
  bottle: (
    <g>
      <path d="M90 34h20v16c0 8 18 16 18 34v74c0 8-6 12-14 12H86c-8 0-14-4-14-12V84c0-18 18-26 18-34z" fill="#2a0d0a" />
      <path d="M90 34h20v16c0 8 18 16 18 34v74c0 8-6 12-14 12H86c-8 0-14-4-14-12V84c0-18 18-26 18-34z" fill="url(#glass)" />
      <rect x="88" y="26" width="24" height="10" rx="3" fill="#e63323" />
      <rect x="72" y="104" width="56" height="30" fill="#e63323" />
      <path d="M78 119h44" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <rect x="80" y="60" width="5" height="96" rx="2.5" fill="#fff" opacity=".22" />
    </g>
  ),
  juice: (
    <g>
      <path d="M64 56h72l-8 110H72z" fill="url(#orange)" />
      <path d="M64 56h72l-8 110H72z" fill="url(#glass)" />
      <path d="M64 56h72l-1 10H65z" fill="#fff" opacity=".35" />
      <rect x="112" y="30" width="6" height="60" rx="3" fill="#fff" transform="rotate(14 115 60)" />
      <circle cx="142" cy="62" r="20" fill="#ffa62b" />
      <circle cx="142" cy="62" r="15" fill="#ffc35a" />
      <path d="M142 47v30M127 62h30M131 51l22 22M153 51l-22 22" stroke="#ffa62b" strokeWidth="2" />
    </g>
  ),
  water: (
    <g>
      <path d="M90 32h20v14c0 6 16 14 16 30v80c0 8-6 12-14 12H88c-8 0-14-4-14-12V76c0-16 16-24 16-30z" fill="#8fd3ff" opacity=".35" />
      <path d="M90 32h20v14c0 6 16 14 16 30v80c0 8-6 12-14 12H88c-8 0-14-4-14-12V76c0-16 16-24 16-30z" fill="url(#glass)" stroke="#bfe6ff" strokeOpacity=".5" />
      <rect x="88" y="24" width="24" height="10" rx="3" fill="#3aa0e8" />
      <rect x="74" y="100" width="52" height="28" fill="#3aa0e8" opacity=".85" />
      <path d="M100 106c-5 7-7 10-7 13a7 7 0 0014 0c0-3-2-6-7-13z" fill="#fff" />
    </g>
  ),
  beer: (
    <g>
      <rect x="66" y="50" width="68" height="116" rx="12" fill="url(#gold)" />
      <rect x="70" y="44" width="60" height="10" rx="5" fill="#c9c9cf" />
      <rect x="70" y="160" width="60" height="8" rx="4" fill="#9a9aa2" />
      <rect x="66" y="92" width="68" height="34" fill="#111113" />
      <text x="100" y="115" textAnchor="middle" fontFamily="Impact, sans-serif" fontSize="16" fill="#f0b545">+18</text>
      <rect x="76" y="58" width="6" height="96" rx="3" fill="#fff" opacity=".25" />
    </g>
  ),
  extra: (
    <g>
      <circle cx="100" cy="112" r="48" fill="#1c1c1f" stroke="#f26a1b" strokeWidth="4" />
      <path d="M100 88v48M76 112h48" stroke="#f26a1b" strokeWidth="10" strokeLinecap="round" />
    </g>
  ),
};
