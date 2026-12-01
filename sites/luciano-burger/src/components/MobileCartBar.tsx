import { ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext.tsx';
import { formatPrice } from '../lib/format.ts';

/** Barra fixa no celular para abrir o pedido. */
export function MobileCartBar() {
  const { count, subtotal, setOpen, bump } = useCart();
  return (
    <div className={`fixed inset-x-0 bottom-0 z-40 border-t border-ink-700 bg-ink-950 px-4 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-3 transition-transform duration-300 md:hidden ${count > 0 ? 'translate-y-0' : 'translate-y-full'}`}>
      <button onClick={() => setOpen(true)} className="btn-mustard w-full justify-between" tabIndex={count > 0 ? 0 : -1}>
        <span className="flex items-center gap-3">
          <ShoppingBag className="h-5 w-5" />
          Ver pedido
          <span key={bump} className="animate-bump grid h-6 min-w-6 place-items-center rounded-full bg-ink-950 px-1.5 text-[11px] text-mustard">{count}</span>
        </span>
        <span>{subtotal > 0 ? formatPrice(subtotal) : ''}</span>
      </button>
    </div>
  );
}
