"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { ConnectionSummary, useExchangeContext } from "@/components/onboarding/connection-summary";
import { Button } from "@/components/ui/button";
import { SelectField, TextField } from "@/components/ui/field";
import { Notice, PageSkeleton } from "@/components/ui/feedback";
import { FileDrop, type PickedFile } from "@/components/ui/file-drop";
import { toast } from "@/components/ui/toast";
import { DEMO_MONTHS, monthBounds } from "@/lib/data/fixtures";
import { useAppStore } from "@/lib/data/store";
import { monthLabel } from "@/lib/utils/format";

const MONTHS = [...DEMO_MONTHS, "2026-12"].reverse();

/** Manual document fallback: customer-uploaded, never labelled verified, never a transaction. */
export default function ManualUploadPage() {
  const router = useRouter();
  const { conn } = useExchangeContext();
  const submit = useAppStore((s) => s.submitManualRecord);
  const completed = useAppStore((s) => s.onboarding.completed);
  const bills = useAppStore((s) => s.bills);
  const records = useAppStore((s) => s.energyRecords);
  const [file, setFile] = useState<PickedFile | null>(null);
  const [month, setMonth] = useState("2026-11");
  const [kwh, setKwh] = useState("");
  const [tried, setTried] = useState(false);

  useEffect(() => {
    if (!conn) router.replace("/onboarding/connection");
  }, [conn, router]);
  if (!conn) return <PageSkeleton />;

  const back = completed ? `/connections/${conn.id}` : "/onboarding/authority";

  /** Attaches an illustrative sample document and fills in its units, so the demo can be completed. */
  function attachSampleDocument(m: string) {
    const b = monthBounds(m);
    const onFile =
      bills.find((x) => x.connectionId === conn!.id && x.periodEnd.slice(0, 7) === m && x.billedUnitsKwh != null)?.billedUnitsKwh ??
      records.find((x) => x.connectionId === conn!.id && x.periodEnd.slice(0, 7) === m)?.consumptionKwh;
    const units = onFile ?? 48600;
    const text = `SAMPLE ELECTRICITY BILL (ILLUSTRATIVE)\nConnection ${conn!.maskedReference}\nPeriod ${b.start} to ${b.end}\nUnits billed: ${units} kWh\n`;
    const file = new File([text], `sample-bill-${m}.pdf`, { type: "application/pdf" });
    setFile({ file, kind: "document" });
    setKwh(units.toLocaleString("en-IN"));
    toast("Sample document attached — review the units, then save", "info");
  }

  const n = Number(kwh.replace(/,/g, ""));
  const kwhError = !kwh.trim() ? "Enter the billed units from the document." : !Number.isFinite(n) || n <= 0 ? "Enter a number above zero." : n > 50_000_000 ? "That looks too large — check the units." : undefined;
  const fileError = !file ? "Attach the bill or meter document." : undefined;
  const valid = !kwhError && !fileError;

  return (
    <div className="mx-auto min-h-dvh w-full max-w-lg px-5 pb-12 pt-[max(16px,env(safe-area-inset-top))]">
      <Link href={back} aria-label="Back" className="flex size-11 items-center justify-center rounded-full bg-card shadow-[var(--shadow-card)]">
        <ChevronLeft className="size-5" aria-hidden />
      </Link>
      <h1 className="mt-5 text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink">Add consumption from a document</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-2">Use this when a credential isn&apos;t available. We&apos;ll label it customer-uploaded and unverified, and it won&apos;t count as a verified exchange.</p>

      <div className="mt-6 space-y-5">
        <ConnectionSummary compact />
        <FileDrop picked={file} onPick={setFile} onClear={() => setFile(null)} label="Upload bill or meter document" />
        {!file && (
          <button
            type="button"
            onClick={() => attachSampleDocument(month)}
            className="-mt-2 inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1.5 text-[13px] font-medium text-primary-pressed hover:bg-[#dde9ff]"
          >
            <Sparkles className="size-3.5" aria-hidden /> Use a sample bill or meter document
          </button>
        )}
        {tried && fileError && <p role="alert" className="-mt-3 text-[13px] text-danger-ink">{fileError}</p>}
        <Notice tone="demo">Automatic reading of documents isn&apos;t available in the demo. Enter the units shown on it.</Notice>
        <SelectField
          label="Billing month"
          value={month}
          options={MONTHS.map((m) => ({ value: m, label: monthLabel(m) }))}
          onValueChange={(m) => {
            setMonth(m);
            if (file?.file.name.startsWith("sample-bill-")) attachSampleDocument(m);
          }}
        />
        <TextField label="Units consumed (kWh)" inputMode="numeric" value={kwh} onValueChange={setKwh} error={tried ? kwhError : undefined} placeholder="e.g. 49,800" />
        <Button
          block
          onClick={() => {
            setTried(true);
            if (!valid) return;
            const b = monthBounds(month);
            submit({ periodStart: b.start, periodEnd: b.end, kwh: Math.round(n), fileName: file?.file.name });
            toast("Saved as customer-uploaded (not verified)", "info");
            router.push(completed ? `/connections/${conn.id}` : "/home");
          }}
        >
          Save consumption
        </Button>
        <p className="text-center text-[13px] text-ink-2">The file itself isn&apos;t stored in the demo — only the values you enter.</p>
      </div>
    </div>
  );
}
