"use client";

import { FileText, Leaf, Sigma } from "lucide-react";
import { useEffect, useState } from "react";
import { HBarList } from "@/components/charts/hbar-list";
import { ResumeCard } from "@/components/home/resume-card";
import { PageHeader } from "@/components/layout/app-shell";
import { ReportRow, ReportSheet, toCsv } from "@/components/report/report-sheet";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/chips";
import { SelectField, TextField } from "@/components/ui/field";
import { EmptyState, Notice } from "@/components/ui/feedback";
import { Headline } from "@/components/ui/headline";
import { ChangeText } from "@/components/ui/metric";
import { Chip, ProvenanceBadge, provenanceOf } from "@/components/ui/status";
import { buildPortfolio, periodMonths } from "@/lib/calculations/analytics";
import { emissionsChange } from "@/lib/calculations/insights";
import { calculateScope2 } from "@/lib/calculations/scope2";
import { ILLUSTRATIVE_FACTOR } from "@/lib/data/fixtures";
import { useBusinessScope } from "@/lib/data/selectors";
import { useAppStore } from "@/lib/data/store";
import { PERIOD_OPTIONS, periodFrom } from "@/lib/periods-ui";
import type { EmissionsFactor } from "@/lib/types";
import { formatDateTime, formatNumber, formatTonnes, monthLabel } from "@/lib/utils/format";

const BOUNDARIES = ["Operational control", "Financial control", "Equity share"];

const tonnes = (n: number) => n.toLocaleString("en-IN", { minimumFractionDigits: 1, maximumFractionDigits: 2 });

