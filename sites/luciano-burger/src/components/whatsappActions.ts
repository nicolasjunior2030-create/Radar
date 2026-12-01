import { greetingLink } from '../lib/whatsapp.ts';
import { toast } from '../lib/toast.ts';

/** Abre o WhatsApp da loja — ou avisa que o número ainda não foi configurado. */
export function openWhatsappGreeting() {
  const link = greetingLink();
  if (!link) {
    toast('WhatsApp da loja ainda não configurado. Monte seu pedido pelo cardápio.');
    document.getElementById('cardapio')?.scrollIntoView({ behavior: 'smooth' });
    return;
  }
  window.open(link, '_blank', 'noopener');
}
