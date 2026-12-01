import { Instagram } from 'lucide-react';
import { SITE } from '../config/site.ts';
import { Logo } from './Logo.tsx';

export function Footer() {
  return (
    <footer className="border-t border-white/[.06] pb-28 pt-10 md:pb-10">
      <div className="container-x flex flex-col items-center justify-between gap-6 text-center sm:flex-row sm:text-left">
        <Logo />
        <nav className="flex flex-wrap justify-center gap-6 text-sm font-semibold text-zinc-400" aria-label="Rodapé">
          <a href="#inicio" className="hover:text-white">Início</a>
          <a href="#cardapio" className="hover:text-white">Cardápio</a>
          <a href="#sobre" className="hover:text-white">Sobre</a>
          <a href="#contato" className="hover:text-white">Contato</a>
        </nav>
        <div className="flex items-center gap-4">
          {SITE.instagram && (
            <a href={`https://instagram.com/${SITE.instagram}`} target="_blank" rel="noreferrer" aria-label="Instagram" className="grid h-10 w-10 place-items-center rounded-full border border-white/10 text-zinc-300 hover:border-flame-500 hover:text-white">
              <Instagram className="h-4 w-4" />
            </a>
          )}
          <p className="text-xs text-zinc-500">© {new Date().getFullYear()} {SITE.name}</p>
        </div>
      </div>
    </footer>
  );
}
