import type { BillRecord, Connection, DataSource, EnergyRecord, Site } from "@/lib/types";
import { formatDateShort } from "@/lib/utils/format";
import { isCalendarMonth, previousMonth, reportingMonth } from "./periods";

/**
 * Consumption basis rule (documented assumption):
 *   For each connection and month, use billed units when a bill with units
 *   exists for that month (bills also carry cost, so ₹/kWh stays consistent);
 *   otherwise use the metered/credential record. Every figure carries its basis
 *   and provenance. A period is assigned to the month its end date falls in.
 */
export type ConnMonth = {
  kwh: number;
  basis: "billed" | "metered";
  costInr: number | null;
  source: DataSource;
  simulated: boolean;
  offCycle: boolean;
  periodStart: string;
  periodEnd: string;
};

export type DataSet = { bills: BillRecord[]; energyRecords: EnergyRecord[] };

export function connectionMonth(connectionId: string, monthKey: string, data: DataSet): ConnMonth | null {
  const monthBills = data.bills
    .filter((b) => b.connectionId === connectionId && reportingMonth(b.periodEnd) === monthKey)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const billWithUnits = monthBills.find((b) => b.billedUnitsKwh != null && b.billedUnitsKwh > 0);
  const billWithAmount = monthBills.find((b) => b.amountInr != null);
  if (billWithUnits) {
    return {
      kwh: billWithUnits.billedUnitsKwh!,
      basis: "billed",
      costInr: billWithUnits.amountInr ?? billWithAmount?.amountInr ?? null,
      source: billWithUnits.source,
      simulated: billWithUnits.source === "illustrative_demo",
      offCycle: !isCalendarMonth(billWithUnits.periodStart, billWithUnits.periodEnd),
      periodStart: billWithUnits.periodStart,
      periodEnd: billWithUnits.periodEnd,
    };
  }
  const rec = data.energyRecords
    .filter((r) => r.connectionId === connectionId && reportingMonth(r.periodEnd) === monthKey)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  if (!rec) return null;
  return {
    kwh: rec.consumptionKwh,
    basis: "metered",
    costInr: billWithAmount?.amountInr ?? null,
    source: rec.source,
    simulated: rec.simulated,
    offCycle: !isCalendarMonth(rec.periodStart, rec.periodEnd),
    periodStart: rec.periodStart,
    periodEnd: rec.periodEnd,
  };
}

export type SiteMonth = {
  kwh: number | null;
  costInr: number | null;
  costComplete: boolean;
  basis: "billed" | "metered" | "mixed" | null;
  sources: DataSource[];
  simulated: boolean;
  offCycle: boolean;
  cycleLabel?: string;
  connectionsWithData: number;
  connectionsTotal: number;
};

export function siteMonth(siteId: string, connections: Connection[], monthKey: string, data: DataSet): SiteMonth {
  const conns = connections.filter((c) => c.siteId === siteId);
  const parts = conns.map((c) => connectionMonth(c.id, monthKey, data)).filter((x): x is ConnMonth => x != null);
  if (!parts.length) {
    return { kwh: null, costInr: null, costComplete: false, basis: null, sources: [], simulated: false, offCycle: false, connectionsWithData: 0, connectionsTotal: conns.length };
  }
  const bases = new Set(parts.map((p) => p.basis));
  const costs = parts.map((p) => p.costInr);
  const offCyclePart = parts.find((p) => p.offCycle);
  return {
    kwh: parts.reduce((s, p) => s + p.kwh, 0),
    costInr: costs.some((c) => c != null) ? costs.reduce<number>((s, c) => s + (c ?? 0), 0) : null,
    costComplete: costs.every((c) => c != null),
    basis: bases.size > 1 ? "mixed" : parts[0].basis,
    sources: [...new Set(parts.map((p) => p.source))],
    simulated: parts.some((p) => p.simulated),
    offCycle: !!offCyclePart,
    cycleLabel: offCyclePart ? `${formatDateShort(offCyclePart.periodStart)} – ${formatDateShort(offCyclePart.periodEnd)}` : undefined,
    connectionsWithData: parts.length,
    connectionsTotal: conns.length,
  };
}

export type PeriodSelection = { kind: "month"; month: string } | { kind: "range"; months: string[]; label: string };

export function periodMonths(p: PeriodSelection): string[] {
  return p.kind === "month" ? [p.month] : p.months;
}

export type SiteRow = {
  site: Site;
  kwh: number | null;
  costInr: number | null;
  costComplete: boolean;
  basis: SiteMonth["basis"];
  sources: DataSource[];
  simulated: boolean;
  offCycle: boolean;
  cycleLabel?: string;
  monthsCovered: number;
  monthsExpected: number;
  missingMonths: string[];
  mom: { pct: number; prevKwh: number; basisDiffers: boolean } | null;
  ratePerKwh: number | null;
  sharePct: number | null;
  connectionsTotal: number;
};

export type Portfolio = {
  rows: SiteRow[];
  totals: { kwh: number; costInr: number; costSites: number; sitesWithData: number; sitesTotal: number; costComplete: boolean };
  flags: { offCycle: boolean; mixedBasis: boolean; missing: boolean };
};

