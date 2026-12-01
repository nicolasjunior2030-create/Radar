import { Plus } from 'lucide-react';
import { CUSTOMIZABLE } from '../data/menu.ts';
import { formatPrice } from '../lib/format.ts';
import type { Product } from '../types.ts';
import { ProductMedia } from './ProductMedia.tsx';

export const needsModal = (p: Product) => !!p.options?.length || CUSTOMIZABLE.has(p.category);

export function priceText(p: Product) {
  if (p.options?.length) {
    const known = p.options.map((o) => o.price).filter((v): v is number => v !== null);
    return known.length ? `a partir de ${formatPrice(Math.min(...known))}` : 'Consultar valor';
  }
  return p.price === null ? 'Consultar valor' : formatPrice(p.price);
}

export function ProductCard({ product, onSelect, variant = 'grid' }: { product: Product; onSelect: (p: Product) => void; variant?: 'grid' | 'featured' }) {
  const hasPrice = priceText(product) !== 'Consultar valor';
  return (
    <article className="group card relative flex h-full flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-flame-500/30 hover:shadow-[0_24px_50px_-20px_rgba(242,106,27,.35)]">
      <button onClick={() => onSelect(product)} className="relative block aspect-[4/3] overflow-hidden bg-[radial-gradient(circle_at_50%_60%,#2a1a10_0%,#111113_70%)]" aria-label={`Ver ${product.name}`}>
        <ProductMedia product={product} />
        {product.featured && variant === 'grid' && (
          <span className="absolute left-3 top-3 rounded-full bg-flame-500 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[.16em] text-white">Destaque</span>
        )}
      </button>
      <div className="flex flex-1 flex-col p-5">
        <h3 className={`font-display tracking-wide text-white ${variant === 'featured' ? 'text-3xl' : 'text-[26px] leading-none'}`}>{product.name}</h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-zinc-400">{product.description}</p>
        <div className="mt-5 flex items-center justify-between gap-3">
          <span className={`text-sm font-extrabold ${hasPrice ? 'text-gold-400' : 'text-zinc-300'}`}>{priceText(product)}</span>
          <button
            onClick={() => onSelect(product)}
            className="inline-flex h-11 items-center gap-1.5 rounded-full bg-white/[.06] pl-3 pr-4 text-sm font-bold text-white transition hover:bg-flame-500 active:scale-95"
            aria-label={`Adicionar ${product.name} ao carrinho`}
          >
            <Plus className="h-4 w-4" /> Adicionar
          </button>
        </div>
      </div>
    </article>
  );
}
