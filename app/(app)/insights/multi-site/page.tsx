"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Building2, CalendarDays, ChevronRight, Gauge, IndianRupee, Plus, Sparkles } from "lucide-react";
import { Suspense, useEffect } from "react";
import { HBarList } from "@/components/charts/hbar-list";
import { AttentionList } from "@/components/home/attention";
import { ResumeCard } from "@/components/home/resume-card";
import { PageHeader } from "@/components/layout/app-shell";
import { Button, LinkButton } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/card";
import { CompactSelect } from "@/components/ui/field";
import { EmptyState, Notice, PageSkeleton } from "@/components/ui/feedback";
import { ChangeText, MetricCard } from "@/components/ui/metric";
import { Chip, ProvenanceBadge, provenanceOf } from "@/components/ui/status";
import { attentionItems, buildPortfolio, periodMonths, type SiteRow } from "@/lib/calculations/analytics";
import { useBusinessScope } from "@/lib/data/selectors";
import { useAppStore } from "@/lib/data/store";
import { PERIOD_OPTIONS, periodFrom } from "@/lib/periods-ui";
import { formatInr, formatNumber, monthLabel, monthShort } from "@/lib/utils/format";

function basisLabel(r: SiteRow) {
  if (r.basis === "billed") return "billed units";
  if (r.basis === "metered") return "meter record";
  if (r.basis === "mixed") return "billed + meter";
  return "";
}

