import { AlertTriangle, MessageCircle, ShoppingBag, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { hasWhatsapp } from '../config/site.ts';
import { useCart } from '../context/CartContext.tsx';
import { formatPrice } from '../lib/format.ts';
import { toast } from '../lib/toast.ts';
import { buildOrderMessage, whatsappLink, type CustomerInfo } from '../lib/whatsapp.ts';
import { ProductMedia } from './ProductMedia.tsx';
import { QtyStepper } from './QtyStepper.tsx';

export function CartDrawer() {
  const { lines, open, setOpen, count, subtotal, pendingCount, inc, dec, remove, clear } = useCart();
  const [info, setInfo] = useState<CustomerInfo>({ name: '', mode: 'entrega', address: '', notes: '' });
  const configured = hasWhatsapp();

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    };
  }, [open, setOpen]);

  const checkout = () => {
    const link = whatsappLink(buildOrderMessage(lines, subtotal, pendingCount, info));
    if (!link) {
      toast('WhatsApp da loja ainda não configurado.');
      return;
    }
    window.open(link, '_blank', 'noopener');
  };

  const set = <K extends keyof CustomerInfo>(k: K, v: CustomerInfo[K]) => setInfo((s) => ({ ...s, [k]: v }));

  return (
    <div className={`fixed inset-0 z-[60] ${open ? 'visible' : 'invisible'}`} aria-hidden={!open}>
      <button
        tabIndex={open ? 0 : -1}
        onClick={() => setOpen(false)}
        aria-label="Fechar carrinho"
        className={`absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        className={`absolute right-0 top-0 flex h-full w-full max-w-[440px] flex-col border-l border-white/10 bg-ink-900 shadow-2xl transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] ${open ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <header className="flex items-center justify-between border-b border-white/[.07] px-5 py-4">
          <div>
            <h2 id="cart-title" className="font-display text-3xl tracking-wide text-white">Seu pedido</h2>
            <p className="text-xs font-semibold text-zinc-400">{count} {count === 1 ? 'item' : 'itens'}</p>
          </div>
          <button onClick={() => setOpen(false)} className="grid h-11 w-11 place-items-center rounded-full border border-white/10 text-white hover:bg-white/5" aria-label="Fechar carrinho" tabIndex={open ? 0 : -1}>
            <X className="h-5 w-5" />
          </button>
        </header>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <span className="grid h-20 w-20 place-items-center rounded-full bg-white/[.04]">
              <ShoppingBag className="h-9 w-9 text-zinc-500" />
            </span>
            <p className="font-display text-3xl text-white">Carrinho vazio</p>
            <p className="text-sm text-zinc-400">Escolha seus lanches no cardápio e eles aparecem aqui.</p>
            <a href="#cardapio" onClick={() => setOpen(false)} className="btn-primary mt-2" tabIndex={open ? 0 : -1}>Ver cardápio</a>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
              <ul className="space-y-3">
                {lines.map((l) => (
                  <li key={l.key} className="flex gap-3 rounded-2xl border border-white/[.06] bg-ink-850 p-3" style={{ animation: 'fadeIn .3s ease' }}>
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-ink-800">
                      <ProductMedia product={l} sizes="thumb" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-bold leading-tight text-white">
                          {l.name}
                          {l.option && <span className="font-semibold text-zinc-400"> · {l.option}</span>}
                        </p>
                        <button onClick={() => remove(l.key)} className="-mr-1 -mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full text-zinc-500 hover:bg-white/10 hover:text-ember-500" aria-label={`Remover ${l.name}`} tabIndex={open ? 0 : -1}>
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      {l.extras.length > 0 && <p className="mt-1 text-xs text-zinc-400">+ {l.extras.join(', ')}</p>}
                      {l.note && <p className="mt-1 text-xs italic text-zinc-500">“{l.note}”</p>}
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <QtyStepper size="sm" value={l.qty} onDec={() => dec(l.key)} onInc={() => inc(l.key)} label={l.name} />
                        <span className={`text-sm font-extrabold ${l.unitPrice === null ? 'text-zinc-400' : 'text-gold-400'}`}>
                          {l.unitPrice === null ? 'Consultar' : formatPrice(l.unitPrice * l.qty)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <button onClick={clear} className="mt-3 text-xs font-bold text-zinc-500 underline-offset-4 hover:text-ember-500 hover:underline" tabIndex={open ? 0 : -1}>
                Esvaziar carrinho
              </button>

              <div className="mt-6 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-[.18em] text-zinc-400">Dados do pedido</p>
                <input className="input" placeholder="Seu nome (opcional)" value={info.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" tabIndex={open ? 0 : -1} />
                <div className="grid grid-cols-2 gap-2 rounded-2xl bg-ink-850 p-1">
                  {(['entrega', 'retirada'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => set('mode', m)}
                      aria-pressed={info.mode === m}
                      tabIndex={open ? 0 : -1}
                      className={`h-11 rounded-xl text-sm font-bold capitalize transition ${info.mode === m ? 'bg-flame-500 text-white' : 'text-zinc-400 hover:text-white'}`}
                    >
                      {m === 'entrega' ? 'Entrega' : 'Retirada'}
                    </button>
                  ))}
                </div>
                {info.mode === 'entrega' && (
                  <textarea className="input resize-none" rows={2} placeholder="Endereço de entrega" value={info.address} onChange={(e) => set('address', e.target.value)} autoComplete="street-address" tabIndex={open ? 0 : -1} />
                )}
                <textarea className="input resize-none" rows={2} placeholder="Observações / forma de pagamento (opcional)" value={info.notes} onChange={(e) => set('notes', e.target.value)} tabIndex={open ? 0 : -1} />
              </div>
            </div>

            <footer className="border-t border-white/[.07] bg-ink-900 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between text-zinc-400">
                  <dt>Subtotal</dt>
                  <dd className="font-semibold text-zinc-200">{formatPrice(subtotal)}</dd>
                </div>
                <div className="flex items-end justify-between pt-1">
                  <dt className="font-display text-2xl leading-none tracking-wide text-white">Total</dt>
                  <dd className="text-right">
                    <span key={subtotal} className="block animate-pop font-display text-3xl leading-none tracking-wide text-gold-400">{formatPrice(subtotal)}</span>
                    {pendingCount > 0 && <span className="block text-[11px] text-zinc-500">+ {pendingCount} {pendingCount === 1 ? 'item' : 'itens'} com valor a confirmar</span>}
                  </dd>
                </div>
              </dl>
              {!configured && (
                <p className="mt-3 flex items-center gap-2 rounded-xl border border-gold-400/30 bg-gold-400/10 px-3 py-2 text-xs text-gold-300">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Envio pelo WhatsApp disponível em breve.
                </p>
              )}
              <button onClick={checkout} disabled={!configured} className="btn mt-3 w-full bg-[#25D366] text-base text-ink-950 hover:brightness-105" tabIndex={open ? 0 : -1}>
                <MessageCircle className="h-5 w-5" /> Finalizar pelo WhatsApp
              </button>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}
