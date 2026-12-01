import { SITE } from '../config/site.ts';
import { Wordmark } from './Wordmark.tsx';

export function Footer() {
  return (
    <footer className="pb-28 pt-12 md:pb-12">
      <div className="container-x flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Wordmark className="!text-[34px]" />
          <p className="mt-3 text-sm text-paper-dim">WhatsApp {SITE.whatsappDisplay}</p>
        </div>
        <nav className="flex flex-wrap gap-x-7 gap-y-2 text-[13px] font-semibold uppercase tracking-[.14em] text-paper-dim" aria-label="Rodapé">
          <a href="#inicio" className="hover:text-paper">Início</a>
          <a href="#cardapio" className="hover:text-paper">Cardápio</a>
          <a href="#sobre" className="hover:text-paper">Sobre</a>
          <a href="#contato" className="hover:text-paper">Contato</a>
          {SITE.instagram && <a href={`https://instagram.com/${SITE.instagram}`} target="_blank" rel="noreferrer" className="hover:text-paper">Instagram</a>}
        </nav>
      </div>
      <div className="container-x mt-10 border-t border-ink-700 pt-6 text-xs text-paper-mute">© {new Date().getFullYear()} {SITE.name}. Todos os direitos reservados.</div>
    </footer>
  );
}
