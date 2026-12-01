/** Logotipo tipográfico provisório — substitua por um arquivo oficial se houver. */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <span className="grid h-10 w-10 place-items-center rounded-full border-2 border-flame-500 font-display text-xl leading-none text-white">LB</span>
      <span className="flex flex-col font-display leading-[.85] tracking-wider text-white">
        <span className="text-[22px]">LUCIANO</span>
        <span className="text-[15px] tracking-[.32em] text-flame-400">BURGER</span>
      </span>
    </span>
  );
}
