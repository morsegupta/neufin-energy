"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, FileText, KeyRound, ShieldCheck, Upload } from "lucide-react";
import { useState } from "react";
import { ConnectionSummary, useExchangeContext } from "@/components/onboarding/connection-summary";
import { DemoOutcome, OnboardingShell } from "@/components/onboarding/onboarding-shell";
import { Button, LinkButton } from "@/components/ui/button";
import { Notice } from "@/components/ui/feedback";
import { useAppStore } from "@/lib/data/store";
import type { AuthorityScenario } from "@/lib/ies/mock-provider";

export default function AuthorityStep() {
  const router = useRouter();
  const { conn } = useExchangeContext();
  const authority = useAppStore((s) => s.exchange.authority);
  const error = useAppStore((s) => s.exchange.authorityError);
  const scenario = useAppStore((s) => s.scenario.authority);
  const setScenario = useAppStore((s) => s.setScenario);
  const run = useAppStore((s) => s.runAuthorityCheck);
  const [busy, setBusy] = useState(false);
  const [cannotVerify, setCannotVerify] = useState(false);

  const unsupported = conn?.status === "unsupported";

  async function verify() {
    setBusy(true);
    setCannotVerify(false);
    await new Promise((r) => setTimeout(r, 900));
    await run();
    setBusy(false);
  }

  return (
    <OnboardingShell
      step="authority"
      title="Confirm your authority"
      subtitle="We need to confirm that you are authorised to share information for this electricity connection."
    >
      <ConnectionSummary />

      <div className="mt-4 rounded-[20px] bg-card p-4 shadow-[var(--shadow-card)]">
        <p className="text-[14px] font-semibold text-ink">What a live check would need</p>
        <ul className="mt-3 space-y-3 text-[14px] text-ink-2">
          <li className="flex gap-3">
            <KeyRound className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            Access to the account holder&apos;s energy credential through the utility&apos;s approved channel (for example DigiLocker — to be confirmed per utility).
          </li>
          <li className="flex gap-3">
            <FileText className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            Or a letter of authority if you&apos;re acting for the account holder.
          </li>
        </ul>
      </div>

      <Notice tone="demo" className="mt-4">
        The demo check below is simulated. It does not contact the utility or DigiLocker.
      </Notice>

      <div className="mt-6" aria-live="polite">
        {unsupported ? (
          <Notice tone="warning" title="This utility isn't enabled in the demo" role="status">
            Authority can&apos;t be checked for this connection here, so a verified exchange isn&apos;t possible. You can still add consumption from a bill — it will be labelled customer-uploaded and unverified.
          </Notice>
        ) : authority === "verified" ? (
          <Notice tone="success" title="Authority confirmed (simulated)" role="status">
            You can now retrieve the energy credentials for this connection.
          </Notice>
        ) : authority === "failed" || cannotVerify ? (
          <Notice tone="danger" title={cannotVerify ? "Authority not confirmed" : "We couldn't confirm your authority"} role="alert">
            {cannotVerify
              ? "Without authority we can't request this connection's credential. Ask the account holder to complete this step, or add consumption from a bill instead."
              : error?.message}
          </Notice>
        ) : null}
      </div>

      <div className="mt-6 space-y-3">
        {unsupported ? (
          <>
            <LinkButton href="/onboarding/manual-upload" block icon={<Upload className="size-4" aria-hidden />}>
              Add consumption from a bill
            </LinkButton>
            <LinkButton href="/onboarding/connection" variant="secondary" block>
              Change connection details
            </LinkButton>
          </>
        ) : authority === "verified" ? (
          <Button block onClick={() => router.push("/onboarding/credential")} trailingIcon={<ArrowRight className="size-4" aria-hidden />}>
            Continue
          </Button>
        ) : (
          <>
            <Button block loading={busy} onClick={verify} icon={<ShieldCheck className="size-4" aria-hidden />}>
              {authority === "failed" ? "Try demo verification again" : "Complete demo verification"}
            </Button>
            {authority === "failed" || cannotVerify ? (
              <LinkButton href="/onboarding/manual-upload" variant="secondary" block icon={<Upload className="size-4" aria-hidden />}>
                Upload a bill instead
              </LinkButton>
            ) : (
              <Button variant="secondary" block disabled={busy} onClick={() => setCannotVerify(true)}>
                I cannot verify this connection
              </Button>
            )}
          </>
        )}
      </div>

      {!unsupported && authority !== "verified" && (
        <DemoOutcome<AuthorityScenario>
          label="Authority outcome"
          value={scenario}
          onChange={(v) => setScenario({ authority: v })}
          options={[
            { value: "success", label: "Authorised" },
            { value: "not_authorised", label: "Not authorised" },
          ]}
        />
      )}
      {authority === "verified" && (
        <p className="mt-4 text-center text-[13px] text-ink-2">
          Wrong connection? <Link href="/onboarding/connection" className="font-medium text-primary-pressed underline underline-offset-2">Edit it</Link>
        </p>
      )}
    </OnboardingShell>
  );
}
