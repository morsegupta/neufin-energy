"use client";

import Link from "next/link";
import { Building2, CircleCheck, FileText, PlugZap, Receipt, ShieldOff, Sparkles, Upload, XCircle, type LucideIcon } from "lucide-react";
import type { ActivityItem } from "@/lib/types";
import { formatDateTime } from "@/lib/utils/format";

const ICONS: Record<ActivityItem["kind"], LucideIcon> = {
  business_created: Building2,
  site_created: Building2,
  connection_added: PlugZap,
  consent_granted: CircleCheck,
  consent_declined: ShieldOff,
  consent_revoked: ShieldOff,
  verification_failed: XCircle,
  transaction_completed: Receipt,
  bill_added: FileText,
  manual_upload: Upload,
  report_generated: FileText,
  sample_loaded: Sparkles,
};

export function ActivityList({ items }: { items: ActivityItem[] }) {
  if (!items.length) return <p className="rounded-[20px] bg-card px-4 py-4 text-[14px] text-ink-2 shadow-[var(--shadow-card)]">No activity yet.</p>;
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] bg-card shadow-[var(--shadow-card)]">
      {items.map((a) => {
        const Icon = ICONS[a.kind];
        const inner = (
          <>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface text-ink-2">
              <Icon className="size-4" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-medium text-ink">{a.title}</span>
              {a.detail && <span className="block truncate text-[12.5px] text-ink-2">{a.detail}</span>}
            </span>
            <time dateTime={a.createdAt} className="shrink-0 text-[12px] text-ink-2">
              {formatDateTime(a.createdAt).split(",")[0]}
            </time>
          </>
        );
        return (
          <li key={a.id}>
            {a.href ? (
              <Link href={a.href} className="flex items-center gap-3 px-4 py-3 hover:bg-surface">
                {inner}
              </Link>
            ) : (
              <div className="flex items-center gap-3 px-4 py-3">{inner}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
