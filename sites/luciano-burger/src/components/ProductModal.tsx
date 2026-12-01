import { Check, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useCart } from '../context/CartContext.tsx';
import { CUSTOMIZABLE } from '../data/menu.ts';
import { formatPrice } from '../lib/format.ts';
import { toast } from '../lib/toast.ts';
import type { Product } from '../types.ts';
import { ProductMedia } from './ProductMedia.tsx';
import { QtyStepper } from './QtyStepper.tsx';

export function ProductModal({ product, extras, onClose }: { product: Product | null; extras: Product[]; onClose: () => void }) {
  const { add } = useCart();
  const [option, setOption] = useState(0);
  const [chosen, setChosen] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (!product) return;
    setOption(0);
    setChosen([]);
    setNote('');
    setQty(1);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [product, onClose]);

  if (!product) return null;

  const opt = product.options?.[option];
  const unitPrice = opt ? opt.price : product.price;
  const customizable = CUSTOMIZABLE.has(product.category) && extras.length > 0;

  const toggle = (name: string) => setChosen((c) => (c.includes(name) ? c.filter((x) => x !== name) : [...c, name]));

  const confirm = () => {
    add({ productId: product.id, name: product.name, option: opt?.label, unitPrice, extras: chosen, note, qty, image: product.image, art: product.art, description: product.description });
    toast(`${qty}x ${product.name}${opt ? ` (${opt.label})` : ''} adicionado ao carrinho`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <button className="absolute inset-0 bg-black/70 backdrop-blur-sm" style={{ animation: 'fadeIn .25s ease' }} onClick={onClose} aria-label="Fechar" />
      <div className="relative flex max-h-[92svh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] border border-white/10 bg-ink-900 shadow-2xl sm:rounded-[28px]" style={{ animation: 'sheetUp .35s cubic-bezier(.2,.8,.2,1)' }}>
        <button onClick={onClose} className="absolute right-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-full bg-black/60 text-white backdrop-blur transition hover:bg-black/80" aria-label="Fechar">
          <X className="h-5 w-5" />
        </button>

        <div className="overflow-y-auto overscroll-contain">
          <div className="relative aspect-[16/9] bg-[radial-gradient(circle_at_50%_60%,#3a200f_0%,#111113_70%)] sm:aspect-[2/1]">
            <ProductMedia product={product} />
          </div>
          <div className="p-5 sm:p-7">
            <h3 id="modal-title" className="font-display text-4xl tracking-wide text-white">{product.name}</h3>
            <p className="mt-2 leading-relaxed text-zinc-300">{product.description}</p>

            {product.options?.length ? (
              <fieldset className="mt-6">
                <legend className="mb-3 text-xs font-extrabold uppercase tracking-[.18em] text-zinc-400">Escolha uma opção</legend>
                <div className="grid gap-2">
                  {product.options.map((o, i) => (
                    <label key={o.label} className={`flex min-h-[56px] cursor-pointer items-center justify-between rounded-2xl border px-4 transition ${i === option ? 'border-flame-500 bg-flame-500/10' : 'border-white/10 hover:border-white/25'}`}>
                      <span className="flex items-center gap-3">
                        <input type="radio" name="opt" className="sr-only" checked={i === option} onChange={() => setOption(i)} />
                        <span className={`grid h-5 w-5 place-items-center rounded-full border-2 ${i === option ? 'border-flame-500' : 'border-zinc-500'}`}>
                          {i === option && <span className="h-2.5 w-2.5 rounded-full bg-flame-500" />}
                        </span>
                        <span className="font-semibold text-white">{o.label}</span>
                      </span>
                      <span className="font-extrabold text-gold-400">{o.price === null ? 'Consultar' : formatPrice(o.price)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : null}

            {customizable && (
              <fieldset className="mt-6">
                <legend className="mb-1 text-xs font-extrabold uppercase tracking-[.18em] text-zinc-400">Adicionais <span className="normal-case tracking-normal text-zinc-500">(opcional)</span></legend>
                <p className="mb-3 text-xs text-zinc-500">Valores dos adicionais confirmados no atendimento.</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {extras.map((e) => {
                    const on = chosen.includes(e.name);
                    return (
                      <button
                        type="button"
                        key={e.id}
                        onClick={() => toggle(e.name)}
                        aria-pressed={on}
                        className={`flex min-h-[48px] items-center gap-3 rounded-2xl border px-3.5 text-left text-sm font-semibold transition ${on ? 'border-flame-500 bg-flame-500/10 text-white' : 'border-white/10 text-zinc-300 hover:border-white/25'}`}
                      >
                        <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 transition ${on ? 'border-flame-500 bg-flame-500' : 'border-zinc-500'}`}>
                          {on && <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />}
                        </span>
                        {e.name}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}

            {product.category !== 'adicionais' && (
              <label className="mt-6 block">
                <span className="mb-2 block text-xs font-extrabold uppercase tracking-[.18em] text-zinc-400">Observação <span className="normal-case tracking-normal text-zinc-500">(opcional)</span></span>
                <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={140} rows={2} placeholder="Ex.: sem tomate" className="input resize-none" />
              </label>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 border-t border-white/[.07] bg-ink-900 p-4 sm:px-7">
          <QtyStepper value={qty} onDec={() => setQty((q) => Math.max(1, q - 1))} onInc={() => setQty((q) => Math.min(99, q + 1))} label={product.name} />
          <button onClick={confirm} className="btn-primary flex-1 text-base">
            Adicionar <span className="opacity-80">·</span> {unitPrice === null ? 'Consultar valor' : formatPrice(unitPrice * qty)}
          </button>
        </div>
      </div>
      <style>{'@keyframes fadeIn{from{opacity:0}to{opacity:1}}@keyframes sheetUp{from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:none}}'}</style>
    </div>
  );
}
