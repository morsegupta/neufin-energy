"use client";

import { PlugZap } from "lucide-react";
import { Chip } from "@/components/ui/status";
import { useAppStore } from "@/lib/data/store";
import { utilityLabel } from "@/lib/data/fixtures";

export function useExchangeContext() {
  const conn = useAppStore((s) => s.connections.find((c) => c.id === s.exchange.connectionId) ?? null);
  const site = useAppStore((s) => (conn ? s.sites.find((x) => x.id === conn.siteId) ?? null : null));
  const business = useAppStore((s) => (site ? s.businesses.find((b) => b.id === site.businessId) ?? null : null));
  return { conn, site, business };
}

export function ConnectionSummary({ compact }: { compact?: boolean }) {
  const { conn, site } = useExchangeContext();
  if (!conn) return null;
  const [short, long] = utilityLabel(conn.utility).split(" — ");
  return (
    <div className="flex items-center gap-3 rounded-[20px] bg-card p-4 shadow-[var(--shadow-card)]">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
        <PlugZap className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold text-ink">
          {short} <span className="tabular font-medium text-ink-2">{conn.maskedReference}</span>
        </p>
        <p className="truncate text-[13px] text-ink-2">
          {site?.name ?? "Unknown site"}
          {!compact && long ? ` · ${long}` : ""} · {conn.connectionType}
        </p>
      </div>
      {conn.status === "unsupported" ? (
        <Chip tone="warning">Not enabled</Chip>
      ) : conn.status === "active" ? (
        <Chip tone="success">Active</Chip>
      ) : (
        <Chip tone="neutral">Pending</Chip>
      )}
    </div>
  );
}
