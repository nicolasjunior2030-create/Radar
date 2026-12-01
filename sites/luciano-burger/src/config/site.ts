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
   * ⚠️ AINDA NÃO CONFIGURADO. Formato: código do país + DDD + número, só dígitos.
   * Exemplo de formato (fictício): '5511999999999'
   */
  whatsappNumber: '',

  /** Usuário do Instagram sem @ (ex.: 'lucianoburger'). Vazio = oculto. */
  instagram: '',

  /** Endereço completo. Vazio = oculto. */
  address: '',

  /** Horário de funcionamento, uma linha por item. Vazio = oculto. */
  hours: [] as string[],
} as const;

export const hasWhatsapp = () => /^\d{10,15}$/.test(SITE.whatsappNumber);
