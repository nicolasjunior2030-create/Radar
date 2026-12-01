import { Minus, Plus } from 'lucide-react';

export function QtyStepper({ value, onDec, onInc, size = 'md', label }: { value: number; onDec: () => void; onInc: () => void; size?: 'sm' | 'md'; label: string }) {
  const b = size === 'sm' ? 'h-9 w-9' : 'h-[50px] w-12';
  return (
    <div className="inline-flex items-center border border-ink-600">
      <button onClick={onDec} className={`${b} grid place-items-center text-paper-dim transition-colors hover:bg-ink-800 hover:text-paper`} aria-label={`Diminuir quantidade de ${label}`}>
        <Minus className="h-4 w-4" />
      </button>
      <span className={`min-w-8 text-center font-bold text-paper ${size === 'sm' ? 'text-sm' : 'text-base'}`} aria-live="polite">{value}</span>
      <button onClick={onInc} className={`${b} grid place-items-center text-paper-dim transition-colors hover:bg-ink-800 hover:text-paper`} aria-label={`Aumentar quantidade de ${label}`}>
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
