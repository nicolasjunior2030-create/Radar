import { Flame, ListChecks, MessageCircle, Sparkles } from 'lucide-react';
import { asset } from '../lib/assets.ts';
import { Reveal } from './Reveal.tsx';

const POINTS = [
  { icon: Flame, title: 'Lanches caprichados', text: 'Hambúrgueres, filés e sanduíches com recheio generoso e combinações clássicas.' },
  { icon: ListChecks, title: 'Do seu jeito', text: 'Escolha adicionais e deixe sua observação: o lanche chega como você pediu.' },
  { icon: MessageCircle, title: 'Pedido simples', text: 'Monte o carrinho no site e envie tudo pronto pelo WhatsApp em poucos toques.' },
];

export function About() {
  return (
    <section id="sobre" className="relative overflow-hidden border-t border-white/[.05] bg-ink-900 py-20 sm:py-28" aria-labelledby="sobre-title">
      <div className="absolute -right-40 top-10 h-[420px] w-[420px] rounded-full bg-ember-500/10 blur-[120px]" />
      <div className="container-x relative grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <Reveal className="relative">
          <div className="overflow-hidden rounded-[28px] border border-white/[.07] bg-ink-950">
            <img src={asset('images/board.webp')} alt="Hambúrgueres lado a lado sobre tábua de madeira" loading="lazy" className="aspect-[4/1] w-full object-cover" />
          </div>
          <div className="mt-4 grid grid-cols-[1.2fr_1fr] gap-4">
            <div className="overflow-hidden rounded-[28px] border border-white/[.07] bg-ink-950">
              <img src={asset('images/colors.webp')} alt="Hambúrgueres com pães coloridos" loading="lazy" className="aspect-[3/2] h-full w-full object-cover" />
            </div>
            <div className="flex flex-col justify-center rounded-[28px] bg-gradient-to-br from-flame-500 to-ember-600 p-5 text-white">
              <Sparkles className="h-6 w-6" />
              <p className="mt-3 font-display text-3xl leading-none tracking-wide">Feito pra matar a fome</p>
            </div>
          </div>
        </Reveal>

        <div>
          <Reveal>
            <span className="eyebrow">Sobre nós</span>
            <h2 id="sobre-title" className="section-title mt-4">
              Sobre a <span className="text-flame-500">Luciano</span> Burger
            </h2>
            <p className="mt-6 text-lg leading-relaxed text-zinc-300">
              Na Luciano Burger, o foco é um só: lanche bem servido e saboroso. Do X-Burguer clássico ao X-Gourmet com cebola caramelizada no barbecue, passando pelos filés e pelos nordestinos com queijo coalho, o cardápio foi pensado para todos os tipos de fome.
            </p>
            <p className="mt-4 leading-relaxed text-zinc-400">Escolha, personalize e peça. A gente cuida do resto.</p>
          </Reveal>
          <div className="mt-8 grid gap-3">
            {POINTS.map(({ icon: Icon, title, text }, i) => (
              <Reveal key={title} delay={i * 90} className="flex gap-4 rounded-2xl border border-white/[.06] bg-ink-950/60 p-4 transition hover:border-flame-500/30">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-flame-500/10 text-flame-400">
                  <Icon className="h-6 w-6" />
                </span>
                <div>
                  <h3 className="font-bold text-white">{title}</h3>
                  <p className="mt-0.5 text-sm text-zinc-400">{text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
