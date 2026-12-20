import { cn } from "@/lib/utils/format";

export function Wordmark({ className, sub = true }: { className?: string; sub?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span aria-hidden className="relative flex size-8 items-center justify-center rounded-[10px] bg-primary">
        <svg viewBox="0 0 24 24" className="size-[18px] text-white" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 18V6l12 12V6" />
        </svg>
      </span>
      <span className="leading-none">
        <span className="block text-[17px] font-semibold tracking-[-0.02em] text-ink">Neufin</span>
        {sub && <span className="mt-0.5 block text-[11px] font-medium text-ink-2">Energy Intelligence</span>}
      </span>
    </span>
  );
}
