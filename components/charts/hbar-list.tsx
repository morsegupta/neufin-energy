import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/format";

export type HBarRow = {
  key: string;
  label: string;
  value: number | null;
  display: string;
  sub?: ReactNode;
  href?: string;
  highlight?: boolean;
  missingText?: string;
};

/**
 * Horizontal bar comparison rendered as an HTML list: values are always
 * visible (no hover needed on touch), bars scale to the largest value, and
 * missing values are shown as missing rather than as zero.
 */
export function HBarList({ title, unit, period, rows, summary, className }: { title: string; unit: string; period: string; rows: HBarRow[]; summary: string; className?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value ?? 0));
  return (
    <figure className={cn("rounded-[var(--radius-card)] bg-card p-4 shadow-[var(--shadow-card)] sm:p-5", className)}>
      <figcaption>
        <p className="text-[15px] font-semibold text-ink">{title}</p>
        <p className="text-[12.5px] text-ink-2">
          {unit} · {period}
        </p>
      </figcaption>
      <ul className="mt-4 space-y-3.5">
        {rows.map((r) => {
          const inner = (
            <>
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate text-[14px] font-medium text-ink">{r.label}</span>
                <span className={cn("tabular shrink-0 text-[14px] font-semibold", r.value == null ? "text-ink-2" : "text-ink")}>{r.value == null ? r.missingText ?? "No data" : r.display}</span>
              </div>
              <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-surface">
                {r.value != null && (
                  <div className={cn("h-full rounded-full", r.highlight ? "bg-primary" : "bg-[#9DBDF9]")} style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} />
                )}
              </div>
              {r.sub && <div className="mt-1 text-[12.5px] text-ink-2">{r.sub}</div>}
            </>
          );
          return (
            <li key={r.key}>
              {r.href ? (
                <Link href={r.href} className="-mx-2 block rounded-xl px-2 py-1 hover:bg-surface">
                  {inner}
                </Link>
              ) : (
                inner
              )}
            </li>
          );
        })}
      </ul>
      <p className="sr-only">{summary}</p>
    </figure>
  );
}
