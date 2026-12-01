import { asset } from '../lib/assets.ts';
import type { ArtKind } from '../types.ts';
import { BurgerStack, layersFromDescription } from './BurgerStack.tsx';
import { ProductArt } from './ProductArt.tsx';

const STACKED = new Set<ArtKind>(['burger', 'sandwich', 'steak']);

interface MediaProduct {
  name: string;
  art: ArtKind;
  image?: string;
  description?: string;
}

/** Foto real (quando cadastrada) ou ilustração montada com os ingredientes oficiais. */
export function ProductMedia({ product, className = '', sizes = 'card' }: { product: MediaProduct; className?: string; sizes?: 'card' | 'thumb' }) {
  const src = asset(product.image);
  const hover = sizes === 'thumb' ? '' : 'transition duration-700 group-hover:scale-[1.06]';
  if (src) {
    return <img src={src} alt={product.name} loading="lazy" decoding="async" className={`h-full w-full object-cover ${hover} ${className}`} />;
  }
  if (STACKED.has(product.art) && product.description) {
    return (
      <BurgerStack
        layers={layersFromDescription(product.description)}
        glow={sizes !== 'thumb'}
        className={`h-full w-full ${sizes === 'thumb' ? 'p-1.5' : 'p-4'} ${hover} ${className}`}
      />
    );
  }
  return <ProductArt kind={product.art} className={`h-full w-full p-3 ${hover} ${className}`} />;
}
