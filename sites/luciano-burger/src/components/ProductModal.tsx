import { Check, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useCart } from '../context/CartContext.tsx';
import { CUSTOMIZABLE } from '../data/menu.ts';
import { asset } from '../lib/assets.ts';
import { formatPrice } from '../lib/format.ts';
import { toast } from '../lib/toast.ts';
import type { Product } from '../types.ts';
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
  const img = asset(product.image);
  const toggle = (name: string) => setChosen((c) => (c.includes(name) ? c.filter((x) => x !== name) : [...c, name]));

  const confirm = () => {
    add({ productId: product.id, name: product.name, option: opt?.label, unitPrice, extras: chosen, note, qty, image: product.image, art: product.art, description: product.description });
    toast(`${qty}x ${product.name}${opt ? ` (${opt.label})` : ''} adicionado ao pedido`);
    onClose();
  };

  const sectionTitle = 'mb-3 text-[11px] font-semibold uppercase tracking-[.22em] text-paper-mute';

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <button className="absolute inset-0 bg-black/75" style={{ animation: 'fadeIn .2s ease' }} onClick={onClose} aria-label="Fechar" />
      <div className="relative flex max-h-[92svh] w-full max-w-xl flex-col border border-ink-700 bg-ink-900 shadow-2xl" style={{ animation: 'sheetUp .3s ease' }}>
        <div className="flex items-start justify-between gap-4 border-b border-ink-700 p-5 sm:p-7">
          <div>
            <h3 id="modal-title" className="display text-[40px] text-paper sm:text-5xl">{product.name}</h3>
            <p className="mt-2 leading-relaxed text-paper-dim">{product.description}</p>
          </div>
          <button onClick={onClose} className="grid h-10 w-10 shrink-0 place-items-center border border-ink-600 text-paper hover:border-paper" aria-label="Fechar">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto overscroll-contain p-5 sm:p-7">
          {img && <img src={img} alt={product.name} className="mb-6 aspect-[16/9] w-full object-cover" />}

          {product.options?.length ? (
            <fieldset className="mb-7">
              <legend className={sectionTitle}>Escolha uma opção</legend>
              <div className="border-t border-ink-700">
                {product.options.map((o, i) => (
                  <label key={o.label} className="flex min-h-[56px] cursor-pointer items-center justify-between border-b border-ink-700">
                    <span className="flex items-center gap-3">
                      <input type="radio" name="opt" className="sr-only" checked={i === option} onChange={() => setOption(i)} />
                      <span className={`grid h-5 w-5 place-items-center rounded-full border-2 ${i === option ? 'border-mustard' : 'border-ink-600'}`}>
                        {i === option && <span className="h-2.5 w-2.5 rounded-full bg-mustard" />}
                      </span>
                      <span className={`font-semibold ${i === option ? 'text-paper' : 'text-paper-dim'}`}>{o.label}</span>
                    </span>
                    <span className="font-bold text-mustard">{o.price === null ? 'Consultar' : formatPrice(o.price)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}

          {customizable && (
            <fieldset className="mb-7">
              <legend className={sectionTitle}>Adicionais · opcional · valor a consultar</legend>
              <div className="grid gap-x-6 border-t border-ink-700 sm:grid-cols-2">
                {extras.map((e) => {
                  const on = chosen.includes(e.name);
                  return (
                    <button type="button" key={e.id} onClick={() => toggle(e.name)} aria-pressed={on} className="flex min-h-[50px] items-center gap-3 border-b border-ink-700 text-left text-[15px]">
                      <span className={`grid h-5 w-5 shrink-0 place-items-center border-2 transition-colors ${on ? 'border-mustard bg-mustard' : 'border-ink-600'}`}>
                        {on && <Check className="h-3.5 w-3.5 text-ink-950" strokeWidth={3.5} />}
                      </span>
                      <span className={on ? 'text-paper' : 'text-paper-dim'}>{e.name}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          {product.category !== 'adicionais' && (
            <label className="block">
              <span className={`${sectionTitle} block`}>Observação · opcional</span>
              <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={140} rows={2} placeholder="Ex.: sem tomate" className="input resize-none" />
            </label>
          )}
        </div>

        <div className="flex items-center gap-3 border-t border-ink-700 p-4 sm:px-7">
          <QtyStepper value={qty} onDec={() => setQty((q) => Math.max(1, q - 1))} onInc={() => setQty((q) => Math.min(99, q + 1))} label={product.name} />
          <button onClick={confirm} className="btn-mustard flex-1 justify-between">
            <span>Adicionar</span>
            <span>{unitPrice === null ? 'Consultar' : formatPrice(unitPrice * qty)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
