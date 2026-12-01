export type CategoryId = 'hamburgueres' | 'especiais' | 'files' | 'porcoes' | 'bebidas' | 'adicionais';

/** Ilustração usada quando o produto não tem foto. */
export type ArtKind =
  | 'burger' | 'sandwich' | 'steak' | 'toast' | 'fries' | 'plate'
  | 'can' | 'bottle' | 'juice' | 'water' | 'beer' | 'extra';

export interface ProductOption {
  label: string;
  /** null = valor a consultar */
  price: number | null;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  category: CategoryId;
  /** null = "Consultar valor". Ignorado quando há `options`. */
  price: number | null;
  options?: ProductOption[];
  image?: string;
  art: ArtKind;
  available: boolean;
  featured?: boolean;
}

export interface Category {
  id: CategoryId;
  label: string;
  short: string;
}

export interface CartLine {
  key: string;
  productId: string;
  name: string;
  option?: string;
  /** null = valor a consultar */
  unitPrice: number | null;
  extras: string[];
  note: string;
  qty: number;
  image?: string;
  art: ArtKind;
  description?: string;
}
