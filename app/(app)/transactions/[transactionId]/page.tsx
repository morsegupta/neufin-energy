"use client";

import { useParams } from "next/navigation";
import { BadgeCheck, Copy, House, Printer, ReceiptText } from "lucide-react";
import { PageHeader } from "@/components/layout/app-shell";
import { Button, LinkButton } from "@/components/ui/button";
import { Card, DefinitionList } from "@/components/ui/card";
import { EmptyState, Notice } from "@/components/ui/feedback";
import { Chip } from "@/components/ui/status";
import { toast } from "@/components/ui/toast";
import { utilityLabel } from "@/lib/data/fixtures";
import { CREDENTIAL_LABELS, useAppStore } from "@/lib/data/store";
import { formatDateTime, formatPeriod } from "@/lib/utils/format";

export default function ReceiptPage() {
  const params = useParams<{ transactionId: string }>();
  const id = decodeURIComponent(params?.transactionId ?? "");
  const tx = useAppStore((s) => s.transactions.find((t) => t.id === id));
  const conn = useAppStore((s) => (tx ? s.connections.find((c) => c.id === tx.connectionId) : undefined));
  const site = useAppStore((s) => (tx ? s.sites.find((x) => x.id === tx.siteId) : undefined));
  const business = useAppStore((s) => (tx ? s.businesses.find((b) => b.id === tx.businessId) : undefined));
  const sameKeyCount = useAppStore((s) => (tx ? s.transactions.filter((t) => t.idempotencyKey === tx.idempotencyKey).length : 0));

  if (!tx) {
    return (
      <>
        <PageHeader title="Receipt" back="/home" />
        <EmptyState icon={ReceiptText} title="Receipt not found" action={<LinkButton href="/home">Go to energy overview</LinkButton>}>
          There&apos;s no transaction with ID {id || "—"} in this browser. Receipts are cleared when the demo is reset.
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Transaction receipt" subtitle="Proof that the exchange completed." back="/home" />
      <div className="print-area space-y-4">
        <Card className="text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-success-soft text-success">
            <BadgeCheck className="size-7" aria-hidden />
          </span>
          <p className="mt-3 text-[13px] text-ink-2">Transaction ID</p>
          <p className="tabular text-[24px] font-semibold tracking-[-0.01em] text-ink">{tx.id}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Chip tone="success">Completed</Chip>
            <Chip tone="demo">{tx.simulated ? "Simulated exchange — not live" : "Live exchange"}</Chip>
          </div>
        </Card>

        <Card>
          <DefinitionList
            items={[
              { label: "Business", value: business?.name ?? "—" },
              { label: "Site", value: site ? `${site.name}, ${site.city}` : "—" },
              { label: "Connection", value: conn ? <span className="tabular">{`${utilityLabel(conn.utility).split(" — ")[0]} ${conn.maskedReference}`}</span> : "—" },
              { label: "Purpose", value: tx.purpose },
              { label: "Data period", value: formatPeriod(tx.periodStart, tx.periodEnd) },
              { label: "Credential types", value: tx.credentialTypes.map((t) => CREDENTIAL_LABELS[t]).join(", ") },
              { label: "Consent given", value: formatDateTime(tx.consentAt) },
              { label: "Verification", value: tx.simulated ? "Verified (simulated checks)" : "Verified" },
              { label: "Completed", value: formatDateTime(tx.completedAt) },
              { label: "Data source", value: tx.simulated ? "Simulated" : "Live" },
            ]}
          />
        </Card>

        <Notice tone="info" title="How this is counted">
          One transaction is one successful, customer-authorised exchange for one connection, one period and one purpose. Retries and repeat visits reuse this receipt
          {sameKeyCount === 1 ? " — there is exactly one receipt for this exchange." : "."}
        </Notice>
      </div>

      <div className="no-print mt-5 grid gap-3 sm:grid-cols-3">
        <LinkButton href="/home" icon={<House className="size-4" aria-hidden />}>
          Energy overview
        </LinkButton>
        <Button
          variant="secondary"
          icon={<Copy className="size-4" aria-hidden />}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(tx.id);
              toast("Receipt ID copied");
            } catch {
              toast("Couldn't copy — select the ID instead", "danger");
            }
          }}
        >
          Copy ID
        </Button>
        <Button variant="secondary" icon={<Printer className="size-4" aria-hidden />} onClick={() => window.print()}>
          Print
        </Button>
      </div>
    </>
  );
}
