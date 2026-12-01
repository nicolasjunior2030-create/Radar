import { asset } from '../lib/assets.ts';
import type { Product } from '../types.ts';
import { ProductArt } from './ProductArt.tsx';

/** Foto do produto (quando houver) ou ilustração da categoria. */
export function ProductMedia({ product, className = '', sizes = 'card' }: { product: Pick<Product, 'image' | 'art' | 'name'>; className?: string; sizes?: 'card' | 'thumb' }) {
  const src = asset(product.image);
  if (src) {
    return (
      <img
        src={src}
        alt={product.name}
        loading="lazy"
        decoding="async"
        className={`photo-fade h-full w-full object-contain ${sizes === 'thumb' ? '' : 'transition duration-700 group-hover:scale-[1.06]'} ${className}`}
      />
    );
  }
  return <ProductArt kind={product.art} className={`h-full w-full p-3 transition duration-700 group-hover:scale-[1.06] ${className}`} />;
}
