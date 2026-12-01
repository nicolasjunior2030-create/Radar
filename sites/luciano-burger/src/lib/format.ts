const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const formatPrice = (value: number) => brl.format(value);

export const priceLabel = (value: number | null) => (value === null ? 'Consultar valor' : formatPrice(value));

/** Normaliza texto para busca sem acentos. */
export const normalize = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
