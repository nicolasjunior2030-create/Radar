import { ArrowRight, MessageCircle } from 'lucide-react';
import { SITE } from '../config/site.ts';
import { CATEGORIES } from '../data/menu.ts';
import type { Product } from '../types.ts';
import { openWhatsappGreeting } from './whatsappActions.ts';

const BOARD_IDS = ['x-gourmet', 'x-tudo', 'nordestino-de-sol', 'file-shop'];

export function Hero({ products, onSelect }: { products: Product[]; onSelect: (p: Product) => void }) {
  const board = BOARD_IDS.map((id) => products.find((p) => p.id === id)).filter((p): p is Product => !!p);

  return (
    <section id="inicio" className="relative pt-16">
      <div className="container-x grid gap-10 pb-14 pt-10 sm:pt-16 lg:grid-cols-[1.15fr_.85fr] lg:gap-14 lg:pb-20 lg:pt-20">
        {/* Texto */}
        <div className="flex flex-col justify-between">
          <div>
            <p className="label">Hamburgueria · Pedidos pelo WhatsApp</p>
            <h1 className="display mt-6 text-[clamp(76px,17vw,188px)] text-paper">
              Luciano
              <br />
              <span className="text-mustard">Burger</span>
            </h1>
            <p className="mt-8 max-w-[34ch] text-lg leading-relaxed text-paper-dim sm:text-xl">
              Hambúrgueres, sanduíches, filés e porções. Escolha no cardápio, personalize e envie o pedido direto para o nosso WhatsApp.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <a href="#cardapio" className="btn-mustard">
                Ver cardápio <ArrowRight className="h-4 w-4" />
              </a>
              <button onClick={openWhatsappGreeting} className="btn-line">
                <MessageCircle className="h-4 w-4" /> {SITE.whatsappDisplay}
              </button>
            </div>
          </div>
        </div>

        {/* Quadro de destaques (bloco mostarda, inspirado na referência) */}
        <aside className="relative bg-mustard p-6 text-ink-950 sm:p-9" aria-labelledby="board-title">
          <div className="flex items-end justify-between border-b-2 border-ink-950 pb-4">
            <h2 id="board-title" className="display text-[40px] sm:text-5xl">Da casa</h2>
            <span className="text-[11px] font-bold uppercase tracking-[.2em]">Sugestões</span>
          </div>
          <ul>
            {board.map((p) => (
              <li key={p.id} className="border-b border-ink-950/20 last:border-0">
                <button onClick={() => onSelect(p)} className="group flex w-full items-start justify-between gap-4 py-4 text-left">
                  <span>
                    <span className="display block text-[26px] sm:text-[28px]">{p.name}</span>
                    <span className="mt-1 block text-sm leading-snug text-ink-950/70">{p.description}</span>
                  </span>
                  <span className="mt-1 grid h-9 w-9 shrink-0 place-items-center border-2 border-ink-950 text-lg font-bold transition-colors group-hover:bg-ink-950 group-hover:text-mustard" aria-hidden="true">
                    +
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <a href="#cardapio" className="mt-4 inline-flex items-center gap-2 text-[13px] font-bold uppercase tracking-[.14em] underline-offset-4 hover:underline">
            Cardápio completo <ArrowRight className="h-4 w-4" />
          </a>
        </aside>
      </div>

      {/* Faixa de categorias */}
      <div className="border-y border-ink-700">
        <div className="container-x flex gap-8 overflow-x-auto py-4 no-scrollbar">
          {CATEGORIES.map((c, i) => (
            <a key={c.id} href={`#cat-${c.id}`} className="flex shrink-0 items-center gap-3 text-[13px] font-semibold uppercase tracking-[.16em] text-paper-dim transition-colors hover:text-mustard">
              <span className="text-paper-mute">{String(i + 1).padStart(2, '0')}</span> {c.label}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
