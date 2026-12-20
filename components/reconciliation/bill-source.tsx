"use client";

import { Download, FileSpreadsheet, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { DemoOutcome } from "@/components/onboarding/onboarding-shell";
import { downloadText } from "@/components/report/report-sheet";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/chips";
import { TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/feedback";
import { FileDrop, type PickedFile } from "@/components/ui/file-drop";
import { SourceBadge } from "@/components/ui/status";
import { parseBillCsv } from "@/lib/calculations/reconciliation";
import { SAMPLE_BILL_CSV, SAMPLE_BILL_OPTIONS, monthBounds } from "@/lib/data/fixtures";
import type { BillInput } from "@/lib/data/store";
import type { BillRecord } from "@/lib/types";
import { cn, formatNumber, formatPeriod, formatInr } from "@/lib/utils/format";

type UploadState =
  | { status: "idle" }
  | { status: "uploading"; file: PickedFile }
  | { status: "failed"; file: PickedFile; error: string }
  | { status: "preview"; file: PickedFile; bill: Omit<BillInput, "connectionId" | "source"> }
  | { status: "manual"; file: PickedFile; reason: string };

export function BillSource({
  connectionId,
  month,
  novRecordKwh,
  billsOnFile,
  onAdd,
  onOpen,
}: {
  connectionId: string;
  month: string;
  novRecordKwh: number | null;
  billsOnFile: BillRecord[];
  onAdd: (input: BillInput) => void;
  onOpen: (billId: string) => void;
}) {
  const [tab, setTab] = useState<"sample" | "upload">("sample");
  const [upload, setUpload] = useState<UploadState>({ status: "idle" });
  const [uploadOutcome, setUploadOutcome] = useState<"success" | "fail">("success");

  async function handlePick(file: PickedFile) {
    setUpload({ status: "uploading", file });
    await new Promise((r) => setTimeout(r, 900));
    if (uploadOutcome === "fail") {
      setUpload({ status: "failed", file, error: "The upload didn't finish. Check your connection and try again — nothing was saved." });
      return;
    }
    if (file.kind === "csv") {
      let text = "";
      try {
        text = await file.file.text();
      } catch {
        setUpload({ status: "failed", file, error: "We couldn't read the file. Try uploading it again." });
        return;
      }
      const parsed = parseBillCsv(text);
      if (!parsed.ok) {
        setUpload({ status: "manual", file, reason: `We couldn't read this bill: ${parsed.error} Enter the values from the bill instead.` });
        return;
      }
      setUpload({ status: "preview", file, bill: { ...parsed.bill, fileName: file.file.name, label: "Uploaded bill" } });
      return;
    }
    setUpload({ status: "manual", file, reason: "Automatic reading of PDFs and images isn't available in the demo. Enter the values shown on the bill." });
  }

  return (
    <Card>
      <p className="text-[15px] font-semibold text-ink">Choose a bill</p>
      <p className="mt-0.5 text-[13px] text-ink-2">Use a sample bill, or upload one for this connection.</p>
      <SegmentedControl
        className="mt-3"
        label="Bill source"
        value={tab}
        onChange={(v) => setTab(v as "sample" | "upload")}
        options={[
          { value: "sample", label: "Sample bills" },
          { value: "upload", label: "Upload a bill" },
        ]}
      />

      {tab === "sample" ? (
        <ul className="mt-4 space-y-2" aria-label="Sample bills">
          {SAMPLE_BILL_OPTIONS.map((o) => {
            const preview = o.build(novRecordKwh);
            return (
              <li key={o.key}>
                <button
                  type="button"
                  onClick={() => onAdd({ ...preview, connectionId })}
                  className="flex w-full items-center gap-3 rounded-2xl border border-line-strong bg-card p-3 text-left transition-colors hover:border-primary hover:bg-surface-blue"
                >
                  <FileSpreadsheet className="size-5 shrink-0 text-primary" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14px] font-medium text-ink">{o.title}</span>
                    <span className="block text-[12.5px] text-ink-2">
                      {o.description} · {formatPeriod(preview.periodStart, preview.periodEnd)}
                      {preview.billedUnitsKwh != null ? ` · ${formatNumber(preview.billedUnitsKwh)} kWh` : ""}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
          <li className="pt-1 text-[12px] text-ink-2">Sample bills are illustrative and scale from this connection&apos;s meter record.</li>
        </ul>
      ) : (
        <div className="mt-4 space-y-4">
          {upload.status === "idle" && <FileDrop onPick={handlePick} />}
          {upload.status === "uploading" && (
            <div className="flex items-center gap-3 rounded-[20px] border border-line-strong p-4" role="status">
              <LoaderCircle className="size-5 animate-spin text-primary" aria-hidden />
              <span className="text-[14px] text-ink">Uploading {upload.file.file.name}…</span>
            </div>
          )}
          {upload.status === "failed" && (
            <Notice tone="danger" title="Upload failed" role="alert" action={<Button size="sm" onClick={() => handlePick(upload.file)}>Try again</Button>}>
              {upload.error}
            </Notice>
          )}
          {upload.status === "preview" && (
            <div className="space-y-3">
              <FileDrop picked={upload.file} onPick={handlePick} onClear={() => setUpload({ status: "idle" })} />
              <div className="rounded-[20px] bg-surface p-4">
                <p className="text-[14px] font-semibold text-ink">Values read from the file</p>
                <ul className="mt-2 space-y-1 text-[13.5px] text-ink-2">
                  <li>Period: {formatPeriod(upload.bill.periodStart, upload.bill.periodEnd)}</li>
                  <li>Billed units: {upload.bill.billedUnitsKwh != null ? `${formatNumber(upload.bill.billedUnitsKwh)} kWh` : "not stated"}</li>
                  <li>Amount: {upload.bill.amountInr != null ? formatInr(upload.bill.amountInr) : "not stated"}</li>
                  <li>Charge lines: {upload.bill.charges?.length ?? 0}</li>
                </ul>
                <SourceBadge source="customer_uploaded" className="mt-3" />
              </div>
              <Button block onClick={() => onAdd({ ...upload.bill, connectionId, source: "customer_uploaded" })}>
                Use these values
              </Button>
            </div>
          )}
          {upload.status === "manual" && (
            <ManualBillForm
              file={upload.file}
              reason={upload.reason}
              month={month}
              onClear={() => setUpload({ status: "idle" })}
              onSave={(b) => onAdd({ ...b, connectionId, source: "customer_uploaded", fileName: upload.file.file.name, label: "Uploaded bill" })}
            />
          )}
          <button
            type="button"
            onClick={() => downloadText("sample-bill.csv", SAMPLE_BILL_CSV)}
            className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[13px] font-medium text-primary-pressed hover:bg-primary-soft"
          >
            <Download className="size-4" aria-hidden /> Download a sample CSV bill
          </button>
          <DemoOutcome<"success" | "fail">
            label="Upload outcome"
            value={uploadOutcome}
            onChange={setUploadOutcome}
            options={[
              { value: "success", label: "Uploads succeed" },
              { value: "fail", label: "Upload fails" },
            ]}
          />
        </div>
      )}

      {billsOnFile.length > 0 && (
        <div className="mt-5 border-t border-line pt-4">
          <p className="text-[13px] font-medium text-ink-2">Bills on file for this connection</p>
          <ul className="mt-2 space-y-1">
            {billsOnFile.map((b) => (
              <li key={b.id}>
                <button type="button" onClick={() => onOpen(b.id)} className={cn("flex w-full items-center justify-between gap-3 rounded-xl px-2 py-2 text-left hover:bg-surface")}>
                  <span className="text-[14px] text-ink">{formatPeriod(b.periodStart, b.periodEnd)}</span>
                  <span className="tabular text-[13px] text-ink-2">{b.billedUnitsKwh != null ? `${formatNumber(b.billedUnitsKwh)} kWh` : "units missing"}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

function ManualBillForm({
  file,
  reason,
  month,
  onSave,
  onClear,
}: {
  file: PickedFile;
  reason: string;
  month: string;
  onSave: (b: { periodStart: string; periodEnd: string; billedUnitsKwh?: number; amountInr?: number }) => void;
  onClear: () => void;
}) {
  const bounds = monthBounds(month);
  const [start, setStart] = useState(bounds.start);
  const [end, setEnd] = useState(bounds.end);
  const [units, setUnits] = useState("");
  const [amount, setAmount] = useState("");
  const [tried, setTried] = useState(false);
  const u = units.trim() ? Number(units.replace(/,/g, "")) : undefined;
  const a = amount.trim() ? Number(amount.replace(/,/g, "")) : undefined;
  const errors = {
    start: !start ? "Enter the start date." : undefined,
    end: !end ? "Enter the end date." : end < start ? "The period ends before it starts." : undefined,
    units: u != null && (!Number.isFinite(u) || u <= 0) ? "Enter a number above zero, or leave blank if the bill doesn't state units." : undefined,
    amount: a != null && (!Number.isFinite(a) || a < 0) ? "Enter a valid amount." : undefined,
  };
  const valid = !Object.values(errors).some(Boolean);
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (valid) onSave({ periodStart: start, periodEnd: end, billedUnitsKwh: u != null ? Math.round(u) : undefined, amountInr: a });
      }}
    >
      <FileDrop picked={file} onPick={() => {}} onClear={onClear} />
      <Notice tone="demo">{reason}</Notice>
      <div className="grid grid-cols-2 gap-3">
        <TextField label="Period start" type="date" value={start} onValueChange={setStart} error={tried ? errors.start : undefined} />
        <TextField label="Period end" type="date" value={end} onValueChange={setEnd} error={tried ? errors.end : undefined} />
      </div>
      <TextField label="Billed units (kWh)" inputMode="numeric" value={units} onValueChange={setUnits} error={tried ? errors.units : undefined} helper="Leave blank if the bill doesn't state units." />
      <TextField label="Bill amount (₹)" optional inputMode="decimal" value={amount} onValueChange={setAmount} error={tried ? errors.amount : undefined} />
      <Button type="submit" block>
        Save bill
      </Button>
    </form>
  );
}
