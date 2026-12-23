"use client";

import Link from "next/link";
import { Building2, CalendarDays, Gauge, Plus, Sparkles } from "lucide-react";
import { TrendChart } from "@/components/charts/trend-chart";
import { ActivityList } from "@/components/home/activity-list";
import { AttentionList } from "@/components/home/attention";
import { ResumeCard } from "@/components/home/resume-card";
import { PageHeader } from "@/components/layout/app-shell";
import { LinkButton } from "@/components/ui/button";
import { SectionTitle } from "@/components/ui/card";
import { FilterChips } from "@/components/ui/chips";
import { Headline } from "@/components/ui/headline";
import { ChangeText, MetricCard } from "@/components/ui/metric";
import { Chip, DemoBanner, ProvenanceBadge, provenanceOf } from "@/components/ui/status";
import { attentionItems, buildPortfolio, totalCostChange, trendSeries } from "@/lib/calculations/analytics";
import { connectionAttention } from "@/lib/calculations/attention";
import { billAttention, billChecks, billHeadline } from "@/lib/calculations/insights";
import { previousMonth } from "@/lib/calculations/periods";
import { DEMO_MONTHS, LATEST_MONTH } from "@/lib/data/fixtures";
import { useBusinessScope } from "@/lib/data/selectors";
import { useAppStore } from "@/lib/data/store";
import { cn, formatDate, formatInr, formatInrChange, formatNumber, greeting, monthLabel, monthShort } from "@/lib/utils/format";

