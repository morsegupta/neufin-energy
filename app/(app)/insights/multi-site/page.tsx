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
import { Headline } from "@/components/ui/headline";
import { ChangeText, MetricCard } from "@/components/ui/metric";
import { Chip, ProvenanceBadge, provenanceOf } from "@/components/ui/status";
import { attentionItems, buildPortfolio, costChangeReason, periodMonths, rankByCostChange, type SiteRow } from "@/lib/calculations/analytics";
import { billAttention, billChecks, billHeadline } from "@/lib/calculations/insights";
import { useBusinessScope } from "@/lib/data/selectors";
import { useAppStore } from "@/lib/data/store";
import { PERIOD_OPTIONS, periodFrom } from "@/lib/periods-ui";
import { cn, formatInr, formatInrChange, formatNumber, monthLabel, monthShort } from "@/lib/utils/format";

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
  const { totals, flags } = portfolio;
  const rows = rankByCostChange(portfolio.rows);
  const isMonth = period.selection.kind === "month";
  const top = rows[0]?.costChange ? rows[0] : null;
  const months = periodMonths(period.selection);
  const coverageCells = rows.reduce((s, r) => s + r.monthsCovered, 0);
  const coverageTotal = rows.length * months.length;
  const attention = [
    ...(period.selection.kind === "month" ? billAttention(billHeadline(billChecks(connections, bills, energyRecords, period.selection.month)), sites) : []),
    ...attentionItems(portfolio, period.label),
  ];
  const sources = [...new Set(rows.flatMap((r) => r.sources))];
  const setPeriod = (v: string) => router.replace(`/insights/multi-site?period=${v}`, { scroll: false });
  const withCost = rows.filter((r) => r.costInr != null);
  const maxCost = Math.max(0, ...withCost.map((r) => r.costInr!));

  const header = (
    <>
      <PageHeader title="Multi-site analytics" subtitle="Where is electricity cost rising fastest?" back="/insights" />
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
      {top ? (
        <Headline
          label={`${top.site.name} · ${top.costChange!.inr > 0 ? "biggest cost increase" : "smallest saving"}`}
          value={formatInrChange(top.costChange!.inr)}
          tone={top.costChange!.inr > 0 ? "loss" : "good"}
          aside={
            <>
              <ChangeText pct={top.costChange!.pct} /> <span className="text-ink-2">vs {monthShort(prevMonthOf(period.value))}</span>
            </>
          }
        >
          <p>{costChangeReason(top)}</p>
          <Link href={`/insights/multi-site/${top.site.id}?period=${period.value}`} className="mt-2 inline-flex items-center gap-1 font-semibold text-primary-pressed">
            View {top.site.name} <ChevronRight className="size-4" aria-hidden />
          </Link>
        </Headline>
      ) : (
        <Headline label={`Electricity cost · ${period.label}`} value={totals.costSites ? formatInr(totals.costInr, costInLakh) : "—"} tone={totals.costSites ? "neutral" : "muted"}>
          {isMonth ? "No cost change yet: a site needs bills for this month and the one before." : "Pick a single month to see cost changes."}
        </Headline>
      )}

      <div className="lg:grid lg:grid-cols-2 lg:gap-6">
        <Card>
          <p className="text-[15px] font-semibold text-ink">Site ranking</p>
          <p className="text-[12.5px] text-ink-2">{isMonth ? `Biggest cost increase first · vs ${monthShort(prevMonthOf(period.value))}` : "Highest cost first · no month-on-month for multi-month periods"}</p>
          <ol className="mt-3 divide-y divide-line">
            {rows.map((r, i) => (
              <li key={r.site.id}>
                <Link href={`/insights/multi-site/${r.site.id}?period=${period.value}`} className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-surface">
                  <span className="tabular flex size-7 shrink-0 items-center justify-center rounded-full bg-surface text-[12px] font-semibold text-ink-2">{r.costInr == null || (isMonth && !r.costChange) ? "–" : i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-medium text-ink">{r.site.name}</span>
                    <span className="block text-[12.5px] text-ink-2">
                      {r.costInr != null ? `${formatInr(r.costInr, costInLakh)}${r.costComplete ? "" : " (partial)"}` : r.kwh != null ? "Cost unavailable" : "No data"}
                      {r.kwh != null ? ` · ${formatNumber(r.kwh)} kWh` : ""}
                    </span>
                  </span>
                  <span className="tabular shrink-0 text-right text-[13px]">
                    {r.costChange ? (
                      <>
                        <span className={cn("block text-[15px] font-semibold", r.costChange.inr > 0 ? "text-loss" : "text-success-ink")}>{formatInrChange(r.costChange.inr)}</span>
                        <ChangeText pct={r.costChange.pct} />
                      </>
                    ) : (
                      <span className="text-ink-2">—</span>
                    )}
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-ink-3" aria-hidden />
                </Link>
              </li>
            ))}
          </ol>
        </Card>

        <div className="mt-4 lg:mt-0">
          <HBarList
            title="Cost by site"
            unit="₹"
            period={period.label}
            rows={rows.map((r) => ({
              key: r.site.id,
              label: r.site.name,
              value: r.costInr,
              display: formatInr(r.costInr ?? 0, false),
              highlight: r.costInr != null && r.costInr === maxCost,
              href: `/insights/multi-site/${r.site.id}?period=${period.value}`,
              missingText: r.kwh != null ? "No bill" : "No data",
              sub: r.kwh != null ? `${r.ratePerKwh ? `₹${r.ratePerKwh.toFixed(2)}/kWh · ` : ""}${basisLabel(r)}${r.offCycle ? ` · cycle ${r.cycleLabel}` : ""}` : r.connectionsTotal ? "No bill or meter record" : "No connection",
            }))}
            summary={`Cost by site for ${period.label}: ${rows.map((r) => `${r.site.name} ${r.costInr == null ? "no bill" : `₹${r.costInr}`}`).join(", ")}. Total ₹${totals.costInr}.`}
          />
          {withCost.length > 0 && (
            <p className="tabular mt-2 px-1 text-[12.5px] text-ink-2">
              Total = {withCost.map((r) => formatInr(r.costInr!, false)).join(" + ")} = <span className="font-semibold text-ink">{formatInr(totals.costInr, false)}</span>
              {rows.length > withCost.length && ` (${rows.length - withCost.length} without a bill, not counted as zero)`}
            </p>
          )}
        </div>
      </div>

      <SectionTitle>Needs attention</SectionTitle>
      <AttentionList items={attention} empty={`Nothing needs attention for ${period.label}.`} />

      <SectionTitle>Totals</SectionTitle>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard
          icon={IndianRupee}
          label="Total electricity cost"
          value={totals.costSites ? formatInr(totals.costInr, costInLakh) : "—"}
          muted={!totals.costSites}
          sub={totals.costSites ? (totals.costComplete ? "From bills for every site with data" : `Bills for ${totals.costSites} of ${totals.sitesWithData} sites — partial`) : "No bill data for this period"}
        />
        <MetricCard icon={Gauge} label="Total consumption" value={totals.sitesWithData ? formatNumber(totals.kwh) : "—"} unit={totals.sitesWithData ? "kWh" : undefined} sub={`${totals.sitesWithData} of ${totals.sitesTotal} sites with data`} />
        <MetricCard icon={Building2} label="Sites" value={String(totals.sitesTotal)} sub={`${connections.length} connections`} />
        <MetricCard icon={CalendarDays} label="Data coverage" value={`${coverageTotal ? Math.round((coverageCells / coverageTotal) * 100) : 0}%`} sub={`${coverageCells} of ${coverageTotal} site-months`} />
      </div>
      {(flags.offCycle || flags.mixedBasis) && (
        <Notice tone="warning" className="mt-4" title="Periods and sources aren't identical">
          {flags.offCycle && "At least one site bills on a cycle that isn't a calendar month, so its figure covers slightly different days. "}
          {flags.mixedBasis && "Some figures use billed units and others the meter record. "}
          Each site shows its basis.
        </Notice>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-2">
        {[...new Set(["illustrative" as const, ...sources.map((x) => provenanceOf(x))])].map((k) => (
          <ProvenanceBadge key={k} kind={k} />
        ))}
        <span>Period: {period.label}</span>
      </div>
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
