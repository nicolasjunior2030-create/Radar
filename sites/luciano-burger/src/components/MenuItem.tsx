import { Plus } from 'lucide-react';
import { CUSTOMIZABLE } from '../data/menu.ts';
import { asset } from '../lib/assets.ts';
import { formatPrice } from '../lib/format.ts';
import type { Product } from '../types.ts';

export const needsModal = (p: Product) => !!p.options?.length || CUSTOMIZABLE.has(p.category);

function PriceTag({ p }: { p: Product }) {
  if (p.options?.length) {
    return (
      <span className="flex flex-col items-end gap-0.5 text-right">
        {p.options.map((o) => (
          <span key={o.label} className="whitespace-nowrap text-sm">
            <span className="text-paper-mute">{o.label}</span>{' '}
            <span className="font-bold text-mustard">{o.price === null ? 'consultar' : formatPrice(o.price)}</span>
          </span>
        ))}
      </span>
    );
  }
  return p.price === null ? (
    <span className="whitespace-nowrap text-[12px] font-semibold uppercase tracking-[.14em] text-paper-mute">Consultar</span>
  ) : (
    <span className="whitespace-nowrap font-bold text-mustard">{formatPrice(p.price)}</span>
  );
}

/** Linha do cardápio. Foto aparece somente se cadastrada (`image`). */
export function MenuItem({ product, onSelect }: { product: Product; onSelect: (p: Product) => void }) {
  const img = asset(product.image);
  return (
    <li className="border-b border-ink-700">
      <button onClick={() => onSelect(product)} className="group flex w-full gap-4 py-5 text-left" aria-label={`${product.name} — adicionar ao pedido`}>
        {img && <img src={img} alt="" loading="lazy" className="h-20 w-20 shrink-0 object-cover sm:h-24 sm:w-24" />}
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-3">
            <span className="display text-[25px] text-paper transition-colors group-hover:text-mustard sm:text-[27px]">{product.name}</span>
            <span className="mb-1.5 hidden flex-1 border-b border-dotted border-ink-600 sm:block" aria-hidden="true" />
            <span className="ml-auto self-start sm:ml-0 sm:self-auto">
              <PriceTag p={product} />
            </span>
          </span>
          <span className="mt-1.5 block max-w-[52ch] text-[15px] leading-relaxed text-paper-dim">{product.description}</span>
        </span>
        <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center border border-ink-600 text-paper transition-colors group-hover:border-mustard group-hover:bg-mustard group-hover:text-ink-950" aria-hidden="true">
          <Plus className="h-4 w-4" />
        </span>
      </button>
    </li>
  );
}
