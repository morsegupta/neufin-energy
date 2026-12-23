"use client";

import { useSearchParams } from "next/navigation";
import { FileText, PlugZap, ReceiptText } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { ResumeCard } from "@/components/home/resume-card";
import { PageHeader } from "@/components/layout/app-shell";
import { BillSource } from "@/components/reconciliation/bill-source";
import { BillSummaryCard, BlockedState, ChargeBreakdown, ComparisonCard, ExceptionList, ExpectedBillCard } from "@/components/reconciliation/result";
import { ReportRow, ReportSheet, toCsv } from "@/components/report/report-sheet";
import { Button, LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SelectField } from "@/components/ui/field";
import { Headline } from "@/components/ui/headline";
import { EmptyState, Notice, PageSkeleton } from "@/components/ui/feedback";
import { PROVENANCE, provenanceOf } from "@/components/ui/status";
import { toast } from "@/components/ui/toast";
import { reportingMonth } from "@/lib/calculations/periods";
import { reconcile } from "@/lib/calculations/reconciliation";
import { DEMO_MONTHS, LATEST_MONTH, utilityLabel } from "@/lib/data/fixtures";
import { useBusinessScope } from "@/lib/data/selectors";
import { useAppStore } from "@/lib/data/store";
import { formatDateTime, formatInr, formatInrChange, formatNumber, formatPct, formatPeriod, monthLabel } from "@/lib/utils/format";

const MONTHS = [...DEMO_MONTHS, "2026-12"].reverse();

