import type { EmissionsFactor } from "@/lib/types";

/** Scope 2 (location-based) tCO₂e = kWh × kgCO₂e/kWh ÷ 1,000 */
export function emissionsTonnes(kwh: number, kgPerKwh: number): number {
  return (kwh * kgPerKwh) / 1000;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export type Scope2Input = { siteId: string; siteName: string; kwh: number | null; monthsCovered: number; monthsExpected: number };

export type Scope2Row = Scope2Input & { tonnes: number | null; sharePct: number | null };

export type Scope2Result = {
  rows: Scope2Row[];
  totalKwh: number;
  totalTonnes: number;
  sitesWithData: number;
  sitesSelected: number;
  complete: boolean;
  missing: { siteName: string; months: number }[];
};

/**
 * Site tonnes are rounded to 0.01 t before summing, so the displayed site
 * figures always add up exactly to the displayed total. Missing data is never
 * treated as zero: sites without data are excluded and listed as missing.
 */
export function calculateScope2(inputs: Scope2Input[], factor: EmissionsFactor | null): Scope2Result | null {
  if (!factor || !(factor.kgCo2ePerKwh > 0)) return null;
  const rows: Scope2Row[] = inputs.map((r) => ({
    ...r,
    tonnes: r.kwh == null ? null : round2(emissionsTonnes(r.kwh, factor.kgCo2ePerKwh)),
    sharePct: null,
  }));
  const totalTonnes = round2(rows.reduce((s, r) => s + (r.tonnes ?? 0), 0));
  const totalKwh = rows.reduce((s, r) => s + (r.kwh ?? 0), 0);
  for (const r of rows) r.sharePct = r.tonnes == null || totalTonnes === 0 ? null : (r.tonnes / totalTonnes) * 100;
  const missing = inputs
    .filter((r) => r.kwh == null || r.monthsCovered < r.monthsExpected)
    .map((r) => ({ siteName: r.siteName, months: r.monthsExpected - r.monthsCovered }));
  return {
    rows,
    totalKwh,
    totalTonnes,
    sitesWithData: rows.filter((r) => r.kwh != null).length,
    sitesSelected: rows.length,
    complete: missing.length === 0,
    missing,
  };
}
