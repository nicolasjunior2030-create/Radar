import { Flame, ListChecks, MessageCircle, Sparkles } from 'lucide-react';
import { BurgerStack, layersFromDescription } from './BurgerStack.tsx';
import { Reveal } from './Reveal.tsx';

const POINTS = [
  { icon: Flame, title: 'Lanches caprichados', text: 'Hambúrgueres, filés e sanduíches com recheio generoso e combinações clássicas.' },
  { icon: ListChecks, title: 'Do seu jeito', text: 'Escolha adicionais e deixe sua observação: o lanche chega como você pediu.' },
  { icon: MessageCircle, title: 'Pedido simples', text: 'Monte o carrinho no site e envie tudo pronto pelo WhatsApp em poucos toques.' },
];

const TRIO = [
  { name: 'X-Bacon', desc: 'Hambúrguer, bacon, queijo, presunto e tomate.' },
  { name: 'X-Gourmet', desc: 'Hambúrguer caseiro duplo, queijo cheddar, bacon em fatias, cebola caramelizada no molho barbecue e tomate.' },
  { name: 'Nordestino', desc: 'Hambúrguer caseiro, queijo de coalho acebolado e tomate.' },
];

export function About() {
  return (
    <section id="sobre" className="relative overflow-hidden border-t border-white/[.05] bg-ink-900 py-20 sm:py-28" aria-labelledby="sobre-title">
      <div className="absolute -right-40 top-10 h-[420px] w-[420px] rounded-full bg-ember-500/10 blur-[120px]" />
      <div className="container-x relative grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <Reveal className="relative">
          <div className="guides relative overflow-hidden rounded-[28px] border border-white/[.07] bg-ink-950 px-4 pb-6 pt-10">
            <div className="absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-flame-500/20 blur-[90px]" />
            <div className="relative grid grid-cols-3 items-end gap-2">
              {TRIO.map((t, i) => (
                <figure key={t.name} className={i === 1 ? '-mb-2' : 'pb-2'}>
                  <BurgerStack layers={layersFromDescription(t.desc)} gap={1} glow={false} className={`mx-auto w-full ${i === 1 ? 'max-w-[220px]' : 'max-w-[170px]'}`} title={`Ilustração do ${t.name}`} />
                  <figcaption className="mt-3 text-center font-display text-xl tracking-wide text-white sm:text-2xl">{t.name}</figcaption>
                </figure>
              ))}
            </div>
            <div className="relative mt-6 h-3 rounded-full bg-gradient-to-r from-transparent via-[#6b4223] to-transparent" />
          </div>
          <div className="mt-4 flex items-center gap-4 rounded-[28px] bg-gradient-to-br from-flame-500 to-ember-600 p-5 text-white">
            <Sparkles className="h-7 w-7 shrink-0" />
            <p className="font-display text-3xl leading-none tracking-wide">Feito pra matar a fome</p>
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
