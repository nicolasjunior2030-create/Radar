import { Menu, MessageCircle, ShoppingBag, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useCart } from '../context/CartContext.tsx';
import { openWhatsappGreeting } from './whatsappActions.ts';
import { Wordmark } from './Wordmark.tsx';

const NAV = [
  { href: '#inicio', label: 'Início' },
  { href: '#cardapio', label: 'Cardápio' },
  { href: '#sobre', label: 'Sobre' },
  { href: '#contato', label: 'Contato' },
];

export function Header() {
  const { count, setOpen, bump } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
  }, [menuOpen]);

  return (
    <>
      <header className={`fixed inset-x-0 top-0 z-50 bg-ink-950 transition-[border-color] ${scrolled || menuOpen ? 'border-b border-ink-700' : 'border-b border-transparent'}`}>
        <div className="container-x flex h-16 items-center justify-between gap-6">
          <a href="#inicio" aria-label="Luciano Burger — início" onClick={() => setMenuOpen(false)}>
            <Wordmark />
          </a>

          <nav className="hidden items-center gap-8 md:flex" aria-label="Principal">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="text-[13px] font-semibold uppercase tracking-[.14em] text-paper-dim transition-colors hover:text-paper">
                {n.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-1 sm:gap-3">
            <button onClick={openWhatsappGreeting} className="grid h-11 w-11 place-items-center text-paper md:hidden" aria-label="Falar no WhatsApp">
              <MessageCircle className="h-5 w-5" />
            </button>
            <button
              onClick={() => setOpen(true)}
              className="relative flex h-11 items-center gap-2 px-2 text-paper transition-colors hover:text-mustard"
              aria-label={`Abrir carrinho (${count} ${count === 1 ? 'item' : 'itens'})`}
            >
              <ShoppingBag className="h-5 w-5" />
              <span className="hidden text-[13px] font-semibold uppercase tracking-[.14em] lg:inline">Pedido</span>
              {count > 0 && (
                <span key={bump} className="animate-bump grid h-5 min-w-5 place-items-center rounded-full bg-mustard px-1 text-[11px] font-bold text-ink-950">
                  {count}
                </span>
              )}
            </button>
            <a href="#cardapio" className="btn-mustard hidden !min-h-[42px] !px-5 sm:inline-flex">
              Faça seu pedido
            </a>
            <button
              className="grid h-11 w-11 place-items-center text-paper md:hidden"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
            >
              {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </header>

      <div
        id="mobile-menu"
        className={`fixed inset-x-0 bottom-0 top-16 z-50 overflow-y-auto bg-ink-950 transition-opacity duration-200 md:hidden ${menuOpen ? 'visible opacity-100' : 'invisible opacity-0'}`}
      >
        <nav className="container-x flex flex-col pt-4" aria-label="Menu mobile">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} onClick={() => setMenuOpen(false)} className="display border-b border-ink-700 py-5 text-[44px] text-paper">
              {n.label}
            </a>
          ))}
          <a href="#cardapio" onClick={() => setMenuOpen(false)} className="btn-mustard mt-8 w-full">
            Faça seu pedido
          </a>
        </nav>
      </div>
    </>
  );
}
