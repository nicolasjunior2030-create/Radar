import { Menu, ShoppingBag, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useCart } from '../context/CartContext.tsx';
import { Logo } from './Logo.tsx';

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
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
  }, [menuOpen]);

  return (
    <>
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${scrolled || menuOpen ? 'border-b border-white/[.06] bg-ink-950/85 backdrop-blur-xl' : 'bg-transparent'}`}>
      <div className="container-x flex h-[72px] items-center justify-between gap-4">
        <a href="#inicio" aria-label="Luciano Burger — início" onClick={() => setMenuOpen(false)}>
          <Logo />
        </a>

        <nav className="hidden items-center gap-9 md:flex" aria-label="Principal">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="group relative text-[13px] font-bold uppercase tracking-[.16em] text-zinc-300 transition hover:text-white">
              {n.label}
              <span className="absolute -bottom-1.5 left-0 h-0.5 w-0 bg-flame-500 transition-all duration-300 group-hover:w-full" />
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={() => setOpen(true)}
            className="relative grid h-11 w-11 place-items-center rounded-full border border-white/10 text-white transition hover:border-flame-500/60 hover:bg-white/5"
            aria-label={`Abrir carrinho (${count} ${count === 1 ? 'item' : 'itens'})`}
          >
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && (
              <span key={bump} className="absolute -right-1 -top-1 grid h-5 min-w-5 animate-pop place-items-center rounded-full bg-flame-500 px-1 text-[11px] font-extrabold text-white">
                {count}
              </span>
            )}
          </button>
          <a href="#cardapio" className="btn-primary hidden !min-h-[44px] !px-5 sm:inline-flex">
            Faça seu pedido
          </a>
          <button
            className="grid h-11 w-11 place-items-center rounded-full border border-white/10 text-white md:hidden"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
    </header>

      {/* Menu mobile (fora do header: backdrop-filter quebraria o position:fixed) */}
      <div
        id="mobile-menu"
        className={`fixed inset-x-0 bottom-0 top-[72px] z-50 overflow-y-auto bg-ink-950 transition-all duration-300 md:hidden ${menuOpen ? 'visible opacity-100' : 'invisible opacity-0'}`}
      >
        <nav className="container-x flex flex-col gap-1 pt-6" aria-label="Menu mobile">
          {NAV.map((n, i) => (
            <a
              key={n.href}
              href={n.href}
              onClick={() => setMenuOpen(false)}
              className={`flex items-center justify-between border-b border-white/[.06] py-5 font-display text-4xl tracking-wide text-white transition-all duration-500 ${menuOpen ? 'translate-x-0 opacity-100' : '-translate-x-4 opacity-0'}`}
              style={{ transitionDelay: menuOpen ? `${80 + i * 60}ms` : '0ms' }}
            >
              {n.label}
              <span className="font-sans text-xs font-bold text-flame-400">0{i + 1}</span>
            </a>
          ))}
          <a href="#cardapio" onClick={() => setMenuOpen(false)} className="btn-primary mt-8 w-full text-base">
            Faça seu pedido
          </a>
        </nav>
      </div>
    </>
  );
}
