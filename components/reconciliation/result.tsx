"use client";

import Link from "next/link";
import { AlertTriangle, CheckCircle2, FileText, Info, XCircle } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/feedback";
import { Chip, SourceBadge } from "@/components/ui/status";
import { LARGE_VARIANCE_PCT, TOLERANCE_PCT, type ReconciliationResult, type ReconException } from "@/lib/calculations/reconciliation";
import type { BillRecord } from "@/lib/types";
import { cn, formatInr, formatInrChange, formatNumber, formatPct, formatPeriod } from "@/lib/utils/format";

export function BillSummaryCard({ bill, costInLakh, onChangeBill }: { bill: BillRecord; costInLakh: boolean; onChangeBill?: () => void }) {
  const rate = bill.amountInr && bill.billedUnitsKwh ? bill.amountInr / bill.billedUnitsKwh : null;
  return (
    <Card>
      <CardTitle
        action={
          onChangeBill && (
            <button type="button" onClick={onChangeBill} className="rounded-full px-2 py-1 text-[13px] font-medium text-primary-pressed hover:bg-primary-soft">
              Use a different bill
            </button>
          )
        }
      >
        Bill summary
      </CardTitle>
      <div className="flex flex-wrap items-center gap-2">
        <SourceBadge source={bill.source} />
        {bill.fileName && (
          <Chip tone="neutral" icon={FileText}>
            {bill.fileName}
          </Chip>
        )}
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
        <div>
          <dt className="text-[12.5px] text-ink-2">Billing period</dt>
          <dd className="text-[14px] font-medium text-ink">{formatPeriod(bill.periodStart, bill.periodEnd)}</dd>
        </div>
        <div>
          <dt className="text-[12.5px] text-ink-2">Billed units</dt>
          <dd className={cn("tabular text-[14px] font-medium", bill.billedUnitsKwh == null ? "text-danger-ink" : "text-ink")}>
            {bill.billedUnitsKwh == null ? "Not stated" : `${formatNumber(bill.billedUnitsKwh)} kWh`}
          </dd>
        </div>
        <div>
          <dt className="text-[12.5px] text-ink-2">Bill amount</dt>
          <dd className="tabular text-[14px] font-medium text-ink">{bill.amountInr != null ? formatInr(bill.amountInr, costInLakh) : "Not stated"}</dd>
        </div>
        <div>
          <dt className="text-[12.5px] text-ink-2">Effective rate</dt>
          <dd className="tabular text-[14px] font-medium text-ink">{rate ? `₹${rate.toFixed(2)}/kWh` : "—"}</dd>
        </div>
      </dl>
    </Card>
  );
}

/** Gauge from −15% to +15% showing the tolerance bands and the variance marker. */
function VarianceGauge({ pct }: { pct: number }) {
  const range = 15;
  const clamp = Math.max(-range, Math.min(range, pct));
  const pos = ((clamp + range) / (2 * range)) * 100;
  const band = (from: number, to: number) => ({ left: `${((from + range) / (2 * range)) * 100}%`, width: `${((to - from) / (2 * range)) * 100}%` });
  return (
    <div className="mt-4" aria-hidden>
      <div className="relative h-3 rounded-full bg-danger-soft">
        <div className="absolute inset-y-0 rounded-full bg-warning-soft" style={band(-LARGE_VARIANCE_PCT, LARGE_VARIANCE_PCT)} />
        <div className="absolute inset-y-0 rounded-full bg-success-soft" style={band(-TOLERANCE_PCT, TOLERANCE_PCT)} />
        <div className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-primary shadow" style={{ left: `${pos}%` }} />
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-ink-2">
        <span>−15%</span>
        <span>±{TOLERANCE_PCT}% tolerance</span>
        <span>+15%</span>
      </div>
    </div>
  );
}

