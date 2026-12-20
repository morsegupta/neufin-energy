"use client";

import { useRouter } from "next/navigation";
import { ArrowRight, FileCheck2, Gauge, IdCard, RefreshCw, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { ConnectionSummary } from "@/components/onboarding/connection-summary";
import { DemoOutcome, OnboardingShell } from "@/components/onboarding/onboarding-shell";
import { Button, LinkButton } from "@/components/ui/button";
import { Notice, ProgressSequence, type SequenceStep } from "@/components/ui/feedback";
import { Chip } from "@/components/ui/status";
import { CREDENTIAL_LABELS, useAppStore } from "@/lib/data/store";
import type { RetrievalScenario } from "@/lib/ies/mock-provider";
import { formatPeriod } from "@/lib/utils/format";

const LABELS = ["Finding available credential", "Retrieving credential", "Preparing it for verification"];

const ERROR_TITLES: Record<string, string> = {
  NETWORK_ERROR: "Connection interrupted",
  CREDENTIAL_UNAVAILABLE: "Credential not available",
  EXPIRED_CREDENTIAL: "Credential has expired",
  UNSUPPORTED_UTILITY: "Utility not enabled in the demo",
};

export default function CredentialStep() {
  const router = useRouter();
  const retrieval = useAppStore((s) => s.exchange.retrieval);
  const error = useAppStore((s) => s.exchange.retrievalError);
  const creds = useAppStore(useShallow((s) => s.credentials.filter((c) => s.exchange.credentialIds.includes(c.id))));
  const scenario = useAppStore((s) => s.scenario.retrieval);
  const setScenario = useAppStore((s) => s.setScenario);
  const retrieve = useAppStore((s) => s.retrieveCredentials);
  const [phase, setPhase] = useState<number | null>(null);
  const [failedAt, setFailedAt] = useState<number | null>(null);
  const running = useRef(false);

  async function run() {
    if (running.current) return;
    running.current = true;
    setFailedAt(null);
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    setPhase(0);
    await wait(700);
    setPhase(1);
    const [ok] = await Promise.all([retrieve(), wait(800)]);
    if (!ok) {
      setFailedAt(1);
      setPhase(null);
      running.current = false;
      return;
    }
    setPhase(2);
    await wait(600);
    setPhase(null);
    running.current = false;
  }

  const steps: SequenceStep[] | null =
    phase != null
      ? LABELS.map((label, i) => ({ label, state: i < phase ? "done" : i === phase ? "active" : "todo" }))
      : failedAt != null
        ? LABELS.map((label, i) => ({ label, state: i < failedAt ? "done" : i === failedAt ? "error" : "todo" }))
        : null;

  const done = retrieval === "success" && phase == null;

  return (
    <OnboardingShell step="credential" title="Retrieve your energy credentials" subtitle="Two utility-issued credentials describe this connection. In the demo, both are simulated.">
      <ConnectionSummary compact />

      <ul className="mt-4 grid gap-3">
        {[
          { icon: IdCard, title: "Consumer Energy Passport", text: "Identity and connection context" },
          { icon: Gauge, title: "Consumer Meter Digest", text: "Available consumption information" },
        ].map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex items-center gap-3 rounded-[20px] bg-card p-4 shadow-[var(--shadow-card)]">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
              <Icon className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-medium text-ink">{title}</p>
              <p className="text-[13px] text-ink-2">{text}</p>
            </div>
            <Chip tone="demo">Demo credential</Chip>
          </li>
        ))}
      </ul>

      <div className="mt-5 rounded-[20px] bg-card p-4 shadow-[var(--shadow-card)]" aria-live="polite">
        {steps ? (
          <ProgressSequence label="Credential retrieval progress" steps={steps} />
        ) : done ? (
          <div>
            <p className="flex items-center gap-2 text-[15px] font-semibold text-ink">
              <FileCheck2 className="size-5 text-success" aria-hidden /> {creds.length} credentials retrieved
            </p>
            <ul className="mt-3 divide-y divide-line">
              {creds.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium text-ink">{CREDENTIAL_LABELS[c.credentialType]}</p>
                    <p className="text-[12.5px] text-ink-2">
                      {c.issuer}
                      {c.periodStart && c.periodEnd ? ` · ${formatPeriod(c.periodStart, c.periodEnd)}` : " · identity record"}
                    </p>
                  </div>
                  <Chip tone="demo">Simulated</Chip>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[12.5px] text-ink-2">Not yet verified. You&apos;ll review consent before anything is checked or shared.</p>
          </div>
        ) : (
          <p className="text-[14px] text-ink-2">We&apos;ll look for available credentials for this connection. Nothing is shared until you give consent on the next screen.</p>
        )}
      </div>

      {retrieval === "failed" && error && phase == null && (
        <Notice tone={error.retryable ? "warning" : "danger"} title={ERROR_TITLES[error.code] ?? "Retrieval failed"} className="mt-4" role="alert">
          {error.message}
          {error.code === "EXPIRED_CREDENTIAL" && " Refresh it through the utility's credential channel, then retrieve again."}
        </Notice>
      )}

      <div className="mt-6 space-y-3">
        {done ? (
          <>
            <Button block onClick={() => router.push("/onboarding/consent")} trailingIcon={<ArrowRight className="size-4" aria-hidden />}>
              Review consent
            </Button>
            <Button variant="ghost" block onClick={run} icon={<RefreshCw className="size-4" aria-hidden />}>
              Retrieve again
            </Button>
          </>
        ) : retrieval === "failed" && phase == null ? (
          <>
            <Button block onClick={run} icon={<RefreshCw className="size-4" aria-hidden />}>
              Try again
            </Button>
            {!error?.retryable && (
              <LinkButton href="/onboarding/manual-upload" variant="secondary" block icon={<Upload className="size-4" aria-hidden />}>
                Upload a bill instead
              </LinkButton>
            )}
          </>
        ) : (
          <Button block loading={phase != null} onClick={run}>
            {phase != null ? "Retrieving…" : "Retrieve credentials"}
          </Button>
        )}
      </div>

      {!done && (
        <DemoOutcome<RetrievalScenario>
          label="Retrieval outcome"
          value={scenario}
          onChange={(v) => setScenario({ retrieval: v })}
          options={[
            { value: "success", label: "Success" },
            { value: "network_error", label: "Network error (retry works)" },
            { value: "unavailable", label: "Credential unavailable" },
            { value: "expired", label: "Expired credential" },
          ]}
        />
      )}
    </OnboardingShell>
  );
}