export function buildPortfolio(sites: Site[], connections: Connection[], period: PeriodSelection, data: DataSet): Portfolio {
  const months = periodMonths(period);
  const rows: SiteRow[] = sites.map((site) => {
    const per = months.map((m) => ({ m, v: siteMonth(site.id, connections, m, data) }));
    const covered = per.filter((x) => x.v.kwh != null);
    const kwh = covered.length ? covered.reduce((s, x) => s + (x.v.kwh ?? 0), 0) : null;
    const withCost = per.filter((x) => x.v.costInr != null);
    const costInr = withCost.length ? withCost.reduce((s, x) => s + (x.v.costInr ?? 0), 0) : null;
    const costComplete = covered.length > 0 && covered.every((x) => x.v.costInr != null && x.v.costComplete);
    const bases = new Set(covered.map((x) => x.v.basis));
    const basis: SiteMonth["basis"] = covered.length === 0 ? null : bases.size > 1 || bases.has("mixed") ? "mixed" : (covered[0].v.basis as SiteMonth["basis"]);
    const offCyclePart = covered.find((x) => x.v.offCycle);
    let mom: SiteRow["mom"] = null;
    if (period.kind === "month" && kwh != null) {
      const prev = siteMonth(site.id, connections, previousMonth(period.month), data);
      if (prev.kwh != null && prev.kwh > 0) {
        mom = { pct: ((kwh - prev.kwh) / prev.kwh) * 100, prevKwh: prev.kwh, basisDiffers: prev.basis !== per[0].v.basis };
      }
    }
    return {
      site,
      kwh,
      costInr,
      costComplete,
      basis,
      sources: [...new Set(covered.flatMap((x) => x.v.sources))],
      simulated: covered.some((x) => x.v.simulated),
      offCycle: !!offCyclePart,
      cycleLabel: offCyclePart?.v.cycleLabel,
      monthsCovered: covered.length,
      monthsExpected: months.length,
      missingMonths: per.filter((x) => x.v.kwh == null).map((x) => x.m),
      mom,
      ratePerKwh: costInr != null && kwh && costComplete ? costInr / kwh : null,
      sharePct: null,
      connectionsTotal: connections.filter((c) => c.siteId === site.id).length,
    };
  });
  const totalKwh = rows.reduce((s, r) => s + (r.kwh ?? 0), 0);
  for (const r of rows) r.sharePct = r.kwh != null && totalKwh > 0 ? (r.kwh / totalKwh) * 100 : null;
  rows.sort((a, b) => (b.kwh ?? -1) - (a.kwh ?? -1));
  const costRows = rows.filter((r) => r.costInr != null);
  return {
    rows,
    totals: {
      kwh: totalKwh,
      costInr: costRows.reduce((s, r) => s + (r.costInr ?? 0), 0),
      costSites: costRows.length,
      sitesWithData: rows.filter((r) => r.kwh != null).length,
      sitesTotal: rows.length,
      costComplete: rows.every((r) => r.kwh == null || r.costComplete),
    },
    flags: {
      offCycle: rows.some((r) => r.offCycle),
      mixedBasis: rows.some((r) => r.basis === "mixed") || new Set(rows.filter((r) => r.basis).map((r) => r.basis)).size > 1,
      missing: rows.some((r) => r.missingMonths.length > 0),
    },
  };
}

export type AttentionItem = { id: string; siteId?: string; tone: "danger" | "warning" | "info"; title: string; detail: string; href?: string };

export const MOM_ALERT_PCT = 10;

export function attentionItems(p: Portfolio, periodLabel: string): AttentionItem[] {
  const items: AttentionItem[] = [];
  for (const r of p.rows) {
    const name = r.site.name;
    if (r.kwh == null) {
      items.push({ id: `nodata-${r.site.id}`, siteId: r.site.id, tone: "danger", title: `${name}: no data for ${periodLabel}`, detail: r.connectionsTotal ? "No bill or meter record covers this period. It isn't counted as zero." : "This site has no electricity connection yet." });
      continue;
    }
    if (r.missingMonths.length) {
      items.push({ id: `missing-${r.site.id}`, siteId: r.site.id, tone: "warning", title: `${name}: ${r.missingMonths.length} month${r.missingMonths.length > 1 ? "s" : ""} missing`, detail: "Totals for this site cover only the months with data." });
    }
    if (r.mom && r.mom.pct > MOM_ALERT_PCT) {
      items.push({ id: `mom-${r.site.id}`, siteId: r.site.id, tone: "warning", title: `${name}: up ${r.mom.pct.toFixed(1)}% on last month`, detail: "Consumption rose faster than the 10% alert threshold. Check production volume or equipment changes." });
    }
    if (r.costInr == null) {
      items.push({ id: `cost-${r.site.id}`, siteId: r.site.id, tone: "info", title: `${name}: cost unavailable`, detail: "No bill for this period. Add one in Bill reconciliation to see cost." , href: "/insights/bill-reconciliation" });
    }
    if (r.offCycle) {
      items.push({ id: `cycle-${r.site.id}`, siteId: r.site.id, tone: "info", title: `${name}: billing cycle isn't a calendar month`, detail: `Its bill runs ${r.cycleLabel ?? "off-cycle"}. Comparisons with other sites are approximate.` });
    }
    if (r.mom?.basisDiffers) {
      items.push({ id: `basis-${r.site.id}`, siteId: r.site.id, tone: "info", title: `${name}: month-on-month mixes sources`, detail: "This month uses billed units; last month uses the meter record." });
    }
  }
  const order = { danger: 0, warning: 1, info: 2 } as const;
  return items.sort((a, b) => order[a.tone] - order[b.tone]);
}

export type TrendPoint = { month: string; kwh: number | null; sitesWithData: number; sitesTotal: number };

export function trendSeries(siteIds: string[], connections: Connection[], months: readonly string[], data: DataSet): TrendPoint[] {
  return months.map((m) => {
    const vals = siteIds.map((id) => siteMonth(id, connections, m, data).kwh);
    const present = vals.filter((v): v is number => v != null);
    return { month: m, kwh: present.length ? present.reduce((s, v) => s + v, 0) : null, sitesWithData: present.length, sitesTotal: siteIds.length };
  });
}
