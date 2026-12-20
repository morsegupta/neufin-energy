"use client";

import { useParams, useRouter } from "next/navigation";
import { FileText, PlugZap, Receipt, RefreshCw, ShieldCheck, ShieldOff, Upload } from "lucide-react";
import { useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { ConnectionStatusChip } from "@/components/connections/status-chip";
import { PageHeader } from "@/components/layout/app-shell";
import { Button, LinkButton } from "@/components/ui/button";
import { Card, CardTitle, DefinitionList, RowLink } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState, Notice } from "@/components/ui/feedback";
import { Chip, SourceBadge, VerificationChip } from "@/components/ui/status";
import { toast } from "@/components/ui/toast";
import { utilityLabel } from "@/lib/data/fixtures";
import { CREDENTIAL_LABELS, useAppStore } from "@/lib/data/store";
import { formatDateTime, formatNumber, formatPeriod, monthLabel } from "@/lib/utils/format";

export default function ConnectionDetailPage() {
  const router = useRouter();
  const params = useParams<{ connectionId: string }>();
  const id = params?.connectionId ?? "";
  const conn = useAppStore((s) => s.connections.find((c) => c.id === id));
  const site = useAppStore((s) => (conn ? s.sites.find((x) => x.id === conn.siteId) : undefined));
  const records = useAppStore(useShallow((s) => s.energyRecords.filter((r) => r.connectionId === id).sort((a, b) => b.periodStart.localeCompare(a.periodStart))));
  const bills = useAppStore(useShallow((s) => s.bills.filter((b) => b.connectionId === id)));
  const consents = useAppStore(useShallow((s) => s.consents.filter((c) => c.connectionId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))));
  const txs = useAppStore(useShallow((s) => s.transactions.filter((t) => t.connectionId === id)));
  const creds = useAppStore(useShallow((s) => s.credentials.filter((c) => c.connectionId === id)));
  const completed = useAppStore((s) => s.onboarding.completed);
  const startExchange = useAppStore((s) => s.startExchange);
  const revoke = useAppStore((s) => s.revokeConsent);
  const [revoking, setRevoking] = useState<string | null>(null);

  if (!conn) {
    return (
      <>
        <PageHeader title="Connection" back="/connections" />
        <EmptyState icon={PlugZap} title="Connection not found" action={<LinkButton href="/connections">Back to connections</LinkButton>}>
          It may have been removed when the demo was reset.
        </EmptyState>
      </>
    );
  }

  const [short, long] = utilityLabel(conn.utility).split(" — ");
  const go = (href: string) => {
    startExchange(conn.id);
    router.push(href);
  };

  return (
    <>
      <PageHeader title={<span className="tabular">{`${short} ${conn.maskedReference}`}</span>} subtitle={site ? `${site.name}, ${site.city}` : undefined} back="/connections" />

      <Card>
        <div className="mb-2 flex flex-wrap gap-2">
          <ConnectionStatusChip status={conn.status} />
          {conn.origin === "sample" && <Chip tone="demo">Sample connection</Chip>}
        </div>
        <DefinitionList
          items={[
            { label: "Utility", value: long ? `${short} — ${long}` : short },
            { label: "Consumer number", value: <span className="tabular">{conn.maskedReference}</span> },
            { label: "Connection type", value: conn.connectionType },
            { label: "Sanctioned load", value: conn.sanctionedLoad ? `${conn.sanctionedLoad.value} ${conn.sanctionedLoad.unit}` : "Not provided" },
            { label: "Site", value: site?.name ?? "—" },
          ]}
        />
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {conn.status === "pending" && completed && (
            <Button onClick={() => go("/onboarding/authority")} icon={<ShieldCheck className="size-4" aria-hidden />}>
              Connect &amp; verify
            </Button>
          )}
          {conn.status === "active" && completed && (
            <Button variant="secondary" onClick={() => go("/onboarding/authority")} icon={<RefreshCw className="size-4" aria-hidden />}>
              Run the exchange again
            </Button>
          )}
          {conn.status === "unsupported" && (
            <Button onClick={() => go("/onboarding/manual-upload")} icon={<Upload className="size-4" aria-hidden />}>
              Add consumption from a bill
            </Button>
          )}
          <LinkButton href={`/insights/bill-reconciliation?connection=${conn.id}`} variant="secondary" icon={<FileText className="size-4" aria-hidden />}>
            Reconcile a bill
          </LinkButton>
        </div>
        {conn.status === "active" && (
          <p className="mt-3 text-[12.5px] text-ink-2">Running it again for the same period and purpose reuses the existing receipt — it isn&apos;t counted as a new transaction.</p>
        )}
      </Card>

      <Card className="mt-4">
        <CardTitle>Consumption records</CardTitle>
        {records.length ? (
          <ul className="divide-y divide-line">
            {records.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-[14px] font-medium text-ink">{monthLabel(r.periodEnd.slice(0, 7))}</p>
                  <SourceBadge source={r.source} verification={r.verificationStatus} simulated={r.simulated} className="mt-1" />
                </div>
                <p className="tabular shrink-0 text-[15px] font-semibold text-ink">{formatNumber(r.consumptionKwh)} kWh</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[14px] text-ink-2">No consumption records yet.{bills.length ? ` ${bills.length} bill${bills.length > 1 ? "s" : ""} on file.` : ""}</p>
        )}
      </Card>

      {creds.length > 0 && (
        <Card className="mt-4">
          <CardTitle>Credentials</CardTitle>
          <ul className="divide-y divide-line">
            {creds.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-[14px] font-medium text-ink">{CREDENTIAL_LABELS[c.credentialType]}</p>
                  <p className="text-[12.5px] text-ink-2">{c.issuer}</p>
                </div>
                <VerificationChip status={c.verificationStatus} simulated={c.simulated} />
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="mt-4">
        <CardTitle>Consent history</CardTitle>
        {consents.length ? (
          <ul className="divide-y divide-line">
            {consents.map((c) => (
              <li key={c.id} className="py-3">
                <div className="flex items-center justify-between gap-3">
                  <Chip tone={c.decision === "granted" ? "success" : c.decision === "revoked" ? "neutral" : "warning"}>
                    {c.decision === "granted" ? "Given" : c.decision === "revoked" ? "Revoked" : "Declined"}
                  </Chip>
                  <span className="text-[12.5px] text-ink-2">{formatDateTime(c.revokedAt ?? c.createdAt)}</span>
                </div>
                <p className="mt-1.5 text-[13px] text-ink-2">
                  {c.purpose} Period {formatPeriod(c.periodStart, c.periodEnd)}.
                </p>
                {c.decision === "granted" && (
                  <button type="button" onClick={() => setRevoking(c.id)} className="mt-2 inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[13px] font-medium text-danger-ink hover:bg-danger-soft">
                    <ShieldOff className="size-4" aria-hidden /> Revoke consent
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[14px] text-ink-2">No consent decisions yet.</p>
        )}
      </Card>

      {txs.length > 0 && (
        <Card className="mt-4">
          <CardTitle>Transactions</CardTitle>
          {txs.map((t) => (
            <RowLink key={t.id} href={`/transactions/${t.id}`} icon={<Receipt className="size-5" aria-hidden />} title={<span className="tabular">{t.id}</span>} subtitle={`${formatPeriod(t.periodStart, t.periodEnd)} · ${t.simulated ? "simulated" : "live"}`} />
          ))}
        </Card>
      )}

      <Dialog
        open={!!revoking}
        onClose={() => setRevoking(null)}
        title="Revoke consent?"
        description="No further exchanges will run under this consent. Records already shared stay in your receipt history; production retention rules still need to be defined."
        footer={
          <>
            <Button variant="secondary" size="md" onClick={() => setRevoking(null)}>
              Keep consent
            </Button>
            <Button
              variant="danger"
              size="md"
              onClick={() => {
                if (revoking) revoke(revoking);
                setRevoking(null);
                toast("Consent revoked", "info");
              }}
            >
              Revoke
            </Button>
          </>
        }
      />
      {conn.status === "unsupported" && (
        <Notice tone="warning" className="mt-4" title="Verified exchange not available">
          This utility isn&apos;t enabled in the demo. Any consumption you add will be labelled customer-uploaded.
        </Notice>
      )}
    </>
  );
}
