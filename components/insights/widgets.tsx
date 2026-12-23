"use client";

import Link from "next/link";
import { Building2, ChevronRight, Leaf, ReceiptText, type LucideIcon } from "lucide-react";
import { headlineText, type HeadlineTone } from "@/components/ui/headline";
import { buildPortfolio, rankByCostChange } from "@/lib/calculations/analytics";
import { billChecks, billHeadline, emissionsChange } from "@/lib/calculations/insights";
import { ILLUSTRATIVE_FACTOR, LATEST_MONTH } from "@/lib/data/fixtures";
import { useBusinessScope } from "@/lib/data/selectors";
import { cn, formatInrChange, formatTonnes, monthShort } from "@/lib/utils/format";

/** One finding per card: title and a short description on the left, the one number on the right. */
function Widget({ href, icon: Icon, title, value, tone, text }: { href: string; icon: LucideIcon; title: string; value: string; tone: HeadlineTone; text: string }) {
  return (
    <li>
      <Link href={href} className="group flex h-full items-center gap-3 rounded-[var(--radius-card)] bg-card py-5 pl-4 pr-3 shadow-[var(--shadow-card)] transition-[box-shadow,transform] duration-150 hover:shadow-[var(--shadow-float)] active:scale-[0.99]">
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-[15px] font-semibold text-ink">
            <Icon className="size-4 shrink-0 text-primary" aria-hidden />
            {title}
          </span>
          <span className="mt-1 block text-[13px] leading-snug text-ink-2">{text}</span>
        </span>
        <span className={cn("tabular shrink-0 whitespace-nowrap text-right font-semibold tracking-[-0.03em]", tone === "muted" ? "text-[14px] tracking-normal" : "text-[24px]", headlineText[tone])}>{value}</span>
        <ChevronRight className="size-4 shrink-0 text-ink-3 transition-colors group-hover:text-primary" aria-hidden />
      </Link>
    </li>
  );
}

function BillWidget() {
  const { sites, connections, bills, energyRecords } = useBusinessScope();
  const h = billHeadline(billChecks(connections, bills, energyRecords, LATEST_MONTH));
  const top = h.over[0] ?? h.under[0];
  const base = { href: "/insights/bill-reconciliation", icon: ReceiptText, title: "Bill reconciliation" };
  const month = monthShort(LATEST_MONTH);
  if (!top) {
    if (!h.checked.length)
      return <Widget {...base} value={h.bills ? "Not checked" : "Add a bill"} tone="muted" text={h.bills ? "No meter record to check against" : `No ${month} bill to check yet`} />;
    return <Widget {...base} value="₹0" tone="good" text="Billed as expected" />;
  }
  const { connection, result } = top;
  const over = result.extraInr! > 0;
  const site = sites.find((s) => s.id === connection.siteId)?.name ?? "Site";
  return (
    <Widget
      {...base}
      href={`${base.href}?connection=${connection.id}`}
      value={formatInrChange(result.extraInr!)}
      tone={over ? "loss" : "neutral"}
      text={`${site} billed ${over ? "above" : "below"} expected`}
    />
  );
}

function SitesWidget() {
  const { sites, connections, bills, energyRecords } = useBusinessScope();
  const base = { href: "/insights/multi-site", icon: Building2, title: "Multi-site analytics" };
  if (sites.length < 2) return <Widget {...base} value="Add a site" tone="muted" text="Compare cost changes across sites" />;
  const ranked = rankByCostChange(buildPortfolio(sites, connections, { kind: "month", month: LATEST_MONTH }, { bills, energyRecords }).rows).filter((r) => r.costChange);
  const top = ranked[0];
  if (!top) return <Widget {...base} value="Add bills" tone="muted" text="Needs two months of bills" />;
  const c = top.costChange!;
  return (
    <Widget
      {...base}
      value={formatInrChange(c.inr)}
      tone={c.inr > 0 ? "loss" : "good"}
      text={`${top.site.name} ${c.inr > 0 ? "cost rose the most" : "saved the least"}`}
    />
  );
}

function Scope2Widget() {
  const { sites, connections, bills, energyRecords } = useBusinessScope();
  const e = emissionsChange(sites, connections, LATEST_MONTH, { bills, energyRecords }, ILLUSTRATIVE_FACTOR);
  const base = { href: "/insights/scope-2", icon: Leaf, title: "Scope 2 reporting" };
  if (!e.comparable) return <Widget {...base} value={e.current != null ? formatTonnes(e.current) : "No data yet"} tone="muted" text="No earlier report to compare" />;
  return (
    <Widget
      {...base}
      value={`${e.delta > 0 ? "+" : e.delta < 0 ? "−" : ""}${formatTonnes(Math.abs(e.delta))}`}
      tone={e.delta > 0 ? "loss" : "good"}
      text={`Emissions ${e.delta > 0 ? "up" : e.delta < 0 ? "down" : "unchanged"} since last report`}
    />
  );
}

export function InsightWidgets() {
  return (
    <ul className="grid gap-3 lg:grid-cols-3">
      <BillWidget />
      <SitesWidget />
      <Scope2Widget />
    </ul>
  );
}
