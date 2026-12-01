import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from 'react';
import type { CartLine } from '../types.ts';

type Action =
  | { type: 'add'; line: Omit<CartLine, 'key'> }
  | { type: 'inc' | 'dec' | 'remove'; key: string }
  | { type: 'clear' };

const STORAGE_KEY = 'luciano-burger-cart-v1';

const lineKey = (l: Omit<CartLine, 'key' | 'qty'>) =>
  [l.productId, l.option ?? '', [...l.extras].sort().join('+'), l.note.trim().toLowerCase()].join('|');

function reducer(state: CartLine[], a: Action): CartLine[] {
  switch (a.type) {
    case 'add': {
      const key = lineKey(a.line);
      const found = state.find((l) => l.key === key);
      if (found) return state.map((l) => (l.key === key ? { ...l, qty: l.qty + a.line.qty } : l));
      return [...state, { ...a.line, key }];
    }
    case 'inc':
      return state.map((l) => (l.key === a.key ? { ...l, qty: l.qty + 1 } : l));
    case 'dec':
      return state.flatMap((l) => (l.key !== a.key ? [l] : l.qty > 1 ? [{ ...l, qty: l.qty - 1 }] : []));
    case 'remove':
      return state.filter((l) => l.key !== a.key);
    case 'clear':
      return [];
  }
}

function load(): CartLine[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as CartLine[]) : [];
    return Array.isArray(parsed) ? parsed.filter((l) => l && l.key && l.qty > 0) : [];
  } catch {
    return [];
  }
}

interface CartCtx {
  lines: CartLine[];
  count: number;
  /** Soma dos itens com preço conhecido. */
  subtotal: number;
  /** Quantidade de itens cujo valor precisa ser consultado. */
  pendingCount: number;
  open: boolean;
  bump: number;
  setOpen: (v: boolean) => void;
  add: (line: Omit<CartLine, 'key'>) => void;
  inc: (key: string) => void;
  dec: (key: string) => void;
  remove: (key: string) => void;
  clear: () => void;
}

const Ctx = createContext<CartCtx | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, dispatch] = useReducer(reducer, [], load);
  const [open, setOpen] = useState(false);
  const [bump, setBump] = useState(0);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      /* armazenamento indisponível (modo privado) — o carrinho segue funcionando em memória */
    }
  }, [lines]);

  const add = useCallback((line: Omit<CartLine, 'key'>) => {
    dispatch({ type: 'add', line });
    setBump((b) => b + 1);
  }, []);

  const value = useMemo<CartCtx>(() => {
    const count = lines.reduce((n, l) => n + l.qty, 0);
    const subtotal = lines.reduce((s, l) => s + (l.unitPrice ?? 0) * l.qty, 0);
    const pendingCount = lines.reduce((n, l) => n + (l.unitPrice === null || l.extras.length ? l.qty : 0), 0);
    return {
      lines, count, subtotal, pendingCount, open, bump, setOpen, add,
      inc: (key) => dispatch({ type: 'inc', key }),
      dec: (key) => dispatch({ type: 'dec', key }),
      remove: (key) => dispatch({ type: 'remove', key }),
      clear: () => dispatch({ type: 'clear' }),
    };
  }, [lines, open, bump, add]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useCart deve ser usado dentro de <CartProvider>');
  return c;
}
