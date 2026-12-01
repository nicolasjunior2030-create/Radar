import { SITE, hasWhatsapp } from '../config/site.ts';
import type { CartLine } from '../types.ts';
import { formatPrice } from './format.ts';

export interface CustomerInfo {
  name: string;
  mode: 'entrega' | 'retirada';
  address: string;
  notes: string;
}

/** Monta o texto do pedido enviado ao WhatsApp. */
export function buildOrderMessage(lines: CartLine[], subtotal: number, pendingCount: number, c: CustomerInfo) {
  const out: string[] = [`*Novo pedido — ${SITE.name}*`, ''];
  lines.forEach((l) => {
    const name = l.option ? `${l.name} (${l.option})` : l.name;
    const price = l.unitPrice === null ? 'consultar valor' : formatPrice(l.unitPrice * l.qty);
    out.push(`• ${l.qty}x ${name} — ${price}`);
    if (l.extras.length) out.push(`   + Adicionais: ${l.extras.join(', ')} (consultar valor)`);
    if (l.note.trim()) out.push(`   Obs.: ${l.note.trim()}`);
  });
  out.push('');
  out.push(`*Total: ${formatPrice(subtotal)}*`);
  if (pendingCount > 0) out.push(`_+ itens/adicionais com valor a confirmar_`);
  out.push('');
  if (c.name.trim()) out.push(`Nome: ${c.name.trim()}`);
  out.push(`Tipo: ${c.mode === 'entrega' ? 'Entrega' : 'Retirada no local'}`);
  if (c.mode === 'entrega' && c.address.trim()) out.push(`Endereço: ${c.address.trim()}`);
  if (c.notes.trim()) out.push(`Observações: ${c.notes.trim()}`);
  return out.join('\n');
}

/** Link wa.me para o número configurado em src/config/site.ts — `null` se não configurado. */
export function whatsappLink(text: string) {
  if (!hasWhatsapp()) return null;
  return `https://wa.me/${SITE.whatsappNumber}?text=${encodeURIComponent(text)}`;
}

export const greetingLink = () => whatsappLink(`Olá, ${SITE.name}! Gostaria de fazer um pedido.`);
