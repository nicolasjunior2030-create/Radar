import { Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import { onToast } from '../lib/toast.ts';

export function Toaster() {
  const [msg, setMsg] = useState<{ text: string; id: number } | null>(null);
  useEffect(() => onToast((text) => setMsg({ text, id: Date.now() })), []);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2400);
    return () => clearTimeout(t);
  }, [msg]);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-20 z-[80] flex justify-center px-4">
      {msg && (
        <div key={msg.id} className="flex max-w-md items-center gap-3 bg-paper px-4 py-3 text-sm font-semibold text-ink-950 shadow-2xl" style={{ animation: 'sheetUp .25s ease' }}>
          <span className="grid h-6 w-6 shrink-0 place-items-center bg-mustard"><Check className="h-4 w-4" strokeWidth={3} /></span>
          {msg.text}
        </div>
      )}
    </div>
  );
}
