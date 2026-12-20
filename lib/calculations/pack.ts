import type { EnergyRecord } from "@/lib/types";
import { DEMO_MONTHS } from "@/lib/data/fixtures";
import { reportingMonth } from "./periods";
import { monthLabel } from "@/lib/utils/format";

export type PackInsights = {
  series: { month: string; kwh: number }[];
  latest: { month: string; kwh: number };
  total: number;
  months: number;
  missing: string[];
  observation: string;
};

/** Plain observations from the available monthly values only. No savings claims. */
export function packInsights(records: EnergyRecord[]): PackInsights | null {
  if (!records.length) return null;
  const byMonth = new Map<string, number>();
  for (const r of records) byMonth.set(reportingMonth(r.periodEnd), r.consumptionKwh);
  const series = [...byMonth.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, kwh]) => ({ month, kwh }));
  const latest = series[series.length - 1];
  const first = series[0];
  const prev = series.length > 1 ? series[series.length - 2] : null;
  const max = series.reduce((m, p) => (p.kwh > m.kwh ? p : m), series[0]);
  const total = series.reduce((s, p) => s + p.kwh, 0);
  const missing = DEMO_MONTHS.filter((m) => m >= first.month && m <= latest.month && !byMonth.has(m));

  const parts: string[] = [];
  if (prev) {
    const mom = ((latest.kwh - prev.kwh) / prev.kwh) * 100;
    parts.push(`${monthLabel(latest.month).split(" ")[0]} was ${Math.abs(mom).toFixed(1)}% ${mom >= 0 ? "higher" : "lower"} than ${monthLabel(prev.month).split(" ")[0]}.`);
  }
  if (series.length > 2) {
    const since = ((latest.kwh - first.kwh) / first.kwh) * 100;
    parts.push(
      max.month === latest.month
        ? `It was the highest month in the period, ${Math.abs(since).toFixed(1)}% ${since >= 0 ? "above" : "below"} ${monthLabel(first.month).split(" ")[0]}.`
        : `The highest month was ${monthLabel(max.month)} at ${max.kwh.toLocaleString("en-IN")} kWh.`,
    );
  }
  if (since3(series)) parts.push("Consumption rose month-on-month in four of the last five months — worth checking against production volumes.");
  return { series, latest, total, months: series.length, missing, observation: parts.join(" ") || "Only one month is available, so there's no trend yet." };
}

function since3(series: { kwh: number }[]): boolean {
  if (series.length < 6) return false;
  let ups = 0;
  for (let i = series.length - 5; i < series.length; i++) if (series[i].kwh > series[i - 1].kwh) ups++;
  return ups >= 4;
}
