/**
 * ============================================================
 *  CONFIGURAÇÃO DA LUCIANO BURGER — edite somente este arquivo
 * ============================================================
 * Campos vazios ('') ficam ocultos no site automaticamente.
 * Nenhum destes dados foi inventado: preencha com as informações oficiais.
 */
export const SITE = {
  name: 'Luciano Burger',

  /**
   * WhatsApp oficial que recebe os pedidos.
   * Formato: código do país (55) + DDD + número, só dígitos.
   */
  whatsappNumber: '5584999190459',
  /** Como o número aparece escrito no site. */
  whatsappDisplay: '(84) 99919-0459',

  /** Usuário do Instagram sem @ (ex.: 'lucianoburger'). Vazio = oculto. */
  instagram: '',

  /** Endereço completo. Vazio = oculto. */
  address: '',

  /** Horário de funcionamento, uma linha por item. Vazio = oculto. */
  hours: [] as string[],
} as const;

export const hasWhatsapp = () => /^\d{10,15}$/.test(SITE.whatsappNumber);
