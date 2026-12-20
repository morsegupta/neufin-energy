"use client";

import { useRouter } from "next/navigation";
import { ArrowRight, BadgeCheck, RefreshCw, ShieldCheck, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { useExchangeContext } from "@/components/onboarding/connection-summary";
import { DemoOutcome, OnboardingShell } from "@/components/onboarding/onboarding-shell";
import { Button, LinkButton } from "@/components/ui/button";
import { DefinitionList } from "@/components/ui/card";
import { Notice, ProgressSequence, type SequenceStep } from "@/components/ui/feedback";
import { Chip } from "@/components/ui/status";
import { toast } from "@/components/ui/toast";
import { utilityLabel } from "@/lib/data/fixtures";
import { CREDENTIAL_LABELS, useAppStore } from "@/lib/data/store";
import type { VerificationScenario } from "@/lib/ies/mock-provider";
import { formatPeriod } from "@/lib/utils/format";

const CHECKS = ["Checking signature", "Checking issuer", "Checking validity", "Matching connection"];

const FAILURE_TITLES: Record<string, string> = {
  INVALID_SIGNATURE: "Invalid signature",
  UNKNOWN_ISSUER: "Unknown issuer",
  EXPIRED: "Credential expired",
  CONNECTION_MISMATCH: "Connection mismatch",
  MISSING_DATA: "Missing required data",
  SERVICE_UNAVAILABLE: "Verification service unavailable",
};

export default function VerificationStep() {
  const router = useRouter();
  const { conn } = useExchangeContext();
  const verification = useAppStore((s) => s.exchange.verification);
  const error = useAppStore((s) => s.exchange.verificationError);
  const creds = useAppStore(useShallow((s) => s.credentials.filter((c) => s.exchange.credentialIds.includes(c.id))));
  const scenario = useAppStore((s) => s.scenario.verification);
  const setScenario = useAppStore((s) => s.setScenario);
  const verify = useAppStore((s) => s.verifyCredentials);
  const retrieve = useAppStore((s) => s.retrieveCredentials);
  const generate = useAppStore((s) => s.generatePack);
  const [phase, setPhase] = useState<number | null>(null);
  const [generating, setGenerating] = useState(false);
  const running = useRef(false);

  async function run() {
    if (running.current) return;
    running.current = true;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; i < CHECKS.length - 1; i++) {
      setPhase(i);
      await wait(450);
    }
    setPhase(CHECKS.length - 1);
    await Promise.all([verify(), wait(450)]);
    setPhase(null);
    running.current = false;
  }

  async function refetch() {
    const ok = await retrieve();
    if (ok) router.push("/onboarding/consent");
    else router.push("/onboarding/credential");
  }

  const digest = creds.find((c) => c.credentialType === "consumer_meter_digest");
  const steps: SequenceStep[] | null = phase != null ? CHECKS.map((label, i) => ({ label, state: i < phase ? "done" : i === phase ? "active" : "todo" })) : null;

  return (
    <OnboardingShell step="verification" title="Verify the credential" subtitle="We check that the credential is authentic, current and issued for this connection.">
      <div className="rounded-[20px] bg-card p-4 shadow-[var(--shadow-card)]" aria-live="polite">
        {steps ? (
          <ProgressSequence label="Verification progress" steps={steps} />
        ) : verification === "verified" ? (
          <>
            <div className="mb-2 flex items-center gap-2">
              <BadgeCheck className="size-6 text-success" aria-hidden />
              <p className="text-[17px] font-semibold text-ink">Verification passed</p>
            </div>
            <DefinitionList
              items={[
                { label: "Issuer", value: creds[0]?.issuer ?? "—" },
                { label: "Credential type", value: creds.map((c) => CREDENTIAL_LABELS[c.credentialType]).join(", ") },
                { label: "Utility", value: conn ? utilityLabel(conn.utility).split(" — ")[0] : "—" },
                { label: "Connection reference", value: <span className="tabular">{conn?.maskedReference}</span> },
                { label: "Data period", value: digest?.periodStart && digest.periodEnd ? formatPeriod(digest.periodStart, digest.periodEnd) : "—" },
                { label: "Verification result", value: <Chip tone="success">Passed all checks</Chip> },
                { label: "Simulated / live", value: <Chip tone="demo">Simulated — not live</Chip> },
              ]}
            />
          </>
        ) : verification === "failed" && error ? (
          <Notice tone={error.retryable ? "warning" : "danger"} title={FAILURE_TITLES[error.code] ?? "Verification failed"} role="alert" className="-m-1">
            {error.message} The credential has not been marked as verified.
          </Notice>
        ) : (
          <div>
            <p className="flex items-center gap-2 text-[15px] font-semibold text-ink">
              <ShieldCheck className="size-5 text-primary" aria-hidden /> Ready to verify {creds.length} credentials
            </p>
            <ul className="mt-2 space-y-1 text-[14px] text-ink-2">
              {CHECKS.map((c) => (
                <li key={c}>· {c.replace("Checking ", "").replace("Matching ", "Match ")}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="mt-6 space-y-3">
        {phase != null ? (
          <Button block loading>
            Verifying…
          </Button>
        ) : verification === "verified" ? (
          <Button
            block
            loading={generating}
            onClick={() => {
              setGenerating(true);
              const r = generate();
              if ("error" in r) {
                setGenerating(false);
                toast(r.error, "danger");
                return;
              }
              router.push("/onboarding/energy-pack");
            }}
            trailingIcon={<ArrowRight className="size-4" aria-hidden />}
          >
            Generate Energy Readiness Pack
          </Button>
        ) : verification === "failed" && error ? (
          <FailureActions code={error.code} onRetry={run} onRefetch={refetch} />
        ) : (
          <Button block onClick={run} icon={<ShieldCheck className="size-4" aria-hidden />}>
            Verify credential
          </Button>
        )}
      </div>

      {verification !== "verified" && phase == null && (
        <DemoOutcome<VerificationScenario>
          label="Verification outcome"
          value={scenario}
          onChange={(v) => setScenario({ verification: v })}
          options={[
            { value: "valid", label: "Valid" },
            { value: "invalid_signature", label: "Invalid signature" },
            { value: "unknown_issuer", label: "Unknown issuer" },
            { value: "expired", label: "Expired" },
            { value: "connection_mismatch", label: "Connection mismatch" },
            { value: "missing_data", label: "Missing data" },
            { value: "service_unavailable", label: "Service down (retry works)" },
          ]}
        />
      )}
    </OnboardingShell>
  );
}

function FailureActions({ code, onRetry, onRefetch }: { code: string; onRetry: () => void; onRefetch: () => void }) {
  const upload = (
    <LinkButton href="/onboarding/manual-upload" variant="secondary" block icon={<Upload className="size-4" aria-hidden />}>
      Upload a bill instead
    </LinkButton>
  );
  if (code === "SERVICE_UNAVAILABLE")
    return (
      <Button block onClick={onRetry} icon={<RefreshCw className="size-4" aria-hidden />}>
        Try again
      </Button>
    );
  if (code === "CONNECTION_MISMATCH")
    return (
      <>
        <LinkButton href="/onboarding/connection" block>
          Check connection details
        </LinkButton>
        <Button variant="secondary" block onClick={onRefetch} icon={<RefreshCw className="size-4" aria-hidden />}>
          Retrieve the credential again
        </Button>
        <Button variant="ghost" block onClick={onRetry}>
          Verify again
        </Button>
      </>
    );
  return (
    <>
      <Button block onClick={onRefetch} icon={<RefreshCw className="size-4" aria-hidden />}>
        {code === "EXPIRED" ? "Retrieve a current credential" : "Retrieve a fresh copy"}
      </Button>
      <Button variant="ghost" block onClick={onRetry}>
        Verify again
      </Button>
      {upload}
    </>
  );
}
