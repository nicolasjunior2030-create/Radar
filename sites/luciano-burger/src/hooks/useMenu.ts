import { useEffect, useState } from 'react';
import { PRODUCTS } from '../data/menu.ts';
import { supabase } from '../lib/supabase.ts';
import type { ArtKind, CategoryId, Product, ProductOption } from '../types.ts';

/** Linha da tabela `products` no Supabase (ver supabase/schema.sql). */
interface ProductRow {
  id: string;
  name: string;
  description: string | null;
  category: CategoryId;
  price: number | string | null;
  options: ProductOption[] | null;
  image_url: string | null;
  art: ArtKind | null;
  available: boolean;
  featured: boolean | null;
  sort_order: number | null;
}

const toProduct = (r: ProductRow): Product => ({
  id: r.id,
  name: r.name,
  description: r.description ?? '',
  category: r.category,
  price: r.price === null ? null : Number(r.price),
  options: r.options ?? undefined,
  image: r.image_url ?? undefined,
  art: r.art ?? 'burger',
  available: r.available,
  featured: r.featured ?? false,
});

export type MenuSource = 'local' | 'supabase';

/**
 * Carrega o cardápio do Supabase quando configurado; caso contrário (ou em erro),
 * usa o cardápio local de src/data/menu.ts. O site nunca fica sem cardápio.
 */
export function useMenu() {
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [source, setSource] = useState<MenuSource>('local');

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    supabase
      .from('products')
      .select('*')
      .eq('available', true)
      .order('sort_order', { ascending: true })
      .then(({ data, error }) => {
        if (!alive) return;
        if (error || !data?.length) {
          console.warn('[Luciano Burger] Supabase indisponível — usando cardápio local.', error?.message ?? 'tabela vazia');
          return;
        }
        setProducts((data as ProductRow[]).map(toProduct));
        setSource('supabase');
      });
    return () => {
      alive = false;
    };
  }, []);

  return { products: products.filter((p) => p.available), source };
}
