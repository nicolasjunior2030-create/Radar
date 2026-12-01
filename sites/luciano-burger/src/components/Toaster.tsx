import { CheckCircle2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { onToast } from '../lib/toast.ts';

export function Toaster() {
  const [msg, setMsg] = useState<{ text: string; id: number } | null>(null);
  useEffect(() => onToast((text) => setMsg({ text, id: Date.now() })), []);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2600);
    return () => clearTimeout(t);
  }, [msg]);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-20 z-[80] flex justify-center px-4 md:top-auto md:bottom-8">
      {msg && (
        <div key={msg.id} className="flex max-w-md items-center gap-3 rounded-2xl border border-white/10 bg-ink-800/95 px-4 py-3 text-sm font-semibold text-white shadow-card backdrop-blur" style={{ animation: 'toastIn .35s ease' }}>
          <CheckCircle2 className="h-5 w-5 shrink-0 text-flame-400" />
          {msg.text}
        </div>
      )}
      <style>{'@keyframes toastIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}'}</style>
    </div>
  );
}
