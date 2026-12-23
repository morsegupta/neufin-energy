import type { ReactNode } from "react";
import { cn } from "@/lib/utils/format";

export type HeadlineTone = "loss" | "good" | "neutral" | "muted";

export const headlineText: Record<HeadlineTone, string> = {
  loss: "text-loss",
  good: "text-success-ink",
  neutral: "text-ink",
  muted: "text-ink-2",
};

/** The one number a screen is about. It matches the number on the Insights card that opened it. */
export function Headline({ label, value, tone = "neutral", aside, children, className }: { label: ReactNode; value: ReactNode; tone?: HeadlineTone; aside?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <section data-testid="headline" className={cn("mb-4 rounded-[var(--radius-card)] bg-card p-5 shadow-[var(--shadow-card)]", className)}>
      <p className="text-[13.5px] font-medium text-ink-2">{label}</p>
      <p className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className={cn("tabular text-[36px] font-semibold leading-none tracking-[-0.03em]", headlineText[tone])}>{value}</span>
        {aside && <span className="text-[14px]">{aside}</span>}
      </p>
      {children && <div className="mt-3 text-[13.5px] leading-relaxed text-ink-2">{children}</div>}
    </section>
  );
}
