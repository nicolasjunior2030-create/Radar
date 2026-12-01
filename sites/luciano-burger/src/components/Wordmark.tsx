/** Logotipo tipográfico provisório — substitua pelo oficial se houver. */
export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`display flex items-baseline gap-1.5 text-[26px] text-paper ${className}`}>
      Luciano <span className="text-mustard">Burger</span>
    </span>
  );
}
