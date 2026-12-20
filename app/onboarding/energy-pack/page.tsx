"use client";

import { ArrowRight, BadgeCheck, Lightbulb, Receipt } from "lucide-react";
import { useEffect, useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { TrendChart } from "@/components/charts/trend-chart";
import { useExchangeContext } from "@/components/onboarding/connection-summary";
import { OnboardingShell } from "@/components/onboarding/onboarding-shell";
import { LinkButton } from "@/components/ui/button";
import { Card, CardTitle, DefinitionList } from "@/components/ui/card";
import { Notice, PageSkeleton } from "@/components/ui/feedback";
import { Chip, SourceBadge } from "@/components/ui/status";
import { EXCHANGE_PERIOD, utilityLabel } from "@/lib/data/fixtures";
import { CREDENTIAL_LABELS, useAppStore } from "@/lib/data/store";
import { packInsights } from "@/lib/calculations/pack";
import { formatDateTime, formatKwh, formatPeriod, monthLabel, monthShort } from "@/lib/utils/format";

export default function EnergyPackStep() {
  const { conn, site, business } = useExchangeContext();
  const verification = useAppStore((s) => s.exchange.verification);
  const txId = useAppStore((s) => s.exchange.transactionId);
  const tx = useAppStore((s) => s.transactions.find((t) => t.id === s.exchange.transactionId));
  const consent = useAppStore((s) => s.consents.find((c) => c.id === s.exchange.consentId));
  const creds = useAppStore(useShallow((s) => s.credentials.filter((c) => s.exchange.credentialIds.includes(c.id))));
  const records = useAppStore(useShallow((s) => s.energyRecords.filter((r) => r.connectionId === s.exchange.connectionId && r.periodStart >= EXCHANGE_PERIOD.start && r.periodEnd <= EXCHANGE_PERIOD.end)));
  const hasBill = useAppStore((s) => s.bills.some((b) => b.connectionId === s.exchange.connectionId));
  const generate = useAppStore((s) => s.generatePack);

  // Refresh-safe: if verification passed but the pack wasn't generated yet, generate it (idempotent).
  useEffect(() => {
    if (verification === "verified" && !txId) generate();
  }, [verification, txId, generate]);

  const insights = useMemo(() => packInsights(records), [records]);

  return (
    <OnboardingShell step="energy-pack" title="Your energy profile is ready." subtitle="Here's what the verified exchange gave us, and what's still missing.">
      {!tx || !conn || !insights ? (
        <PageSkeleton />
      ) : (
        <div className="space-y-4">
          <Card className="bg-[linear-gradient(160deg,#ffffff_55%,#eef4ff)]">
            <div className="flex flex-wrap items-center gap-2">
              <SourceBadge source={records[0]?.source ?? "illustrative_demo"} verification="verified" simulated={tx.simulated} />
              <Chip tone="success" icon={BadgeCheck}>
                Credential verified
              </Chip>
            </div>
            <p className="mt-4 text-[13px] text-ink-2">Latest month · {monthLabel(insights.latest.month)}</p>
            <p className="tabular mt-1 text-[34px] font-semibold leading-none tracking-[-0.03em] text-ink">
              {insights.latest.kwh.toLocaleString("en-IN")} <span className="text-[16px] font-medium text-ink-2">kWh</span>
            </p>
            <p className="mt-3 text-[15px] leading-relaxed text-ink">
              Your sample record shows {formatKwh(insights.latest.kwh)} for {monthLabel(insights.latest.month)}, and {formatKwh(insights.total)} across{" "}
              {insights.months} months.
            </p>
            <p className="mt-2 text-[12.5px] text-ink-2">Illustrative demo data from a simulated credential — not an IES-verified value.</p>
          </Card>

          <TrendChart
            title="Monthly consumption"
            unit="kWh"
            period={formatPeriod(EXCHANGE_PERIOD.start, EXCHANGE_PERIOD.end)}
            highlightKey={insights.latest.month}
            data={insights.series.map((p) => ({ key: p.month, label: monthShort(p.month), value: p.kwh }))}
            summary={`Monthly consumption from ${monthLabel(insights.series[0].month)} to ${monthLabel(insights.latest.month)}: ${insights.series.map((p) => `${monthShort(p.month)} ${p.kwh} kWh`).join(", ")}.`}
          />

          <Card>
            <CardTitle>
              <span className="inline-flex items-center gap-2">
                <Lightbulb className="size-[18px] text-primary" aria-hidden /> Observation
              </span>
            </CardTitle>
            <p className="text-[14px] leading-relaxed text-ink">{insights.observation}</p>
            <p className="mt-2 text-[12.5px] text-ink-2">Based only on the six monthly values above. No savings estimate is shown because there isn&apos;t enough data to support one.</p>
          </Card>

          <Card>
            <CardTitle>Pack details</CardTitle>
            <DefinitionList
              items={[
                { label: "Business", value: business?.name ?? "—" },
                { label: "Site", value: site ? `${site.name}, ${site.city}` : "—" },
                { label: "Utility", value: utilityLabel(conn.utility).split(" — ")[0] },
                { label: "Connection", value: <span className="tabular">{conn.maskedReference}</span> },
                { label: "Period covered", value: formatPeriod(EXCHANGE_PERIOD.start, EXCHANGE_PERIOD.end) },
                { label: "Unit", value: "kWh (monthly totals)" },
                { label: "Credential source", value: creds.map((c) => CREDENTIAL_LABELS[c.credentialType]).join(" + ") },
                { label: "Issuer", value: creds[0]?.issuer ?? "—" },
                { label: "Status", value: <Chip tone="demo">Verified (simulated)</Chip> },
                { label: "Consent", value: consent ? `Given ${formatDateTime(consent.createdAt)}` : "—" },
                { label: "Receipt", value: <span className="tabular">{txId}</span> },
              ]}
            />
          </Card>

          <Card>
            <CardTitle>Missing data and limitations</CardTitle>
            <ul className="space-y-2.5 text-[14px] leading-relaxed text-ink-2">
              {!hasBill && (
                <li className="flex gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-warning" aria-hidden />
                  No bill linked yet, so cost, tariff and charge details aren&apos;t available. Energy credentials don&apos;t include an itemised bill.
                </li>
              )}
              <li className="flex gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-warning" aria-hidden />
                Monthly totals only — no interval, peak demand or power-factor data.
              </li>
              {insights.missing.length > 0 && (
                <li className="flex gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-danger" aria-hidden />
                  No data for {insights.missing.map((m) => monthLabel(m)).join(", ")}.
                </li>
              )}
              <li className="flex gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-ink-3" aria-hidden />
                Values come from a simulated credential. A live pilot must confirm which fields and how much history the utility provides.
              </li>
            </ul>
          </Card>

          <Notice tone="info" title="One transaction recorded">
            This exchange counts once: one connection, one period, one purpose. Retrying or revisiting won&apos;t create another.
          </Notice>

          <div className="space-y-3 pt-2">
            <LinkButton href={`/transactions/${txId}`} block icon={<Receipt className="size-4" aria-hidden />}>
              View transaction receipt
            </LinkButton>
            <LinkButton href="/home" variant="secondary" block trailingIcon={<ArrowRight className="size-4" aria-hidden />}>
              Go to energy overview
            </LinkButton>
          </div>
        </div>
      )}
    </OnboardingShell>
  );
}
