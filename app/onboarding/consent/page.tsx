"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2, Clock, Database, Eye, Target } from "lucide-react";
import { useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { ConnectionSummary } from "@/components/onboarding/connection-summary";
import { OnboardingShell } from "@/components/onboarding/onboarding-shell";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/feedback";
import { EXCHANGE_PURPOSE, RECIPIENT } from "@/lib/data/fixtures";
import { consentCategories, useAppStore } from "@/lib/data/store";
import { formatDateTime } from "@/lib/utils/format";

export default function ConsentStep() {
  const router = useRouter();
  const decision = useAppStore((s) => s.exchange.consentDecision);
  const consent = useAppStore((s) => s.consents.find((c) => c.id === s.exchange.consentId));
  const types = useAppStore(useShallow((s) => s.credentials.filter((c) => s.exchange.credentialIds.includes(c.id)).map((c) => c.credentialType)));
  const submit = useAppStore((s) => s.submitConsent);
  const mode = useAppStore((s) => s.exchange.mode);
  const [agreed, setAgreed] = useState(false);
  const [reviewAgain, setReviewAgain] = useState(false);
  const categories = consentCategories(types);

  const showForm = decision == null || reviewAgain;

  return (
    <OnboardingShell step="consent" title="Review what you're sharing" subtitle="Nothing is shared until you choose to allow it.">
      <ConnectionSummary compact />

      <div className="mt-4 divide-y divide-line rounded-[20px] bg-card px-4 shadow-[var(--shadow-card)]">
        <ConsentRow icon={Database} title="Information requested">
          <ul className="list-disc space-y-1 pl-4">
            {categories.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </ConsentRow>
        <ConsentRow icon={Target} title="Purpose">
          {EXCHANGE_PURPOSE}
        </ConsentRow>
        <ConsentRow icon={Building2} title="Who receives it">
          {RECIPIENT}
        </ConsentRow>
        <ConsentRow icon={Eye} title="How it's used">
          To build your energy profile and the insights you choose to open, such as bill checks, site comparisons and an emissions estimate. It isn&apos;t shared with anyone else as part of this demo.
        </ConsentRow>
        <ConsentRow icon={Clock} title="Duration">
          This exchange only, for the period above. You can revoke consent from the connection page.
          <span className="mt-1 block text-[12.5px] text-ink-2">Demo setting — production duration, revocation and retention terms need legal review against IES requirements.</span>
        </ConsentRow>
      </div>

      <div className="mt-6" aria-live="polite">
        {!showForm && decision === "granted" && consent && (
          <div className="space-y-4">
            <Notice tone="success" title="Consent given" role="status">
              Recorded {formatDateTime(consent.createdAt)}. Next, we&apos;ll verify the credential.
            </Notice>
            <Button block onClick={() => router.push("/onboarding/verification")} trailingIcon={<ArrowRight className="size-4" aria-hidden />}>
              Continue to verification
            </Button>
          </div>
        )}

        {!showForm && decision === "declined" && (
          <div className="space-y-4">
            <Notice tone="info" title="Sharing stopped — nothing was shared" role="status">
              Your connection details are saved. You can come back and review consent at any time{mode === "onboarding" ? "; your energy profile will be ready once you allow sharing" : ""}.
            </Notice>
            <Button
              block
              onClick={() => {
                setAgreed(false);
                setReviewAgain(true);
              }}
            >
              Review again
            </Button>
            <Link href={mode === "onboarding" ? "/home" : "/connections"} className="block rounded-2xl py-3 text-center text-[15px] font-medium text-primary-pressed hover:bg-primary-soft">
              Save and exit
            </Link>
          </div>
        )}

        {showForm && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!agreed) return;
              submit("granted");
              setReviewAgain(false);
              router.push("/onboarding/verification");
            }}
          >
            <label className="flex cursor-pointer items-start gap-3 rounded-[20px] border border-line-strong bg-card p-4 has-[:checked]:border-primary has-[:checked]:bg-surface-blue">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 size-5 shrink-0 accent-[var(--color-primary)]"
              />
              <span className="text-[14px] leading-relaxed text-ink">
                I&apos;m authorised to share this connection&apos;s information, and I agree to share it with {RECIPIENT.split(" (")[0]} for the purpose above.
              </span>
            </label>
            <div className="mt-5 space-y-3">
              <Button type="submit" block disabled={!agreed}>
                Allow sharing
              </Button>
              <Button
                variant="secondary"
                block
                onClick={() => {
                  submit("declined");
                  setReviewAgain(false);
                  setAgreed(false);
                }}
              >
                Do not share
              </Button>
            </div>
          </form>
        )}
      </div>
    </OnboardingShell>
  );
}

function ConsentRow({ icon: Icon, title, children }: { icon: typeof Database; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 py-4">
      <Icon className="mt-0.5 size-[18px] shrink-0 text-primary" aria-hidden />
      <div className="min-w-0 text-[14px] leading-relaxed text-ink-2">
        <p className="font-semibold text-ink">{title}</p>
        <div className="mt-0.5">{children}</div>
      </div>
    </div>
  );
}
