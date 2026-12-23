import type { BillRecord, Connection, EnergyRecord, Site } from "@/lib/types";
import { formatInrChange } from "@/lib/utils/format";
import { buildPortfolio, type AttentionItem, type DataSet } from "./analytics";
import { previousMonth, reportingMonth } from "./periods";
import { reconcile, type ReconciliationResult } from "./reconciliation";
import { calculateScope2 } from "./scope2";
import type { EmissionsFactor } from "@/lib/types";

export type BillCheck = { connection: Connection; bill: BillRecord; result: ReconciliationResult };

/** Reconciles the bill on file for each connection in a month. */
export function billChecks(connections: Connection[], bills: BillRecord[], records: EnergyRecord[], month: string): BillCheck[] {
  return connections.flatMap((connection) => {
    const bill = bills
      .filter((b) => b.connectionId === connection.id && reportingMonth(b.periodEnd) === month)
      .sort((a, b) => b.periodEnd.localeCompare(a.periodEnd))[0];
    return bill ? [{ connection, bill, result: reconcile(bill, records) }] : [];
  });
}

export type BillHeadline = {
  bills: number;
  /** Bills with an amount and a meter record for exactly the same period. */
  checked: BillCheck[];
  /** Outside tolerance and billed above expected, biggest amount first. */
  over: BillCheck[];
  under: BillCheck[];
};

export function billHeadline(checks: BillCheck[]): BillHeadline {
  const checked = checks.filter((c) => c.result.status === "ready" && c.result.extraInr != null);
  const outside = checked.filter((c) => c.result.severity !== "within");
  return {
    bills: checks.length,
    checked,
    over: outside.filter((c) => c.result.extraInr! > 0).sort((a, b) => b.result.extraInr! - a.result.extraInr!),
    under: outside.filter((c) => c.result.extraInr! < 0).sort((a, b) => a.result.extraInr! - b.result.extraInr!),
  };
}

export function billAttention(headline: BillHeadline, sites: Site[]): AttentionItem[] {
  return headline.over.map(({ connection, result }) => ({
    id: `bill-${connection.id}`,
    siteId: connection.siteId,
    tone: "danger",
    title: `${sites.find((s) => s.id === connection.siteId)?.name ?? "Site"}: billed ${formatInrChange(result.extraInr!).slice(1)} above expected`,
    detail: `${Math.round(result.differenceKwh!).toLocaleString("en-IN")} kWh more billed than the meter recorded. Check it before you pay.`,
    href: `/insights/bill-reconciliation?connection=${connection.id}`,
  }));
}

export type EmissionsChange =
  | { comparable: true; month: string; prevMonth: string; current: number; previous: number; delta: number; pct: number; topSite: { name: string; delta: number } | null }
  | { comparable: false; month: string; prevMonth: string; current: number | null; reason: string };

/** Emissions in a month against the previous monthly reporting period, with the same sites and factor. */
export function emissionsChange(sites: Site[], connections: Connection[], month: string, data: DataSet, factor: EmissionsFactor): EmissionsChange {
  const prevMonth = previousMonth(month);
  const calc = (m: string) =>
    calculateScope2(
      buildPortfolio(sites, connections, { kind: "month", month: m }, data).rows.map((r) => ({ siteId: r.site.id, siteName: r.site.name, kwh: r.kwh, monthsCovered: r.monthsCovered, monthsExpected: r.monthsExpected })),
      factor,
    )!;
  const cur = calc(month);
  const prev = calc(prevMonth);
  const current = cur.sitesWithData ? cur.totalTonnes : null;
  const gap = [...cur.missing, ...prev.missing][0];
  if (!cur.sitesWithData || !prev.sitesWithData || gap) {
    return { comparable: false, month, prevMonth, current, reason: gap ? `${gap.siteName} has no data for one of the two months` : "No data to compare" };
  }
  const delta = cur.totalTonnes - prev.totalTonnes;
  const bySite = cur.rows
    .map((r) => ({ name: r.siteName, delta: r.tonnes! - (prev.rows.find((p) => p.siteId === r.siteId)?.tonnes ?? 0) }))
    .sort((a, b) => (delta >= 0 ? b.delta - a.delta : a.delta - b.delta));
  return { comparable: true, month, prevMonth, current: cur.totalTonnes, previous: prev.totalTonnes, delta, pct: (delta / prev.totalTonnes) * 100, topSite: bySite.length > 1 ? bySite[0] : null };
}
