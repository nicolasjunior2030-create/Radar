import type { Product } from '../types.ts';
import { ProductCard } from './ProductCard.tsx';
import { Reveal } from './Reveal.tsx';

export function Highlights({ products, onSelect }: { products: Product[]; onSelect: (p: Product) => void }) {
  const featured = products.filter((p) => p.featured).slice(0, 6);
  if (!featured.length) return null;
  return (
    <section className="relative py-20 sm:py-28" aria-labelledby="destaques-title">
      <div className="container-x">
        <Reveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="eyebrow">Sugestões da casa</span>
            <h2 id="destaques-title" className="section-title mt-4">
              Destaques <span className="text-flame-500">.</span>
            </h2>
          </div>
          <p className="max-w-sm text-zinc-400">Uma seleção para abrir o apetite. Personalize com adicionais e peça em poucos toques.</p>
        </Reveal>
        <div className="-mx-4 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 no-scrollbar sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
          {featured.map((p, i) => (
            <Reveal key={p.id} delay={i * 70} className="w-[82%] shrink-0 snap-center sm:w-auto">
              <ProductCard product={p} onSelect={onSelect} variant="featured" />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
