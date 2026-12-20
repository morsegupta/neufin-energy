"use client";

import { Copy, Download, Printer } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";

export function downloadText(filename: string, text: string, type = "text/csv") {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function toCsv(rows: (string | number | null | undefined)[][]): string {
  return rows
    .map((r) =>
      r
        .map((v) => {
          const s = v == null ? "" : String(v);
          return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(","),
    )
    .join("\n");
}

/** Print-friendly report in a dialog, with print, copy-summary and CSV download. */
export function ReportSheet({
  open,
  onClose,
  title,
  subtitle,
  summaryText,
  csv,
  csvName,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: ReactNode;
  summaryText: string;
  csv: string;
  csvName: string;
  children: ReactNode;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={subtitle}
      wide
      footer={
        <>
          <Button
            variant="secondary"
            size="md"
            icon={<Copy className="size-4" aria-hidden />}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(summaryText);
                toast("Summary copied");
              } catch {
                toast("Couldn't copy here", "danger");
              }
            }}
          >
            Copy summary
          </Button>
          <Button variant="secondary" size="md" icon={<Download className="size-4" aria-hidden />} onClick={() => downloadText(csvName, csv)}>
            Download CSV
          </Button>
          <Button size="md" icon={<Printer className="size-4" aria-hidden />} onClick={() => window.print()}>
            Print or save PDF
          </Button>
        </>
      }
    >
      <div className="print-area space-y-4 text-[14px]">{children}</div>
    </Dialog>
  );
}

export function ReportRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b border-line py-2 last:border-0">
      <span className="text-ink-2">{label}</span>
      <span className="text-right font-medium text-ink">{value}</span>
    </div>
  );
}
