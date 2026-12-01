import { Plus, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CATEGORIES } from '../data/menu.ts';
import { normalize } from '../lib/format.ts';
import type { CategoryId, Product } from '../types.ts';
import { ProductCard } from './ProductCard.tsx';
import { Reveal } from './Reveal.tsx';

type Filter = CategoryId | 'todos';

export function MenuSection({ products, onSelect }: { products: Product[]; onSelect: (p: Product) => void }) {
  const [filter, setFilter] = useState<Filter>('todos');
  const [query, setQuery] = useState('');

  const q = normalize(query.trim());
  const visible = useMemo(
    () =>
      products.filter(
        (p) => (filter === 'todos' || p.category === filter) && (!q || normalize(`${p.name} ${p.description}`).includes(q)),
      ),
    [products, filter, q],
  );

  const groups = CATEGORIES.map((c) => ({ ...c, items: visible.filter((p) => p.category === c.id) })).filter((g) => g.items.length);
  const counts = useMemo(() => Object.fromEntries(CATEGORIES.map((c) => [c.id, products.filter((p) => p.category === c.id).length])), [products]);

  const tabs: { id: Filter; label: string; n: number }[] = [
    { id: 'todos', label: 'Todos', n: products.length },
    ...CATEGORIES.map((c) => ({ id: c.id, label: c.label, n: counts[c.id] ?? 0 })).filter((t) => t.n > 0),
  ];

  return (
    <section id="cardapio" className="relative py-20 sm:py-28" aria-labelledby="cardapio-title">
      <div className="container-x">
        <Reveal className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="eyebrow">Cardápio completo</span>
            <h2 id="cardapio-title" className="section-title mt-4">
              Escolha o <span className="text-flame-500">seu</span>
            </h2>
          </div>
          <label className="relative block w-full lg:max-w-sm">
            <span className="sr-only">Buscar no cardápio</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar lanche, ingrediente..."
              className="input !rounded-full pl-12 pr-11"
            />
            {query && (
              <button onClick={() => setQuery('')} className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-zinc-400 hover:bg-white/10" aria-label="Limpar busca">
                <X className="h-4 w-4" />
              </button>
            )}
          </label>
        </Reveal>
      </div>

      {/* Abas de categorias (fixas ao rolar) */}
      <div className="sticky top-[72px] z-30 mt-8 border-y border-white/[.06] bg-ink-950/90 backdrop-blur-xl">
        <div className="container-x">
          <div role="tablist" aria-label="Categorias" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-3 no-scrollbar sm:mx-0 sm:px-0">
            {tabs.map((t) => {
              const active = filter === t.id;
              return (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setFilter(t.id);
                    document.getElementById('cardapio-lista')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className={`flex h-11 shrink-0 items-center gap-2 rounded-full px-5 text-sm font-bold transition ${active ? 'bg-flame-500 text-white shadow-glow' : 'bg-white/[.04] text-zinc-300 hover:bg-white/[.09] hover:text-white'}`}
                >
                  {t.label}
                  <span className={`rounded-full px-1.5 text-[11px] ${active ? 'bg-white/20' : 'bg-white/[.06] text-zinc-500'}`}>{t.n}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div id="cardapio-lista" className="container-x scroll-mt-[150px] pt-10">
        {groups.length === 0 && (
          <div className="card mx-auto max-w-md p-10 text-center">
            <p className="font-display text-3xl text-white">Nada encontrado</p>
            <p className="mt-2 text-zinc-400">Tente outro nome ou ingrediente.</p>
            <button onClick={() => { setQuery(''); setFilter('todos'); }} className="btn-ghost mt-6">Ver cardápio completo</button>
          </div>
        )}

        {groups.map((g) => (
          <div key={g.id} className="mb-14 last:mb-0">
            <div className="mb-6 flex items-center gap-4">
              <h3 className="font-display text-4xl tracking-wide text-white">{g.label}</h3>
              <span className="h-px flex-1 bg-gradient-to-r from-white/15 to-transparent" />
            </div>

            {g.id === 'adicionais' ? (
              <div>
                <p className="mb-4 text-sm text-zinc-400">Turbine seu lanche: escolha os adicionais ao personalizar um hambúrguer, sanduíche ou filé — ou adicione avulso. Valores confirmados no atendimento.</p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {g.items.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => onSelect(p)}
                      className="group flex min-h-[56px] items-center justify-between gap-3 rounded-2xl border border-white/[.07] bg-ink-900 px-4 py-3 text-left transition hover:border-flame-500/40 hover:bg-ink-850"
                    >
                      <span className="font-semibold text-zinc-100">{p.name}</span>
                      <span className="flex items-center gap-2 text-xs font-bold text-zinc-500">
                        Consultar
                        <span className="grid h-8 w-8 place-items-center rounded-full bg-white/[.06] text-white transition group-hover:bg-flame-500">
                          <Plus className="h-4 w-4" />
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {g.items.map((p, i) => (
                  <Reveal key={p.id} delay={(i % 4) * 60}>
                    <ProductCard product={p} onSelect={onSelect} />
                  </Reveal>
                ))}
              </div>
            )}
          </div>
        ))}
        <p className="mt-10 text-center text-xs text-zinc-500">Ilustrações representativas, montadas com os ingredientes de cada item. Itens marcados como “Consultar valor” têm o preço confirmado no atendimento pelo WhatsApp.</p>
      </div>
    </section>
  );
}