export default function HomePage() {
  const completed = useAppStore((s) => s.onboarding.completed);
  const completedVia = useAppStore((s) => s.onboarding.completedVia);
  const filter = useAppStore((s) => s.siteFilter);
  const setFilter = useAppStore((s) => s.setSiteFilter);
  const costInLakh = useAppStore((s) => s.prefs.costInLakh);
  const activity = useAppStore((s) => s.activity);
  const sampleLoaded = useAppStore((s) => s.samplePortfolioLoaded);
  const loadSample = useAppStore((s) => s.loadSamplePortfolio);
  const scope = useBusinessScope();
  const { business, sites, connections, bills, energyRecords, consents } = scope;

  const activeFilter = filter !== "all" && sites.some((s) => s.id === filter) ? filter : "all";
  const scopedSites = activeFilter === "all" ? sites : sites.filter((s) => s.id === activeFilter);
  const scopedSiteIds = scopedSites.map((s) => s.id);
  const data = { bills, energyRecords };

  const portfolio = buildPortfolio(scopedSites, connections, { kind: "month", month: LATEST_MONTH }, data);
  const trend = trendSeries(scopedSiteIds, connections, DEMO_MONTHS, data);
  const scopedConns = connections.filter((c) => scopedSiteIds.includes(c.siteId));
  const attention = [...billAttention(billHeadline(billChecks(scopedConns, bills, energyRecords, LATEST_MONTH)), sites), ...attentionItems(portfolio, monthLabel(LATEST_MONTH)), ...connectionAttention(sites, scopedConns, energyRecords, consents)].slice(0, 6);

  const firstName = business?.contactName.split(" ")[0];
  if (!completed) {
    return (
      <>
        <PageHeader title={`${greeting()}${firstName ? `, ${firstName}` : ""}`} subtitle={business?.name ?? "Welcome to Neufin"} />
        <ResumeCard />
        <DemoBanner className="mt-4" />
      </>
    );
  }

  const row = portfolio.rows;
  const total = portfolio.totals;
  const withData = trend.filter((t) => t.kwh != null).length;
  const lastUpdated = [...energyRecords.map((r) => r.createdAt), ...bills.map((b) => b.createdAt)].sort().at(-1);
  const mom = row.length === 1 ? row[0].mom : null;
  const allSources = [...new Set(row.flatMap((r) => r.sources))];
  const costChange = totalCostChange(row);
  const singleSite = sites.length === 1;

  return (
    <>
      <PageHeader
        title={`${greeting()}${firstName ? `, ${firstName}` : ""}`}
        subtitle={
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <span>{business?.name}</span>
            <Chip tone={completedVia === "manual" ? "warning" : "demo"} title="Data status">
              {connections.length} connection{connections.length === 1 ? "" : "s"} · {completedVia === "manual" ? "unverified" : "demo data"}
            </Chip>
          </div>
        }
      />

      {sites.length > 1 && (
        <FilterChips
          label="Show sites"
          className="mb-4"
          value={activeFilter}
          onChange={setFilter}
          options={[{ value: "all", label: "All sites" }, ...sites.map((s) => ({ value: s.id, label: s.name }))]}
        />
      )}

      <Headline
        label={`Electricity cost · ${monthLabel(LATEST_MONTH)}`}
        value={total.costSites ? formatInr(total.costInr, costInLakh) : "—"}
        tone={total.costSites ? "neutral" : "muted"}
        aside={
          costChange && (
            <>
              <span className={cn("tabular font-semibold", costChange.inr > 0 ? "text-loss" : "text-success-ink")}>{formatInrChange(costChange.inr)}</span> <ChangeText pct={costChange.pct} />{" "}
              <span className="text-ink-2">vs {monthShort(previousMonth(LATEST_MONTH))}</span>
            </>
          )
        }
      >
        {total.costSites ? (
          total.costComplete ? (
            `From bills for ${total.costSites} site${total.costSites > 1 ? "s" : ""}.`
          ) : (
            `Bills for ${total.costSites} of ${total.sitesWithData} sites, so this is a partial total.`
          )
        ) : (
          <Link href="/insights/bill-reconciliation" className="font-semibold text-primary-pressed underline underline-offset-2">
            Add a bill to see cost
          </Link>
        )}
      </Headline>

      <SectionTitle action={<Link href="/insights" className="text-[13px] font-medium text-primary-pressed">All insights</Link>}>Needs attention</SectionTitle>
      <AttentionList items={attention} />

      {singleSite && (
        <div className="mt-4 rounded-[var(--radius-card)] bg-surface-blue p-4">
          <p className="text-[15px] font-semibold text-ink">Compare sites</p>
          <p className="mt-1 text-[13.5px] leading-relaxed text-ink-2">Site comparisons appear once you have more than one site. Add your next site, or load two illustrative sample sites to try it.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <LinkButton href="/connections/new-site" size="sm" icon={<Plus className="size-4" aria-hidden />}>
              Add a site
            </LinkButton>
            {!sampleLoaded && (
              <button type="button" onClick={loadSample} className="inline-flex h-9 items-center gap-1.5 rounded-[12px] bg-card px-3 text-[13px] font-medium text-primary-pressed shadow-[var(--shadow-card)]">
                <Sparkles className="size-4" aria-hidden /> Load sample portfolio
              </button>
            )}
          </div>
        </div>
      )}

      <TrendChart
        className="mt-4"
        title={activeFilter === "all" ? "Consumption trend" : `${scopedSites[0]?.name} consumption`}
        unit="kWh per month"
        period={`${monthLabel(DEMO_MONTHS[0], "short")} – ${monthLabel(LATEST_MONTH, "short")}`}
        highlightKey={LATEST_MONTH}
        data={trend.map((t) => ({
          key: t.month,
          label: monthShort(t.month),
          value: t.kwh,
          note: t.sitesTotal > 1 ? `${t.sitesWithData} of ${t.sitesTotal} sites` : undefined,
        }))}
        summary={`Monthly consumption: ${trend.map((t) => `${monthShort(t.month)} ${t.kwh == null ? "no data" : `${t.kwh} kWh`}`).join(", ")}.`}
        footer={
          trend.some((t) => t.sitesWithData < t.sitesTotal) ? (
            <p className="text-[12.5px] text-ink-2">Some months don&apos;t include every site. Missing data isn&apos;t counted as zero.</p>
          ) : undefined
        }
      />

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <MetricCard
          icon={Gauge}
          label={`Consumption · ${monthShort(LATEST_MONTH)}`}
          value={total.sitesWithData ? formatNumber(total.kwh) : "—"}
          unit={total.sitesWithData ? "kWh" : undefined}
          muted={!total.sitesWithData}
          sub={
            mom ? (
              <>
                <ChangeText pct={mom.pct} /> vs {monthShort(LATEST_MONTH === "2026-11" ? "2026-10" : LATEST_MONTH)}
              </>
            ) : total.sitesWithData ? (
              `${total.sitesWithData} of ${total.sitesTotal} sites · ${row.some((r) => r.basis === "billed") ? "billed units where available" : "meter record"}`
            ) : (
              "No data for this month"
            )
          }
        />
        <MetricCard icon={Building2} label="Sites · connections" value={`${sites.length} · ${connections.length}`} sub={`${connections.filter((c) => c.status === "active").length} verified (simulated)`} />
        <MetricCard
          icon={CalendarDays}
          label="Data coverage"
          value={`${withData}/${DEMO_MONTHS.length}`}
          unit="months"
          sub={lastUpdated ? `Updated ${formatDate(lastUpdated.slice(0, 10))}` : undefined}
        />
      </div>

      {allSources.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-2">
          Sources:
          {allSources.map((s) => (
            <ProvenanceBadge key={s} kind={provenanceOf(s)} />
          ))}
        </div>
      )}

      <SectionTitle action={<Link href="/connections" className="text-[13px] font-medium text-primary-pressed">All connections</Link>}>Recent activity</SectionTitle>
      <ActivityList items={activity.slice(0, 5)} />
      <DemoBanner className="mt-6" />
    </>
  );
}
