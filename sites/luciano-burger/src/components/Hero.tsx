import { ArrowRight, Instagram, MessageCircle, Plus, UtensilsCrossed } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { SITE } from '../config/site.ts';
import { BurgerStack, layersFromDescription } from './BurgerStack.tsx';
import type { Product } from '../types.ts';
import { openWhatsappGreeting } from './whatsappActions.ts';

const SLIDE_IDS = ['x-gourmet', 'x-tudo', 'x-bacon'];

export function Hero({ products, onSelect }: { products: Product[]; onSelect: (p: Product) => void }) {
  const slides = useMemo(
    () => SLIDE_IDS.map((id) => products.find((p) => p.id === id)).filter((p): p is Product => !!p),
    [products],
  );
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const current = slides[i % Math.max(slides.length, 1)];

  useEffect(() => {
    if (paused || slides.length < 2) return;
    const t = setInterval(() => setI((v) => (v + 1) % slides.length), 6500);
    return () => clearInterval(t);
  }, [paused, slides.length]);

  const next = () => setI((v) => (v + 1) % slides.length);

  return (
    <section id="inicio" className="relative isolate overflow-hidden pt-[72px]" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      {/* Fundo: linhas-guia, faixa diagonal e brilho quente */}
      <div className="guides absolute inset-0 -z-10" />
      <div className="absolute inset-y-0 right-0 -z-10 hidden w-[55%] bg-ink-900 [clip-path:polygon(22%_0,100%_0,100%_100%,0_100%)] lg:block" />
      <div className="absolute -z-10 left-1/2 top-[30%] h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-flame-500/25 blur-[120px] lg:left-[68%]" />
      <div className="absolute -z-10 bottom-0 left-0 h-72 w-72 rounded-full bg-ember-500/15 blur-[100px]" />

      {/* Trilho lateral (desktop) */}
      <div className="absolute bottom-10 left-6 hidden flex-col items-center gap-5 xl:flex">
        {SITE.instagram && (
          <a href={`https://instagram.com/${SITE.instagram}`} target="_blank" rel="noreferrer" aria-label="Instagram" className="text-zinc-500 transition hover:text-flame-400">
            <Instagram className="h-4 w-4" />
          </a>
        )}
        <span className="h-16 w-px bg-white/15" />
        <span className="text-[10px] font-bold uppercase tracking-[.3em] text-zinc-500 [writing-mode:vertical-rl]">Role para ver</span>
      </div>

      <div className="container-x grid min-h-[calc(100svh-72px)] items-center gap-6 pb-10 pt-2 lg:grid-cols-[1.05fr_1fr] lg:gap-4 lg:py-10">
        {/* Texto */}
        <div className="relative z-10 order-2 lg:order-1">
          <span className="eyebrow animate-[fadeUp_.7s_ease_both]">
            <span className="h-1.5 w-1.5 rounded-full bg-flame-500" /> Hamburgueria
          </span>
          <h1 className="mt-5 font-display text-[60px] leading-[.86] tracking-wide text-white sm:text-[92px] xl:text-[118px]" style={{ animation: 'fadeUp .8s .1s ease both' }}>
            LUCIANO <br />
            <span className="text-outline">BURGER</span>
          </h1>
          <p className="mt-5 max-w-md text-lg font-medium leading-relaxed text-zinc-300 sm:text-xl" style={{ animation: 'fadeUp .8s .2s ease both' }}>
            Fome de hambúrguer de verdade? Pão, carne e queijo do jeito que você gosta — <span className="text-white">é só escolher e pedir.</span>
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row" style={{ animation: 'fadeUp .8s .3s ease both' }}>
            <a href="#cardapio" className="btn-primary text-base">
              <UtensilsCrossed className="h-5 w-5" /> Ver cardápio
            </a>
            <button onClick={openWhatsappGreeting} className="btn-ghost text-base">
              <MessageCircle className="h-5 w-5 text-[#25D366]" /> Pedir pelo WhatsApp
            </button>
          </div>

          {/* Destaque atual (estilo referência) */}
          {current && (
            <div className="mt-10 max-w-lg rounded-3xl border border-white/[.07] bg-ink-900/70 p-5 backdrop-blur" style={{ animation: 'fadeUp .8s .4s ease both' }}>
              <div className="flex items-start justify-between gap-4">
                <div key={current.id} style={{ animation: 'fadeUp .5s ease both' }}>
                  <span className="rounded-full border border-gold-400/50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[.2em] text-gold-400">Destaque</span>
                  <h2 className="mt-2 font-display text-3xl tracking-wide text-white">{current.name}</h2>
                  <p className="mt-1 line-clamp-2 text-sm text-zinc-400">{current.description}</p>
                </div>
                <button onClick={() => onSelect(current)} className="btn-gold shrink-0 !min-h-[44px] !px-4" aria-label={`Adicionar ${current.name}`}>
                  <Plus className="h-4 w-4" /> Pedir
                </button>
              </div>
              <div className="mt-4 flex items-center gap-3 border-t border-white/[.06] pt-4">
                {slides.map((s, idx) => (
                  <button
                    key={s.id}
                    onClick={() => setI(idx)}
                    aria-label={`Ver ${s.name}`}
                    aria-current={idx === i}
                    className={`relative h-14 w-16 overflow-hidden rounded-xl border transition ${idx === i ? 'border-flame-500 bg-ink-800' : 'border-transparent opacity-50 hover:opacity-90'}`}
                  >
                    <BurgerStack layers={layersFromDescription(s.description)} glow={false} className="h-full w-full p-1" />
                    {idx === i && <span key={`bar-${i}`} className="absolute bottom-0 left-0 h-0.5 bg-flame-500" style={{ animation: paused ? 'none' : 'bar 6.5s linear both', width: paused ? '100%' : undefined }} />}
                  </button>
                ))}
                <button onClick={next} className="ml-auto flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.2em] text-white transition hover:text-flame-400">
                  Próximo <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Imagem com anel (estilo referência) */}
        <div className="relative order-1 mx-auto w-full max-w-[300px] sm:max-w-[480px] lg:order-2 lg:max-w-[640px]">
          <div className="relative aspect-square">
            <div className="absolute inset-[9%] rounded-full border-[3px] border-gold-400/90 shadow-[0_0_60px_-10px_rgba(240,181,69,.55)]" />
            <div className="absolute inset-[4%] animate-spinSlow rounded-full border border-dashed border-white/10" />
            {slides.map((s, idx) => (
              <div
                key={s.id}
                aria-hidden={idx !== i}
                className={`absolute inset-[11%] flex items-center justify-center transition-all duration-700 ${idx === i ? 'scale-100 opacity-100' : 'scale-90 opacity-0'}`}
              >
                <BurgerStack layers={layersFromDescription(s.description)} gap={3} title={idx === i ? `Ilustração do ${s.name}` : undefined} className="h-full w-full animate-floaty drop-shadow-[0_30px_40px_rgba(0,0,0,.6)]" />
              </div>
            ))}
          </div>
          {current && (
            <span className="absolute bottom-[6%] right-[4%] rounded-full bg-ink-950/80 px-3 py-1 font-display text-lg tracking-wider text-white backdrop-blur">
              {current.name}
            </span>
          )}
        </div>
      </div>
      <style>{'@keyframes fadeUp{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}@keyframes bar{from{width:0}to{width:100%}}'}</style>
    </section>
  );
}
