"use client";

import Link from "next/link";
import { AlertTriangle, ChevronRight, Info, XCircle } from "lucide-react";
import type { AttentionItem } from "@/lib/calculations/analytics";
import { cn } from "@/lib/utils/format";

export function AttentionList({ items, empty = "Nothing needs attention right now." }: { items: AttentionItem[]; empty?: string }) {
  if (!items.length) {
    return <p className="rounded-[20px] bg-card px-4 py-4 text-[14px] text-ink-2 shadow-[var(--shadow-card)]">{empty}</p>;
  }
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] bg-card shadow-[var(--shadow-card)]">
      {items.map((it) => {
        const Icon = it.tone === "danger" ? XCircle : it.tone === "warning" ? AlertTriangle : Info;
        const body = (
          <>
            <span
              className={cn(
                "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full",
                it.tone === "danger" ? "bg-danger-soft text-danger-ink" : it.tone === "warning" ? "bg-warning-soft text-warning-ink" : "bg-primary-soft text-primary",
              )}
            >
              <Icon className="size-4" aria-hidden />
              <span className="sr-only">{it.tone === "danger" ? "Problem" : it.tone === "warning" ? "Warning" : "Note"}: </span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-medium text-ink">{it.title}</span>
              <span className="mt-0.5 block text-[13px] leading-snug text-ink-2">{it.detail}</span>
            </span>
            {it.href && <ChevronRight className="mt-1.5 size-4 shrink-0 text-ink-3" aria-hidden />}
          </>
        );
        return (
          <li key={it.id}>
            {it.href ? (
              <Link href={it.href} className="flex gap-3 px-4 py-3.5 hover:bg-surface">
                {body}
              </Link>
            ) : (
              <div className="flex gap-3 px-4 py-3.5">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
