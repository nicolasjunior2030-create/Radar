import { ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext.tsx';
import { formatPrice } from '../lib/format.ts';

/** Barra fixa no rodapé (celular) para abrir o carrinho rapidamente. */
export function MobileCartBar() {
  const { count, subtotal, pendingCount, setOpen, bump } = useCart();
  return (
    <div className={`fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-3 transition-transform duration-500 md:hidden ${count > 0 ? 'translate-y-0' : 'translate-y-full'}`}>
      <button onClick={() => setOpen(true)} className="flex h-14 w-full items-center justify-between rounded-full bg-gradient-to-r from-flame-500 to-ember-500 pl-2 pr-5 font-bold text-white shadow-glow active:scale-[.98]" tabIndex={count > 0 ? 0 : -1}>
        <span className="flex items-center gap-3">
          <span key={bump} className="grid h-10 w-10 animate-pop place-items-center rounded-full bg-black/25">
            <ShoppingBag className="h-5 w-5" />
          </span>
          Ver carrinho · {count} {count === 1 ? 'item' : 'itens'}
        </span>
        <span>{subtotal > 0 ? formatPrice(subtotal) : pendingCount > 0 ? 'A consultar' : ''}</span>
      </button>
    </div>
  );
}
