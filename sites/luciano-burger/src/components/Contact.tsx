import { Clock, Instagram, MapPin, MessageCircle } from 'lucide-react';
import { SITE, hasWhatsapp } from '../config/site.ts';
import { Reveal } from './Reveal.tsx';
import { openWhatsappGreeting } from './whatsappActions.ts';

export function Contact() {
  const items = [
    SITE.address && { icon: MapPin, label: 'Endereço', value: SITE.address, href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(SITE.address)}` },
    SITE.hours.length > 0 && { icon: Clock, label: 'Horário', value: SITE.hours.join(' · ') },
    SITE.instagram && { icon: Instagram, label: 'Instagram', value: `@${SITE.instagram}`, href: `https://instagram.com/${SITE.instagram}` },
  ].filter(Boolean) as { icon: typeof MapPin; label: string; value: string; href?: string }[];

  return (
    <section id="contato" className="relative py-20 sm:py-28" aria-labelledby="contato-title">
      <div className="container-x">
        <Reveal className="relative overflow-hidden rounded-[32px] border border-white/[.07] bg-ink-900 p-8 sm:p-12 lg:p-16">
          <div className="guides absolute inset-0 opacity-60" />
          <div className="absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-flame-500/25 blur-[100px]" />
          <div className="relative grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:items-center">
            <div>
              <span className="eyebrow">Contato</span>
              <h2 id="contato-title" className="section-title mt-4">
                Bateu a fome? <br />
                <span className="text-flame-500">Chama a gente.</span>
              </h2>
              <p className="mt-5 max-w-md text-zinc-300">Monte seu pedido pelo cardápio e finalize no WhatsApp — ou mande uma mensagem direto para tirar dúvidas.</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <button onClick={openWhatsappGreeting} className="btn bg-[#25D366] text-base text-ink-950 hover:brightness-105">
                  <MessageCircle className="h-5 w-5" /> {hasWhatsapp() ? 'Chamar no WhatsApp' : 'WhatsApp em breve'}
                </button>
                <a href="#cardapio" className="btn-ghost text-base">Ver cardápio</a>
              </div>
            </div>

            {items.length > 0 && (
              <ul className="grid gap-3">
                {items.map(({ icon: Icon, label, value, href }) => (
                  <li key={label}>
                    {(() => {
                      const inner = (
                        <>
                          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white/[.05] text-flame-400"><Icon className="h-5 w-5" /></span>
                          <span>
                            <span className="block text-xs font-bold uppercase tracking-[.16em] text-zinc-500">{label}</span>
                            <span className="block font-semibold text-white">{value}</span>
                          </span>
                        </>
                      );
                      const cls = 'flex items-center gap-4 rounded-2xl border border-white/[.07] bg-ink-950/60 p-4';
                      return href ? <a href={href} target="_blank" rel="noreferrer" className={`${cls} transition hover:border-flame-500/40`}>{inner}</a> : <div className={cls}>{inner}</div>;
                    })()}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