function MultiSite() {
  const router = useRouter();
  const params = useSearchParams();
  const completed = useAppStore((s) => s.onboarding.completed);
  const costInLakh = useAppStore((s) => s.prefs.costInLakh);
  const sampleLoaded = useAppStore((s) => s.samplePortfolioLoaded);
  const loadSample = useAppStore((s) => s.loadSamplePortfolio);
  const logFeatureView = useAppStore((s) => s.logFeatureView);
  const { sites, connections, bills, energyRecords } = useBusinessScope();
  const period = periodFrom(params.get("period"));

  useEffect(() => {
    logFeatureView("multi_site_analytics");
  }, [logFeatureView]);

  if (!completed) {
    return (
      <>
        <PageHeader title="Multi-site analytics" back="/insights" />
        <ResumeCard />
      </>
    );
  }

  const portfolio = buildPortfolio(sites, connections, period.selection, { bills, energyRecords });
  const { rows, totals, flags } = portfolio;
  const months = periodMonths(period.selection);
  const coverageCells = rows.reduce((s, r) => s + r.monthsCovered, 0);
  const coverageTotal = rows.length * months.length;
  const attention = attentionItems(portfolio, period.label);
  const sources = [...new Set(rows.flatMap((r) => r.sources))];
  const setPeriod = (v: string) => router.replace(`/insights/multi-site?period=${v}`, { scroll: false });
  const withData = rows.filter((r) => r.kwh != null);

  const header = (
    <>
      <PageHeader title="Multi-site analytics" subtitle="Compare consumption, cost and monthly change across sites." back="/insights" />
      <div className="mb-4 flex items-center justify-between gap-3 rounded-[18px] bg-card px-4 py-2.5 shadow-[var(--shadow-card)]">
        <span className="text-[13px] font-medium text-ink-2">Period</span>
        <CompactSelect label="Reporting period" value={period.value} options={PERIOD_OPTIONS.map((p) => ({ value: p.value, label: p.label }))} onValueChange={setPeriod} />
      </div>
    </>
  );

  if (sites.length < 2) {
    const r = rows[0];
    return (
      <>
        {header}
        <EmptyState
          icon={Building2}
          title="Only one site so far"
          action={
            <>
              <LinkButton href="/connections/new-site" icon={<Plus className="size-4" aria-hidden />}>
                Add a site
              </LinkButton>
              {!sampleLoaded && (
                <Button variant="soft" onClick={loadSample} icon={<Sparkles className="size-4" aria-hidden />}>
                  Load sample portfolio
                </Button>
              )}
            </>
          }
        >
          Comparisons need at least two sites, so none are shown. {r ? `${r.site.name} used ${r.kwh != null ? `${formatNumber(r.kwh)} kWh` : "no recorded energy"} in ${period.label}.` : ""} The sample portfolio adds two illustrative sites to try this view.
        </EmptyState>
        {r && (
          <Link href={`/insights/multi-site/${r.site.id}?period=${period.value}`} className="mt-4 flex items-center justify-between rounded-[20px] bg-card p-4 shadow-[var(--shadow-card)] hover:bg-surface">
            <span className="text-[15px] font-medium text-ink">View {r.site.name} details</span>
            <ChevronRight className="size-4 text-ink-3" aria-hidden />
          </Link>
        )}
      </>
    );
  }

  return (
    <>
      {header}
      <div className="mb-3 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-2">
        <ProvenanceBadge kind="illustrative" />
        {sources
          .filter((s) => s !== "illustrative_demo")
          .map((s) => (
            <ProvenanceBadge key={s} kind={provenanceOf(s)} />
          ))}
        <span>Period: {period.label}</span>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard icon={Gauge} label="Total consumption" value={totals.sitesWithData ? formatNumber(totals.kwh) : "—"} unit={totals.sitesWithData ? "kWh" : undefined} sub={`${totals.sitesWithData} of ${totals.sitesTotal} sites with data`} />
        <MetricCard
          icon={IndianRupee}
          label="Total electricity cost"
          value={totals.costSites ? formatInr(totals.costInr, costInLakh) : "—"}
          muted={!totals.costSites}
          sub={totals.costSites ? (totals.costComplete ? "From bills for every site with data" : `Bills for ${totals.costSites} of ${totals.sitesWithData} sites — partial`) : "No bill data for this period"}
        />
        <MetricCard icon={Building2} label="Sites" value={String(totals.sitesTotal)} sub={`${connections.length} connections`} />
        <MetricCard icon={CalendarDays} label="Data coverage" value={`${coverageTotal ? Math.round((coverageCells / coverageTotal) * 100) : 0}%`} sub={`${coverageCells} of ${coverageTotal} site-months`} />
      </div>

      {(flags.offCycle || flags.mixedBasis) && (
        <Notice tone="warning" className="mt-4" title="Periods and sources aren't identical">
          {flags.offCycle && "At least one site bills on a cycle that isn't a calendar month, so its figure covers slightly different days. "}
          {flags.mixedBasis && "Some figures use billed units and others the meter record. "}
          Each row shows its basis.
        </Notice>
      )}

      <div className="mt-4 lg:grid lg:grid-cols-2 lg:gap-6">
        <HBarList
          title="Consumption by site"
          unit="kWh"
          period={period.label}
          rows={rows.map((r, i) => ({
            key: r.site.id,
            label: r.site.name,
            value: r.kwh,
            display: `${formatNumber(r.kwh ?? 0)} kWh`,
            highlight: i === 0 && r.kwh != null,
            href: `/insights/multi-site/${r.site.id}?period=${period.value}`,
            missingText: "No data",
            sub: r.kwh != null ? `${r.sharePct!.toFixed(0)}% of total · ${basisLabel(r)}${r.offCycle ? ` · cycle ${r.cycleLabel}` : ""}` : r.connectionsTotal ? "No bill or meter record" : "No connection",
          }))}
          summary={`Consumption by site for ${period.label}: ${rows.map((r) => `${r.site.name} ${r.kwh == null ? "no data" : `${r.kwh} kWh`}`).join(", ")}. Total ${totals.kwh} kWh.`}
        />

        <section className="mt-4 lg:mt-0">
          <Card>
            <p className="text-[15px] font-semibold text-ink">Site ranking</p>
            <p className="text-[12.5px] text-ink-2">Highest consumption first · {period.selection.kind === "month" ? `change vs ${monthShort(prevMonthOf(period.value))}` : "no month-on-month for multi-month periods"}</p>
            <ol className="mt-3 divide-y divide-line">
              {rows.map((r, i) => (
                <li key={r.site.id}>
                  <Link href={`/insights/multi-site/${r.site.id}?period=${period.value}`} className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-surface">
                    <span className="tabular flex size-7 shrink-0 items-center justify-center rounded-full bg-surface text-[12px] font-semibold text-ink-2">{r.kwh == null ? "–" : i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-medium text-ink">{r.site.name}</span>
                      <span className="block truncate text-[12.5px] text-ink-2">
                        {r.kwh != null ? `${formatNumber(r.kwh)} kWh` : "No data"}
                        {r.costInr != null ? ` · ${formatInr(r.costInr, costInLakh)}${r.costComplete ? "" : " (partial)"}` : r.kwh != null ? " · cost unavailable" : ""}
                        {r.ratePerKwh ? ` · ₹${r.ratePerKwh.toFixed(2)}/kWh` : ""}
                      </span>
                    </span>
                    <span className="shrink-0 text-right text-[13px]">
                      {r.mom ? (
                        <>
                          <ChangeText pct={r.mom.pct} />
                          {r.mom.basisDiffers && <span className="block text-[11px] text-ink-2">mixed sources</span>}
                        </>
                      ) : (
                        <span className="text-ink-3">—</span>
                      )}
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-ink-3" aria-hidden />
                  </Link>
                </li>
              ))}
            </ol>
            <p className="tabular mt-2 border-t border-line pt-3 text-[12.5px] text-ink-2">
              Total = {withData.map((r) => formatNumber(r.kwh!)).join(" + ")} = <span className="font-semibold text-ink">{formatNumber(totals.kwh)} kWh</span>
              {rows.length > withData.length && ` (${rows.length - withData.length} site${rows.length - withData.length > 1 ? "s" : ""} without data excluded, not counted as zero)`}
            </p>
          </Card>
        </section>
      </div>

      <SectionTitle>Needs attention</SectionTitle>
      <AttentionList items={attention} empty={`Nothing needs attention for ${period.label}.`} />
      {months.length > 1 && (
        <p className="mt-3 text-[12.5px] text-ink-2">
          Months in this period: {months.map((m) => monthLabel(m, "short")).join(", ")}.
        </p>
      )}
      {flags.missing && <Chip tone="warning" className="mt-3">Some site-months are missing</Chip>}
    </>
  );
}

function prevMonthOf(monthKey: string) {
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function MultiSitePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <MultiSite />
    </Suspense>
  );
}