export default function Scope2Page() {
  const completed = useAppStore((s) => s.onboarding.completed);
  const logReport = useAppStore((s) => s.logReport);
  const logFeatureView = useAppStore((s) => s.logFeatureView);
  const { business, sites, connections, bills, energyRecords } = useBusinessScope();
  const [periodValue, setPeriodValue] = useState(PERIOD_OPTIONS[0].value);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [boundary, setBoundary] = useState(BOUNDARIES[0]);
  const [confirmed, setConfirmed] = useState(false);
  const [factorMode, setFactorMode] = useState<"illustrative" | "custom">("illustrative");
  const [custom, setCustom] = useState({ value: "", year: "2026", source: "", url: "" });
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    logFeatureView("scope_2_reporting");
  }, [logFeatureView]);

  if (!completed) {
    return (
      <>
        <PageHeader title="Scope 2 reporting" back="/insights" />
        <ResumeCard />
      </>
    );
  }
  if (!sites.length) {
    return (
      <>
        <PageHeader title="Scope 2 reporting" back="/insights" />
        <EmptyState icon={Leaf} title="No sites yet" />
      </>
    );
  }

  const period = periodFrom(periodValue);
  const months = periodMonths(period.selection);
  const selectedSites = sites.filter((s) => !excluded.includes(s.id));
  const portfolio = buildPortfolio(selectedSites, connections, period.selection, { bills, energyRecords });

  const customValue = Number(custom.value);
  const customValid = custom.value.trim() !== "" && Number.isFinite(customValue) && customValue > 0 && customValue < 3 && custom.source.trim().length > 2 && /^\d{4}$/.test(custom.year);
  const factor: EmissionsFactor | null =
    factorMode === "illustrative"
      ? ILLUSTRATIVE_FACTOR
      : customValid
        ? { id: "ef_custom", geography: "As stated by the source", reportingYear: Number(custom.year), kgCo2ePerKwh: customValue, sourceName: custom.source.trim(), sourceUrl: custom.url.trim() || undefined, isIllustrative: false }
        : null;

  const result = calculateScope2(
    portfolio.rows.map((r) => ({ siteId: r.site.id, siteName: r.site.name, kwh: r.kwh, monthsCovered: r.monthsCovered, monthsExpected: r.monthsExpected })),
    factor,
  );
  const change = factor && selectedSites.length && period.selection.kind === "month" ? emissionsChange(selectedSites, connections, period.selection.month, { bills, energyRecords }, factor) : null;
  const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${formatTonnes(Math.abs(n))}`;
  const sources = [...new Set(portfolio.rows.flatMap((r) => r.sources))];
  const anyIllustrative = factor?.isIllustrative || sources.includes("illustrative_demo");
  const label = `Draft estimate${anyIllustrative ? " — illustrative data" : ""}`;
  const canReport = !!result && result.sitesWithData > 0 && confirmed && selectedSites.length > 0;

  const csv = result
    ? toCsv([
        ["report", label],
        ["business", business?.name],
        ["period", period.label],
        ["boundary", `${boundary}: ${selectedSites.map((s) => s.name).join("; ")}`],
        ["method", "Location-based Scope 2"],
        ["factor_kgco2e_per_kwh", factor?.kgCo2ePerKwh],
        ["factor_source", factor?.sourceName],
        ["factor_year", factor?.reportingYear],
        [],
        ["site", "electricity_kwh", "months_covered", "tco2e"],
        ...result.rows.map((r) => [r.siteName, r.kwh ?? "missing", `${r.monthsCovered}/${r.monthsExpected}`, r.tonnes ?? "missing"]),
        ["total", result.totalKwh, "", result.totalTonnes],
      ])
    : "";
  const summary = result
    ? `${label}\n${business?.name ?? ""} · ${period.label} · ${boundary}\nLocation-based Scope 2: ${formatTonnes(result.totalTonnes, 2)} from ${formatNumber(result.totalKwh)} kWh × ${factor?.kgCo2ePerKwh} kgCO₂e/kWh ÷ 1,000\nFactor: ${factor?.sourceName} (${factor?.reportingYear})\nCoverage: ${result.sitesWithData} of ${result.sitesSelected} sites${result.complete ? "" : " — incomplete"}`
    : "";

  return (
    <>
      <PageHeader title="Scope 2 reporting" subtitle="Have emissions gone up since the last report?" back="/insights" />

      {change?.comparable && (
        <Headline
          label={`${period.label} vs last report (${monthLabel(change.prevMonth, "short")})`}
          value={signed(change.delta)}
          tone={change.delta > 0 ? "loss" : "good"}
          aside={<ChangeText pct={change.pct} />}
        >
          <p className="tabular">
            {formatTonnes(change.previous)} → {formatTonnes(change.current)}.{change.topSite && ` ${change.topSite.name} changed most: ${signed(change.topSite.delta)}.`}
          </p>
          <p className="mt-1">Draft estimate. The last report is the previous month, with the same sites and factor.</p>
        </Headline>
      )}
      {change && !change.comparable && (
        <Notice tone="info" className="mb-4" title="No change from the last report shown">
          {change.reason}, so {period.label} isn&apos;t compared with {monthLabel(change.prevMonth)}.
        </Notice>
      )}

      <div className="lg:grid lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start lg:gap-6">
        <div className="space-y-4">
          <Card>
            <CardTitle>1 · Reporting period</CardTitle>
            <SelectField label="Period" value={periodValue} options={PERIOD_OPTIONS.map((p) => ({ value: p.value, label: p.label }))} onValueChange={setPeriodValue} />
          </Card>

          <Card>
            <CardTitle>2 · Organisational boundary</CardTitle>
            <SelectField label="Consolidation approach" value={boundary} options={BOUNDARIES.map((b) => ({ value: b, label: b }))} onValueChange={setBoundary} />
            <fieldset className="mt-4">
              <legend className="text-[14px] font-medium text-ink">Sites included</legend>
              <ul className="mt-2 space-y-1">
                {sites.map((s) => (
                  <li key={s.id}>
                    <label className="flex cursor-pointer items-center gap-3 rounded-xl px-1 py-2 hover:bg-surface">
                      <input
                        type="checkbox"
                        className="size-5 accent-[var(--color-primary)]"
                        checked={!excluded.includes(s.id)}
                        onChange={(e) => {
                          setExcluded((x) => (e.target.checked ? x.filter((id) => id !== s.id) : [...x, s.id]));
                          setConfirmed(false);
                        }}
                      />
                      <span className="text-[14px] text-ink">{s.name}</span>
                      <span className="text-[12.5px] text-ink-2">{s.city}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </fieldset>
            <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-2xl bg-surface p-3">
              <input type="checkbox" className="mt-0.5 size-5 accent-[var(--color-primary)]" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
              <span className="text-[13.5px] text-ink">I confirm these sites make up the reporting boundary for this estimate.</span>
            </label>
          </Card>

          <Card>
            <CardTitle>3 · Emissions factor</CardTitle>
            <SegmentedControl
              label="Emissions factor"
              value={factorMode}
              onChange={(v) => setFactorMode(v as "illustrative" | "custom")}
              options={[
                { value: "illustrative", label: "Illustrative" },
                { value: "custom", label: "Published factor" },
              ]}
            />
            {factorMode === "illustrative" ? (
              <div className="mt-4 rounded-2xl bg-surface p-3.5">
                <p className="tabular text-[22px] font-semibold text-ink">
                  0.70 <span className="text-[13px] font-medium text-ink-2">kgCO₂e/kWh</span>
                </p>
                <dl className="mt-2 space-y-1 text-[13px] text-ink-2">
                  <div>Source: {ILLUSTRATIVE_FACTOR.sourceName}</div>
                  <div>Year: {ILLUSTRATIVE_FACTOR.reportingYear} · Geography: {ILLUSTRATIVE_FACTOR.geography}</div>
                </dl>
                <ProvenanceBadge kind="illustrative" className="mt-2" />
                <p className="mt-2 text-[12.5px] text-ink-2">For a real report, use a published grid factor for the geography and reporting year — for Indian grid electricity, typically the Central Electricity Authority&apos;s CO₂ baseline database.</p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <TextField label="Factor (kgCO₂e per kWh)" inputMode="decimal" value={custom.value} onValueChange={(v) => setCustom((c) => ({ ...c, value: v }))} placeholder="e.g. 0.72" />
                <div className="grid grid-cols-[100px_minmax(0,1fr)] gap-3">
                  <TextField label="Year" inputMode="numeric" value={custom.year} onValueChange={(v) => setCustom((c) => ({ ...c, year: v }))} />
                  <TextField label="Source name" value={custom.source} onValueChange={(v) => setCustom((c) => ({ ...c, source: v }))} placeholder="Publisher and edition" />
                </div>
                <TextField label="Source URL" optional type="url" value={custom.url} onValueChange={(v) => setCustom((c) => ({ ...c, url: v }))} />
                {!customValid && <p className="text-[12.5px] text-ink-2">Enter a value between 0 and 3, a 4-digit year and the source to calculate.</p>}
              </div>
            )}
          </Card>
        </div>

        <div className="mt-4 space-y-4 lg:mt-0" aria-live="polite">
          <Card>
            <CardTitle>Data coverage</CardTitle>
            <p className="text-[14px] text-ink">
              {portfolio.totals.sitesWithData} of {selectedSites.length} sites have electricity data for {period.label}
              {months.length > 1 ? ` (${portfolio.rows.reduce((s, r) => s + r.monthsCovered, 0)} of ${selectedSites.length * months.length} site-months)` : ""}.
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {sources.map((s) => (
                <ProvenanceBadge key={s} kind={provenanceOf(s)} />
              ))}
            </div>
            {result && !result.complete && (
              <Notice tone="warning" className="mt-3" title="Missing data">
                {result.missing.map((m) => `${m.siteName}: ${m.months} month${m.months > 1 ? "s" : ""} missing`).join(" · ")}. Missing periods are excluded, not counted as zero, so the total understates emissions for those sites.
              </Notice>
            )}
          </Card>

          {!factor ? (
            <Notice tone="danger" title="Emissions factor missing" role="alert">
              A grid emissions factor is needed to calculate Scope 2. Choose the illustrative factor or enter a published one with its source and year.
            </Notice>
          ) : !selectedSites.length ? (
            <Notice tone="warning" title="No sites in the boundary" role="alert">
              Select at least one site.
            </Notice>
          ) : result && result.sitesWithData === 0 ? (
            <Notice tone="warning" title={`No electricity data for ${period.label}`} role="alert">
              None of the selected sites have consumption for this period, so there&apos;s nothing to calculate.
            </Notice>
          ) : result ? (
            <>
              <Card className="bg-[linear-gradient(160deg,#ffffff_55%,#eefaf3)]">
                <div className="flex flex-wrap items-center gap-2">
                  <Chip tone="warning">{label}</Chip>
                  <Chip tone="neutral">Location-based</Chip>
                </div>
                <p className="mt-3 text-[13px] text-ink-2">Scope 2 emissions · {period.label}</p>
                <p className="tabular mt-1 text-[34px] font-semibold leading-none tracking-[-0.03em] text-ink">
                  {tonnes(result.totalTonnes)} <span className="text-[16px] font-medium text-ink-2">tCO₂e</span>
                </p>
                <p className="mt-2 text-[13.5px] text-ink-2">
                  From {formatNumber(result.totalKwh)} kWh across {result.sitesWithData} site{result.sitesWithData > 1 ? "s" : ""}
                  {result.complete ? "" : " (incomplete coverage)"}.
                </p>
              </Card>

              <Card>
                <CardTitle>
                  <span className="inline-flex items-center gap-2">
                    <Sigma className="size-[18px] text-primary" aria-hidden /> Calculation
                  </span>
                </CardTitle>
                <p className="tabular font-mono text-[12.5px] text-ink">tCO₂e = Electricity (kWh) × Factor (kgCO₂e/kWh) ÷ 1,000</p>
                <p className="tabular mt-1 font-mono text-[12.5px] text-ink-2">
                  = {formatNumber(result.totalKwh)} × {factor.kgCo2ePerKwh} ÷ 1,000 ≈ {tonnes(result.totalTonnes)} tCO₂e
                </p>
                <p className="mt-2 text-[12.5px] text-ink-2">Each site is calculated separately and rounded to 0.01 t before summing, so the site figures add up exactly to the total. Consumption uses billed units where a bill exists, otherwise the meter record.</p>
              </Card>

              <HBarList
                title="Emissions by site"
                unit="tCO₂e"
                period={period.label}
                rows={result.rows.map((r) => ({
                  key: r.siteId,
                  label: r.siteName,
                  value: r.tonnes,
                  display: `${tonnes(r.tonnes ?? 0)} t`,
                  sub: r.kwh != null ? `${formatNumber(r.kwh)} kWh × ${factor.kgCo2ePerKwh} ÷ 1,000 · ${r.sharePct!.toFixed(0)}%${r.monthsCovered < r.monthsExpected ? ` · ${r.monthsCovered}/${r.monthsExpected} months` : ""}` : "No electricity data — excluded",
                  missingText: "Missing",
                }))}
                summary={`Emissions by site for ${period.label}: ${result.rows.map((r) => `${r.siteName} ${r.tonnes ?? "missing"} tonnes`).join(", ")}. Total ${result.totalTonnes} tonnes.`}
              />
              <p className="tabular -mt-2 px-1 text-[12.5px] text-ink-2">
                Total = {result.rows.filter((r) => r.tonnes != null).map((r) => tonnes(r.tonnes!)).join(" + ")} = <span className="font-semibold text-ink">{tonnes(result.totalTonnes)} tCO₂e</span>
              </p>

              <Button
                block
                disabled={!canReport}
                icon={<FileText className="size-4" aria-hidden />}
                onClick={() => {
                  setReportOpen(true);
                  logReport("Scope 2 draft", period.label, `${tonnes(result.totalTonnes)} tCO₂e · ${period.label}`);
                }}
              >
                Generate draft report
              </Button>
              {!confirmed && <p className="-mt-2 text-center text-[13px] text-ink-2">Confirm the reporting boundary to generate the report.</p>}
            </>
          ) : null}

          <Notice tone="info" title="Market-based Scope 2 isn't supported">
            It needs qualifying renewable contracts or energy attribute certificates and their evidence. This version only estimates location-based emissions.
          </Notice>
        </div>
      </div>

      {result && factor && (
        <ReportSheet
          open={reportOpen}
          onClose={() => setReportOpen(false)}
          title="Scope 2 draft report"
          subtitle={`${label} · ${period.label}`}
          summaryText={summary}
          csv={csv}
          csvName={`scope2-draft-${periodValue}.csv`}
        >
          <p className="rounded-xl bg-warning-soft px-3 py-2 text-[12.5px] font-medium text-warning-ink">{label}. Not an audited or assured emissions figure.</p>
          <div>
            <ReportRow label="Business" value={business?.name} />
            <ReportRow label="Reporting period" value={`${period.label}${months.length > 1 ? ` (${months.map((m) => monthLabel(m, "short")).join(", ")})` : ""}`} />
            <ReportRow label="Method" value="Location-based Scope 2" />
            <ReportRow label="Boundary" value={`${boundary} — ${selectedSites.map((s) => s.name).join(", ")}`} />
            <ReportRow label="Emissions factor" value={`${factor.kgCo2ePerKwh} kgCO₂e/kWh`} />
            <ReportRow label="Factor source" value={`${factor.sourceName} (${factor.reportingYear})${factor.sourceUrl ? ` — ${factor.sourceUrl}` : ""}`} />
            <ReportRow label="Total electricity" value={`${formatNumber(result.totalKwh)} kWh`} />
            <ReportRow label="Total emissions" value={`${tonnes(result.totalTonnes)} tCO₂e`} />
            {change?.comparable && <ReportRow label={`Change from last report (${monthLabel(change.prevMonth, "short")})`} value={`${signed(change.delta)} (${change.pct > 0 ? "+" : ""}${change.pct.toFixed(1)}%)`} />}
          </div>
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-line text-ink-2">
                <th className="py-1.5 font-medium">Site</th>
                <th className="py-1.5 text-right font-medium">kWh</th>
                <th className="py-1.5 text-right font-medium">tCO₂e</th>
              </tr>
            </thead>
            <tbody className="tabular">
              {result.rows.map((r) => (
                <tr key={r.siteId} className="border-b border-line">
                  <td className="py-1.5">{r.siteName}</td>
                  <td className="py-1.5 text-right">{r.kwh != null ? formatNumber(r.kwh) : "missing"}</td>
                  <td className="py-1.5 text-right">{r.tonnes != null ? tonnes(r.tonnes) : "—"}</td>
                </tr>
              ))}
              <tr className="font-semibold">
                <td className="py-1.5">Total</td>
                <td className="py-1.5 text-right">{formatNumber(result.totalKwh)}</td>
                <td className="py-1.5 text-right">{tonnes(result.totalTonnes)}</td>
              </tr>
            </tbody>
          </table>
          <p className="font-mono text-[12.5px] text-ink-2">tCO₂e = kWh × kgCO₂e/kWh ÷ 1,000</p>
          {!result.complete && <p className="text-[13px] text-warning-ink">Incomplete coverage: {result.missing.map((m) => `${m.siteName} (${m.months} month${m.months > 1 ? "s" : ""})`).join(", ")} missing and excluded.</p>}
          <p className="text-[12px] text-ink-3">Data sources: {sources.map((s) => (s === "illustrative_demo" ? "illustrative demo data" : s === "customer_uploaded" ? "customer-uploaded" : "IES-verified")).join(", ")}. Generated {formatDateTime(new Date().toISOString())} · Neufin Energy (demo)</p>
        </ReportSheet>
      )}
    </>
  );
}
