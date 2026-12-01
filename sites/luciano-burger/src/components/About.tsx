import { Reveal } from './Reveal.tsx';
import type { Product } from '../types.ts';

export function About({ products }: { products: Product[] }) {
  const n = (cats: string[]) => products.filter((p) => cats.includes(p.category)).length;
  const facts = [
    { value: n(['hamburgueres', 'especiais', 'files']), label: 'lanches no cardápio' },
    { value: n(['adicionais']), label: 'adicionais para personalizar' },
    { value: n(['bebidas']), label: 'opções de bebida' },
  ];
  return (
    <section id="sobre" className="mt-20 border-t border-ink-700 py-20 sm:mt-28 sm:py-28" aria-labelledby="sobre-title">
      <div className="container-x grid gap-12 lg:grid-cols-[1.1fr_.9fr] lg:gap-20">
        <Reveal>
          <p className="label">Sobre</p>
          <h2 id="sobre-title" className="display mt-4 text-[clamp(52px,8vw,96px)] text-paper">
            Lanche bem servido, <span className="text-mustard">sem complicação.</span>
          </h2>
        </Reveal>
        <Reveal className="lg:pt-10">
          <p className="text-lg leading-relaxed text-paper">
            A Luciano Burger trabalha com um cardápio direto: do X-Burguer clássico ao X-Gourmet com hambúrguer caseiro duplo, passando pelos filés, pelos nordestinos com queijo coalho e pelas porções de batata.
          </p>
          <p className="mt-5 leading-relaxed text-paper-dim">
            Você escolhe, ajusta do seu jeito com adicionais e observações, e o pedido chega pronto no nosso WhatsApp.
          </p>
          <dl className="mt-10 grid grid-cols-3 border-t border-ink-700">
            {facts.map((f) => (
              <div key={f.label} className="border-r border-ink-700 pr-3 pt-5 last:border-0 [&:not(:first-child)]:pl-4">
                <dt className="sr-only">{f.label}</dt>
                <dd className="display text-5xl text-mustard sm:text-6xl">{f.value}</dd>
                <dd className="mt-2 text-[13px] leading-snug text-paper-dim">{f.label}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>
    </section>
  );
}
