import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/format";

export function MetricCard({
  icon: Icon,
  label,
  value,
  unit,
  sub,
  badge,
  className,
  muted,
}: {
  icon?: LucideIcon;
  label: string;
  value: ReactNode;
  unit?: string;
  sub?: ReactNode;
  badge?: ReactNode;
  className?: string;
  muted?: boolean;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col rounded-[var(--radius-card)] bg-card p-4 shadow-[var(--shadow-card)]", className)}>
      <div className="flex items-center gap-2">
        {Icon && (
          <span className="flex size-8 items-center justify-center rounded-full bg-primary-soft text-primary">
            <Icon className="size-4" aria-hidden />
          </span>
        )}
        <span className="text-[13px] text-ink-2">{label}</span>
      </div>
      <p className={cn("tabular mt-3 text-[24px] font-semibold leading-tight tracking-[-0.02em] sm:text-[26px]", muted ? "text-ink-3" : "text-ink")}>
        {value}
        {unit && <span className="ml-1 inline-block whitespace-nowrap text-[14px] font-medium tracking-normal text-ink-2">{unit}</span>}
      </p>
      {sub && <div className="mt-2 text-[12.5px] leading-snug text-ink-2">{sub}</div>}
      {badge && <div className="mt-2.5">{badge}</div>}
    </div>
  );
}

export function ChangeText({ pct, invert = false, className }: { pct: number; invert?: boolean; className?: string }) {
  const up = pct > 0.05;
  const down = pct < -0.05;
  const bad = invert ? down : up;
  return (
    <span className={cn("tabular font-medium", bad ? "text-danger-ink" : down || up ? "text-success-ink" : "text-ink-2", className)}>
      {up ? "↑" : down ? "↓" : "→"} {Math.abs(pct).toFixed(1)}%
      <span className="sr-only">{up ? " increase" : down ? " decrease" : " no change"}</span>
    </span>
  );
}
