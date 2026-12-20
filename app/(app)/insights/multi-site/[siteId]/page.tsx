"use client";

import { useParams, useSearchParams } from "next/navigation";
import { Factory, Gauge, IndianRupee, PlugZap, Scale, TrendingUp } from "lucide-react";
import { Suspense } from "react";
import { TrendChart } from "@/components/charts/trend-chart";
import { AttentionList } from "@/components/home/attention";
import { PageHeader } from "@/components/layout/app-shell";
import { LinkButton } from "@/components/ui/button";
import { Card, CardTitle, RowLink, SectionTitle } from "@/components/ui/card";
import { EmptyState, PageSkeleton } from "@/components/ui/feedback";
import { ChangeText, MetricCard } from "@/components/ui/metric";
import { Chip, ProvenanceBadge, provenanceOf } from "@/components/ui/status";
import { attentionItems, buildPortfolio, siteMonth } from "@/lib/calculations/analytics";
import { DEMO_MONTHS, LATEST_MONTH, utilityLabel } from "@/lib/data/fixtures";
import { useBusinessScope } from "@/lib/data/selectors";
import { useAppStore } from "@/lib/data/store";
import { periodFrom } from "@/lib/periods-ui";
import { formatInr, formatNumber, monthLabel, monthShort } from "@/lib/utils/format";

function SiteDetail() {
  const params = useParams<{ siteId: string }>();
  const search = useSearchParams();
  const costInLakh = useAppStore((s) => s.prefs.costInLakh);
  const { sites, connections, bills, energyRecords } = useBusinessScope();
  const site = sites.find((s) => s.id === params?.siteId);
  const period = periodFrom(search.get("period"));
  const focusMonth = period.selection.kind === "month" ? period.selection.month : LATEST_MONTH;

  if (!site) {
    return (
      <>
        <PageHeader title="Site" back="/insights/multi-site" />
        <EmptyState icon={Factory} title="Site not found" action={<LinkButton href="/insights/multi-site">Back to analytics</LinkButton>}>
          It may have been removed when the demo was reset.
        </EmptyState>
      </>
    );
  }

  const data = { bills, energyRecords };
  const conns = connections.filter((c) => c.siteId === site.id);
  const series = DEMO_MONTHS.map((m) => ({ m, v: siteMonth(site.id, connections, m, data) }));
  const p = buildPortfolio([site], connections, { kind: "month", month: focusMonth }, data);
  const row = p.rows[0];
  const attention = attentionItems(p, monthLabel(focusMonth));

  return (
    <>
      <PageHeader title={site.name} subtitle={`${site.city}, ${site.state}${site.siteType ? ` · ${site.siteType}` : ""}`} back={`/insights/multi-site?period=${period.value}`} />
      {site.origin === "sample" && <Chip tone="demo" className="mb-3">Sample site · illustrative data</Chip>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard icon={Gauge} label={`Consumption · ${monthShort(focusMonth)}`} value={row.kwh != null ? formatNumber(row.kwh) : "—"} unit={row.kwh != null ? "kWh" : undefined} muted={row.kwh == null} sub={row.kwh != null ? (row.basis === "billed" ? "Billed units" : row.basis === "metered" ? "Meter record" : "Billed + meter") : "No data"} />
        <MetricCard icon={IndianRupee} label={`Cost · ${monthShort(focusMonth)}`} value={row.costInr != null ? formatInr(row.costInr, costInLakh) : "—"} muted={row.costInr == null} sub={row.costInr != null ? "From bill" : "No bill for this month"} />
        <MetricCard icon={TrendingUp} label="Month-on-month" value={row.mom ? <ChangeText pct={row.mom.pct} className="text-[24px]" /> : "—"} muted={!row.mom} sub={row.mom ? (row.mom.basisDiffers ? "Compares different sources" : `vs ${formatNumber(row.mom.prevKwh)} kWh`) : "Needs the previous month"} />
        <MetricCard icon={Scale} label="Effective rate" value={row.ratePerKwh ? `₹${row.ratePerKwh.toFixed(2)}` : "—"} unit={row.ratePerKwh ? "/kWh" : undefined} muted={!row.ratePerKwh} sub="Bill amount ÷ billed units" />
      </div>

      <TrendChart
        className="mt-4"
        title="Monthly consumption"
        unit="kWh"
        period={`${monthLabel(DEMO_MONTHS[0], "short")} – ${monthLabel(LATEST_MONTH, "short")}`}
        highlightKey={focusMonth}
        data={series.map(({ m, v }) => ({ key: m, label: monthShort(m), value: v.kwh, note: v.kwh == null ? "No data" : v.basis === "billed" ? `Billed${v.offCycle ? `, ${v.cycleLabel}` : ""}` : "Meter record" }))}
        summary={`${site.name} monthly consumption: ${series.map(({ m, v }) => `${monthShort(m)} ${v.kwh == null ? "no data" : `${v.kwh} kWh`}`).join(", ")}.`}
        footer={series.some((s) => s.v.kwh == null) ? <p className="text-[12.5px] text-ink-2">Months without bars have no data. They aren&apos;t treated as zero.</p> : undefined}
      />

      <Card className="mt-4">
        <CardTitle>Monthly records</CardTitle>
        <ul className="divide-y divide-line">
          {[...series].reverse().map(({ m, v }) => (
            <li key={m} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="text-[14px] font-medium text-ink">{monthLabel(m)}</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {v.kwh == null ? (
                    <ProvenanceBadge kind="needs_attention" />
                  ) : (
                    v.sources.map((s) => <ProvenanceBadge key={s} kind={provenanceOf(s, v.basis === "metered" && v.simulated ? "verified" : undefined, v.simulated)} />)
                  )}
                  {v.offCycle && <Chip tone="neutral">{v.cycleLabel}</Chip>}
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="tabular text-[15px] font-semibold text-ink">{v.kwh != null ? `${formatNumber(v.kwh)} kWh` : "No data"}</p>
                <p className="tabular text-[12.5px] text-ink-2">{v.costInr != null ? formatInr(v.costInr, costInLakh) : v.kwh != null ? "cost unavailable" : ""}</p>
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <SectionTitle>Needs attention</SectionTitle>
      <AttentionList items={attention} empty={`Nothing needs attention at ${site.name} for ${monthLabel(focusMonth)}.`} />

      <SectionTitle>Connections</SectionTitle>
      <Card>
        {conns.length ? (
          conns.map((c) => (
            <RowLink key={c.id} href={`/connections/${c.id}`} icon={<PlugZap className="size-5" aria-hidden />} title={<span className="tabular">{`${utilityLabel(c.utility).split(" — ")[0]} ${c.maskedReference}`}</span>} subtitle={`${c.connectionType} supply · ${c.status === "active" ? "verified (simulated)" : c.status === "unsupported" ? "utility not enabled in demo" : "not verified"}`} />
          ))
        ) : (
          <p className="text-[14px] text-ink-2">No connection yet.</p>
        )}
      </Card>
    </>
  );
}

export default function SiteDetailPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SiteDetail />
    </Suspense>
  );
}