/** Shows how the expected amount is built, so the headline can be checked line by line. */
export function ExpectedBillCard({ result, bill }: { result: ReconciliationResult; bill: BillRecord }) {
  const e = result.expected;
  if (!e || bill.amountInr == null) return null;
  const lines = e.basis === "charge_lines";
  const rows = [
    { label: lines ? "Energy charges and duty" : "Whole bill at its average rate", billed: e.variableInr, expected: e.variableInr - e.extraInr },
    ...(lines ? [{ label: "Fixed, demand and other", billed: e.unchangedInr, expected: e.unchangedInr }] : []),
  ];
  return (
    <Card>
      <CardTitle action={<Chip tone="neutral">Estimate</Chip>}>Billed vs expected amount</CardTitle>
      <table className="w-full text-[13.5px]">
        <thead>
          <tr className="text-ink-2">
            <th className="pb-2 text-left font-medium">Charge</th>
            <th className="pb-2 pl-2 text-right font-medium">Billed</th>
            <th className="pb-2 pl-2 text-right font-medium">Expected</th>
          </tr>
        </thead>
        <tbody className="tabular text-ink">
          {rows.map((r) => (
            <tr key={r.label} className="border-t border-line">
              <td className="py-2.5 pr-2">{r.label}</td>
              <td className="py-2.5 pl-2 text-right">{formatInr(r.billed, false)}</td>
              <td className="py-2.5 pl-2 text-right">{formatInr(r.expected, false)}</td>
            </tr>
          ))}
          <tr className="border-t border-line-strong font-semibold">
            <td className="py-2.5">Total</td>
            <td className="py-2.5 pl-2 text-right">{formatInr(bill.amountInr, false)}</td>
            <td className="py-2.5 pl-2 text-right">{formatInr(e.expectedInr, false)}</td>
          </tr>
        </tbody>
      </table>
      <p className="mt-2 text-[12.5px] leading-relaxed text-ink-2">
        {lines ? "Energy charges and duty are recalculated on the recorded units. Fixed charges stay as billed." : "This bill has no charge lines, so the whole amount is scaled to the recorded units."} Difference: {formatInrChange(e.extraInr)}. The utility&apos;s tariff order isn&apos;t applied yet.
      </p>
    </Card>
  );
}

export function ComparisonCard({ result, bill }: { result: ReconciliationResult; bill: BillRecord }) {
  if (result.status !== "ready" || result.billedKwh == null || result.recordedKwh == null || result.variancePct == null || !result.record) return null;
  const max = Math.max(result.billedKwh, result.recordedKwh);
  const sev = result.severity!;
  const sevChip = sev === "within" ? <Chip tone="success">Within tolerance</Chip> : sev === "review" ? <Chip tone="warning">Needs review</Chip> : <Chip tone="danger">Unusually large</Chip>;
  const rows = [
    { label: "Billed units", kwh: result.billedKwh, badge: <SourceBadge source={bill.source} />, color: "bg-primary" },
    { label: "Recorded units", kwh: result.recordedKwh, badge: <SourceBadge source={result.record.source} verification={result.record.verificationStatus} simulated={result.record.simulated} />, color: "bg-[#9DBDF9]" },
  ];
  return (
    <Card>
      <CardTitle action={sevChip}>Billed vs recorded</CardTitle>
      <ul className="space-y-4">
        {rows.map((r) => (
          <li key={r.label}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[13px] text-ink-2">{r.label}</span>
              <span className="tabular text-[18px] font-semibold text-ink">{formatNumber(r.kwh)} kWh</span>
            </div>
            <div className="mt-1.5 h-2.5 rounded-full bg-surface">
              <div className={cn("h-full rounded-full", r.color)} style={{ width: `${(r.kwh / max) * 100}%` }} />
            </div>
            <div className="mt-1.5">{r.badge}</div>
          </li>
        ))}
      </ul>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-surface p-3">
          <p className="text-[12.5px] text-ink-2">Difference</p>
          <p className="tabular text-[22px] font-semibold text-ink">
            {result.differenceKwh! > 0 ? "+" : ""}
            {formatNumber(result.differenceKwh!)} <span className="text-[13px] font-medium text-ink-2">kWh</span>
          </p>
        </div>
        <div className="rounded-2xl bg-surface p-3">
          <p className="text-[12.5px] text-ink-2">Variance</p>
          <p className={cn("tabular text-[22px] font-semibold", sev === "within" ? "text-success-ink" : sev === "review" ? "text-warning-ink" : "text-danger-ink")}>{formatPct(result.variancePct, 1, true)}</p>
        </div>
      </div>
      <VarianceGauge pct={result.variancePct} />
      <div className="mt-4 rounded-2xl bg-surface-blue p-3 text-[13px] leading-relaxed text-ink">
        <p className="font-medium">How it&apos;s calculated</p>
        <p className="tabular mt-1 font-mono text-[12.5px]">Variance % = (Billed − Recorded) ÷ Billed × 100</p>
        <p className="tabular mt-1 font-mono text-[12.5px] text-ink-2">
          = ({formatNumber(result.billedKwh)} − {formatNumber(result.recordedKwh)}) ÷ {formatNumber(result.billedKwh)} × 100 = {formatPct(result.variancePct, 1, true)}
        </p>
        <p className="mt-1 text-[12px] text-ink-2">
          Bands (demo assumption): within ±{TOLERANCE_PCT}% is tolerance, up to ±{LARGE_VARIANCE_PCT}% needs review, beyond that is unusually large.
        </p>
      </div>
    </Card>
  );
}

