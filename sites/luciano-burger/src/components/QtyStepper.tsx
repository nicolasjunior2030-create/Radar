import { Minus, Plus } from 'lucide-react';

export function QtyStepper({ value, onDec, onInc, size = 'md', label }: { value: number; onDec: () => void; onInc: () => void; size?: 'sm' | 'md'; label: string }) {
  const b = size === 'sm' ? 'h-9 w-9' : 'h-12 w-12';
  return (
    <div className="inline-flex items-center rounded-full border border-white/10 bg-ink-850">
      <button onClick={onDec} className={`${b} grid place-items-center rounded-full text-zinc-300 transition hover:bg-white/10 hover:text-white active:scale-90`} aria-label={`Diminuir quantidade de ${label}`}>
        <Minus className="h-4 w-4" />
      </button>
      <span className={`min-w-8 text-center font-extrabold text-white ${size === 'sm' ? 'text-sm' : 'text-base'}`} aria-live="polite">{value}</span>
      <button onClick={onInc} className={`${b} grid place-items-center rounded-full text-zinc-300 transition hover:bg-white/10 hover:text-white active:scale-90`} aria-label={`Aumentar quantidade de ${label}`}>
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