function BillReconciliation() {
  const params = useSearchParams();
  const completed = useAppStore((s) => s.onboarding.completed);
  const primaryId = useAppStore((s) => s.onboarding.primaryConnectionId);
  const costInLakh = useAppStore((s) => s.prefs.costInLakh);
  const addBill = useAppStore((s) => s.addBill);
  const updateBill = useAppStore((s) => s.updateBill);
  const logReport = useAppStore((s) => s.logReport);
  const logFeatureView = useAppStore((s) => s.logFeatureView);
  const { business, sites, connections, bills, energyRecords } = useBusinessScope();

  const initialConn = connections.find((c) => c.id === params.get("connection")) ?? connections.find((c) => c.id === primaryId) ?? connections[0];
  const [siteId, setSiteId] = useState(initialConn?.siteId ?? "");
  const [connectionId, setConnectionId] = useState(initialConn?.id ?? "");
  const [month, setMonth] = useState(LATEST_MONTH);
  const [billId, setBillId] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [ack, setAck] = useState(false);
  const [duplicate, setDuplicate] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    logFeatureView("bill_reconciliation");
  }, [logFeatureView]);

  if (!completed) {
    return (
      <>
        <PageHeader title="Bill reconciliation" back="/insights" />
        <ResumeCard />
      </>
    );
  }
  if (!connections.length) {
    return (
      <>
        <PageHeader title="Bill reconciliation" back="/insights" />
        <EmptyState icon={PlugZap} title="No electricity connections" action={<LinkButton href="/connections/new-site">Add a site</LinkButton>}>
          Add a connection to compare its bills with consumption records.
        </EmptyState>
      </>
    );
  }

  const siteConns = connections.filter((c) => c.siteId === siteId);
  const conn = connections.find((c) => c.id === connectionId) ?? siteConns[0];
  const site = sites.find((s) => s.id === conn?.siteId);
  const connBills = bills.filter((b) => b.connectionId === conn?.id).sort((a, b) => b.periodEnd.localeCompare(a.periodEnd));
  const connRecords = energyRecords.filter((r) => r.connectionId === conn?.id);
  const novRecord = connRecords.find((r) => reportingMonth(r.periodEnd) === "2026-11")?.consumptionKwh ?? null;

  // The bill in view: an explicit choice, else the bill on file for the selected month.
  const fileBill = connBills.find((b) => reportingMonth(b.periodEnd) === month);
  const bill = picking ? undefined : (billId ? connBills.find((b) => b.id === billId) : undefined) ?? fileBill;
  const result = bill ? reconcile(bill, connRecords, { acknowledgeMismatch: ack }) : null;

  const selectBill = (id: string, known?: { periodEnd: string }) => {
    const b = known ?? connBills.find((x) => x.id === id) ?? bills.find((x) => x.id === id);
    setBillId(id);
    if (b) setMonth(reportingMonth(b.periodEnd));
    setPicking(false);
    setAck(false);
    setDuplicate(null);
  };

  const reportPeriod = bill ? formatPeriod(bill.periodStart, bill.periodEnd) : "";
  const summaryText =
    bill && result
      ? [
          `Bill reconciliation — ${business?.name ?? ""}, ${site?.name ?? ""}`,
          `Connection: ${conn ? `${utilityLabel(conn.utility).split(" — ")[0]} ${conn.maskedReference}` : ""}`,
          `Billing period: ${reportPeriod}`,
          `Billed: ${bill.billedUnitsKwh != null ? `${formatNumber(bill.billedUnitsKwh)} kWh` : "not stated"} (${PROVENANCE[provenanceOf(bill.source)].label})`,
          result.record ? `Recorded: ${formatNumber(result.record.consumptionKwh)} kWh (${PROVENANCE[provenanceOf(result.record.source, result.record.verificationStatus, result.record.simulated)].label})` : "Recorded: no record",
          result.variancePct != null ? `Difference: ${formatNumber(result.differenceKwh!)} kWh; variance ${formatPct(result.variancePct, 1, true)} = (billed − recorded) ÷ billed × 100` : `Status: ${result.exceptions[0]?.title}`,
          result.extraInr != null ? `Billed ${formatInr(bill.amountInr!, false)}; expected ${formatInr(result.expectedInr!, false)} (estimate); difference ${formatInrChange(result.extraInr)}` : "Expected amount: not available",
          `Exceptions: ${result.exceptions.map((e) => e.title).join("; ")}`,
          "Illustrative demo — not an audited result.",
        ].join("\n")
      : "";
  const csv =
    bill && result
      ? toCsv([
          ["field", "value"],
          ["business", business?.name],
          ["site", site?.name],
          ["connection", conn?.maskedReference],
          ["period_start", bill.periodStart],
          ["period_end", bill.periodEnd],
          ["billed_units_kwh", bill.billedUnitsKwh],
          ["bill_source", bill.source],
          ["recorded_units_kwh", result.record?.consumptionKwh],
          ["record_source", result.record?.source],
          ["record_simulated", result.record?.simulated ? "yes" : "no"],
          ["difference_kwh", result.differenceKwh],
          ["variance_pct", result.variancePct?.toFixed(2)],
          ["billed_amount_inr", bill.amountInr],
          ["expected_amount_inr_estimate", result.expectedInr],
          ["difference_inr", result.extraInr],
          ["formula", "(billed - recorded) / billed * 100"],
          ...result.exceptions.map((e) => [`exception:${e.code}`, e.title]),
        ])
      : "";

  return (
    <>
      <PageHeader title="Bill reconciliation" subtitle="Were you billed more than you should have been?" back="/insights" />

      {bill && result?.extraInr != null && (
        <Headline
          label={`${site?.name ?? "Site"} · ${monthLabel(reportingMonth(bill.periodEnd))}`}
          value={formatInrChange(result.extraInr)}
          tone={result.severity === "within" ? "good" : result.extraInr > 0 ? "loss" : "neutral"}
          aside={<span className="font-medium text-ink">{result.severity === "within" ? "within tolerance" : result.extraInr > 0 ? "billed above expected" : "billed below expected"}</span>}
        >
          <dl className="grid grid-cols-2 gap-3 border-t border-line pt-3">
            <div>
              <dt>Billed</dt>
              <dd className="tabular text-[17px] font-semibold text-ink">{formatInr(bill.amountInr!, false)}</dd>
            </div>
            <div>
              <dt>Expected (estimate)</dt>
              <dd className="tabular text-[17px] font-semibold text-ink">{formatInr(result.expectedInr!, false)}</dd>
            </div>
          </dl>
          {result.severity !== "within" && (
            <p className="mt-3">
              The bill has {formatNumber(Math.abs(result.differenceKwh!))} kWh {result.differenceKwh! > 0 ? "more" : "less"} than the meter record. It&apos;s a gap to raise with the utility, not proof of an error.
            </p>
          )}
        </Headline>
      )}

      <div className="lg:grid lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start lg:gap-6">
        <div className="space-y-4 lg:sticky lg:top-6">
          <Card>
            <div className="space-y-4">
              <SelectField
                label="Site"
                value={site?.id ?? ""}
                options={sites.filter((s) => connections.some((c) => c.siteId === s.id)).map((s) => ({ value: s.id, label: s.name }))}
                onValueChange={(v) => {
                  setSiteId(v);
                  setConnectionId(connections.find((c) => c.siteId === v)?.id ?? "");
                  setBillId(null);
                  setAck(false);
                  setPicking(false);
                }}
              />
              <SelectField
                label="Connection"
                value={conn?.id ?? ""}
                options={siteConns.map((c) => ({ value: c.id, label: `${utilityLabel(c.utility).split(" — ")[0]} ${c.maskedReference}` }))}
                onValueChange={(v) => {
                  setConnectionId(v);
                  setBillId(null);
                  setAck(false);
                  setPicking(false);
                }}
              />
              <SelectField
                label="Billing period"
                value={month}
                options={MONTHS.map((m) => ({ value: m, label: monthLabel(m) }))}
                onValueChange={(v) => {
                  setMonth(v);
                  setBillId(null);
                  setAck(false);
                  setPicking(false);
                }}
              />
            </div>
            <p className="mt-3 text-[12.5px] text-ink-2">
              Meter record: {connRecords.length ? `${connRecords.length} month${connRecords.length > 1 ? "s" : ""} on file` : "none for this connection"}.
            </p>
          </Card>
          {(!bill || picking) && conn && (
            <BillSource
              connectionId={conn.id}
              month={month}
              novRecordKwh={novRecord}
              billsOnFile={connBills}
              onOpen={selectBill}
              onAdd={(input) => {
                const r = addBill(input);
                if (r.duplicateOf) {
                  setDuplicate(r.duplicateOf.id);
                  return;
                }
                if (r.bill) {
                  toast(input.source === "customer_uploaded" ? "Bill uploaded" : "Sample bill added");
                  selectBill(r.bill.id, r.bill);
                }
              }}
            />
          )}
        </div>

        <div className="mt-4 space-y-4 lg:mt-0" aria-live="polite">
          {duplicate && (
            <Notice
              tone="warning"
              title="This bill is already on file"
              role="alert"
              action={
                <>
                  <Button size="sm" onClick={() => selectBill(duplicate)}>
                    Open the existing bill
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => setDuplicate(null)}>
                    Dismiss
                  </Button>
                </>
              }
            >
              A bill for the same connection and period exists, so it wasn&apos;t added again. Duplicates would double-count consumption and cost.
            </Notice>
          )}

          {!bill || !result ? (
            <EmptyState icon={ReceiptText} title={`No bill for ${monthLabel(month)} yet`}>
              Choose a sample bill or upload one to compare it with the consumption record.
            </EmptyState>
          ) : (
            <>
              <BillSummaryCard bill={bill} costInLakh={costInLakh} onChangeBill={() => setPicking(true)} />
              {result.status === "blocked" && (
                <BlockedState
                  result={result}
                  bill={bill}
                  connectionId={conn!.id}
                  onPickAnother={() => setPicking(true)}
                  onSaveUnits={(kwh) => {
                    updateBill(bill.id, { billedUnitsKwh: kwh });
                    toast("Billed units saved");
                  }}
                />
              )}
              {result.periodMatch === "partial" && result.status !== "blocked" && (
                <Notice tone="warning" title="Billing and meter periods differ" role={ack ? undefined : "alert"}>
                  {result.exceptions[0].detail}
                  <label className="mt-3 flex cursor-pointer items-start gap-2.5">
                    <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-0.5 size-5 accent-[var(--color-primary)]" />
                    <span className="text-[14px] text-ink">Compare anyway — I understand the periods differ</span>
                  </label>
                </Notice>
              )}
              <ExpectedBillCard result={result} bill={bill} />
              <ComparisonCard result={result} bill={bill} />
              <ChargeBreakdown bill={bill} costInLakh={costInLakh} />
              {result.status !== "blocked" && <ExceptionList items={result.exceptions} />}
              <Button
                block
                variant={result.status === "ready" ? "primary" : "secondary"}
                icon={<FileText className="size-4" aria-hidden />}
                onClick={() => {
                  setReportOpen(true);
                  logReport("Bill reconciliation", reportPeriod, `${site?.name ?? ""} · ${reportPeriod}`);
                }}
              >
                Generate reconciliation report
              </Button>
            </>
          )}
        </div>
      </div>

      {bill && result && (
        <ReportSheet
          open={reportOpen}
          onClose={() => setReportOpen(false)}
          title="Reconciliation report"
          subtitle={`${site?.name ?? ""} · ${reportPeriod}`}
          summaryText={summaryText}
          csv={csv}
          csvName={`reconciliation-${bill.periodStart}-${bill.periodEnd}.csv`}
        >
          <p className="rounded-xl bg-demo px-3 py-2 text-[12.5px] text-demo-ink">Illustrative demo report. Not an audited or IES-verified result.</p>
          <div>
            <ReportRow label="Business" value={business?.name} />
            <ReportRow label="Site" value={site ? `${site.name}, ${site.city}` : "—"} />
            <ReportRow label="Connection" value={conn ? `${utilityLabel(conn.utility).split(" — ")[0]} ${conn.maskedReference}` : "—"} />
            <ReportRow label="Billing period" value={reportPeriod} />
            <ReportRow label="Billed units" value={bill.billedUnitsKwh != null ? `${formatNumber(bill.billedUnitsKwh)} kWh` : "Not stated"} />
            <ReportRow label="Bill source" value={PROVENANCE[provenanceOf(bill.source)].label} />
            <ReportRow label="Recorded units" value={result.record ? `${formatNumber(result.record.consumptionKwh)} kWh (${formatPeriod(result.record.periodStart, result.record.periodEnd)})` : "No record"} />
            <ReportRow label="Record source" value={result.record ? PROVENANCE[provenanceOf(result.record.source, result.record.verificationStatus, result.record.simulated)].label : "—"} />
            {result.variancePct != null && (
              <>
                <ReportRow label="Difference" value={`${result.differenceKwh! > 0 ? "+" : ""}${formatNumber(result.differenceKwh!)} kWh`} />
                <ReportRow label="Variance" value={formatPct(result.variancePct, 1, true)} />
              </>
            )}
            {bill.amountInr != null && <ReportRow label="Bill amount" value={formatInr(bill.amountInr, false)} />}
            {result.extraInr != null && (
              <>
                <ReportRow label="Expected amount (estimate)" value={formatInr(result.expectedInr!, false)} />
                <ReportRow label="Difference in amount" value={formatInrChange(result.extraInr)} />
              </>
            )}
          </div>
          <p className="font-mono text-[12.5px] text-ink-2">Variance % = (Billed − Recorded) ÷ Billed × 100</p>
          <div>
            <p className="font-semibold text-ink">Exceptions</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-ink-2">
              {result.exceptions.map((e) => (
                <li key={e.code}>
                  <span className="text-ink">{e.title}.</span> {e.detail}
                </li>
              ))}
            </ul>
          </div>
          <p className="text-[12px] text-ink-3">Generated {formatDateTime(new Date().toISOString())} · Neufin Energy (demo)</p>
        </ReportSheet>
      )}
    </>
  );
}

export default function BillReconciliationPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BillReconciliation />
    </Suspense>
  );
}