export function ChargeBreakdown({ bill, costInLakh }: { bill: BillRecord; costInLakh: boolean }) {
  if (!bill.charges?.length || bill.amountInr == null) return null;
  return (
    <Card>
      <CardTitle action={<SourceBadge source={bill.source} />}>Charge breakdown</CardTitle>
      <ul className="space-y-3">
        {bill.charges.map((c) => {
          const share = (c.amountInr / bill.amountInr!) * 100;
          return (
            <li key={c.label}>
              <div className="flex justify-between gap-3 text-[14px]">
                <span className="text-ink">{c.label}</span>
                <span className="tabular font-medium text-ink">{formatInr(c.amountInr, costInLakh)}</span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-surface">
                <div className="h-full rounded-full bg-[#9DBDF9]" style={{ width: `${share}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-[12.5px] text-ink-2">Read from the bill, not from the energy credential — credentials don&apos;t include an itemised bill.</p>
    </Card>
  );
}

export function ExceptionList({ items }: { items: ReconException[] }) {
  const icon = { danger: XCircle, warning: AlertTriangle, info: Info, success: CheckCircle2 } as const;
  const cls = { danger: "bg-danger-soft text-danger-ink", warning: "bg-warning-soft text-warning-ink", info: "bg-primary-soft text-primary", success: "bg-success-soft text-success-ink" } as const;
  return (
    <Card>
      <CardTitle>Exceptions and notes</CardTitle>
      <ul className="space-y-3">
        {items.map((e) => {
          const Icon = icon[e.tone];
          return (
            <li key={e.code} className="flex gap-3">
              <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", cls[e.tone])}>
                <Icon className="size-4" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-[14px] font-medium text-ink">{e.title}</p>
                <p className="text-[13px] leading-snug text-ink-2">{e.detail}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

export function BlockedState({
  result,
  bill,
  onSaveUnits,
  connectionId,
  onPickAnother,
}: {
  result: ReconciliationResult;
  bill: BillRecord;
  onSaveUnits: (kwh: number) => void;
  connectionId: string;
  onPickAnother: () => void;
}) {
  const [units, setUnits] = useState("");
  const [tried, setTried] = useState(false);
  const top = result.exceptions[0];
  const n = Number(units.replace(/,/g, ""));
  const err = !units.trim() ? "Enter the billed units." : !Number.isFinite(n) || n <= 0 ? "Enter a number above zero." : undefined;
  return (
    <Notice tone="danger" title={top.title} role="alert">
      {top.detail}
      {top.code === "MISSING_BILLED_UNITS" && bill.billedUnitsKwh == null && (
        <form
          className="mt-3 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            setTried(true);
            if (!err) onSaveUnits(Math.round(n));
          }}
        >
          <TextField label="Billed units from the bill (kWh)" inputMode="numeric" value={units} onValueChange={setUnits} error={tried ? err : undefined} />
          <Button type="submit" size="md">
            Save and compare
          </Button>
          <p className="text-[12.5px] text-ink-2">Values you type are labelled customer-uploaded.</p>
        </form>
      )}
      {top.code === "NO_CONSUMPTION_RECORD" && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={onPickAnother}>
            Choose another bill
          </Button>
          <Link href={`/connections/${connectionId}`} className="inline-flex h-9 items-center rounded-[12px] px-3 text-[13px] font-medium text-primary-pressed hover:bg-primary-soft">
            View connection data
          </Link>
        </div>
      )}
    </Notice>
  );
}
