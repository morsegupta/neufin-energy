"use client";

import { useRouter } from "next/navigation";
import { CircleHelp, FlaskConical, RotateCcw, Sparkles, UserRound } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, DefinitionList } from "@/components/ui/card";
import { Toggle } from "@/components/ui/chips";
import { Dialog } from "@/components/ui/dialog";
import { PROVENANCE, ProvenanceBadge, type ProvenanceKind } from "@/components/ui/status";
import { toast } from "@/components/ui/toast";
import { useAppStore } from "@/lib/data/store";

function maskEmail(email: string) {
  const [user, domain] = email.split("@");
  if (!domain) return email;
  return `${user.slice(0, 1)}•••@${domain}`;
}

export default function ProfilePage() {
  const router = useRouter();
  const business = useAppStore((s) => s.businesses.find((b) => b.id === s.onboarding.businessId));
  const completed = useAppStore((s) => s.onboarding.completed);
  const prefs = useAppStore((s) => s.prefs);
  const setPref = useAppStore((s) => s.setPref);
  const txCount = useAppStore((s) => s.transactions.length);
  const sampleLoaded = useAppStore((s) => s.samplePortfolioLoaded);
  const loadSample = useAppStore((s) => s.loadSamplePortfolio);
  const reset = useAppStore((s) => s.resetDemo);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <>
      <PageHeader title="Profile" subtitle="Account, preferences, help and demo tools." />

      <Card>
        <div className="flex items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
            <UserRound className="size-6" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-[16px] font-semibold text-ink">{business?.contactName ?? "Demo user"}</p>
            <p className="truncate text-[13px] text-ink-2">{business ? `${maskEmail(business.workEmail)} · ${business.name}` : "No business profile yet"}</p>
          </div>
        </div>
        <p className="mt-3 rounded-2xl bg-demo px-3 py-2 text-[12.5px] text-demo-ink">Demo account — no real sign-in. Details stay in this browser and are never sent to analytics.</p>
      </Card>

      <Card className="mt-4">
        <CardTitle>Preferences</CardTitle>
        <Toggle checked={prefs.costInLakh} onChange={(v) => setPref({ costInLakh: v })} label="Show costs in lakh" description="₹4.2 lakh instead of ₹4,20,000" />
      </Card>

      <Card className="mt-4">
        <CardTitle>What the data labels mean</CardTitle>
        <ul className="space-y-3">
          {(["ies_verified", "simulated_verified", "customer_uploaded", "illustrative", "needs_attention"] as ProvenanceKind[]).map((k) => (
            <li key={k}>
              <ProvenanceBadge kind={k} />
              <p className="mt-1 text-[13px] text-ink-2">{PROVENANCE[k].explain}</p>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="mt-4" id="about">
        <CardTitle>
          <span className="inline-flex items-center gap-2">
            <FlaskConical className="size-[18px] text-primary" aria-hidden /> What&apos;s simulated
          </span>
        </CardTitle>
        <ul className="list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-ink-2">
          <li>The IES exchange — authority check, credential retrieval and verification — runs against a mock provider. No utility, DigiLocker or IES service is contacted.</li>
          <li>Credentials, consumption, bills and sample sites are fictional and labelled illustrative.</li>
          <li>The 0.7 kgCO₂e/kWh emissions factor is illustrative, not an official value.</li>
          <li>Consent wording, duration and retention are placeholders pending legal review.</li>
          <li>There is no real sign-in. Everything is stored in this browser only.</li>
        </ul>
      </Card>

      <Card className="mt-4">
        <CardTitle>Demo tools</CardTitle>
        <DefinitionList
          items={[
            { label: "Setup", value: completed ? "Complete" : "In progress" },
            { label: "Transactions", value: String(txCount) },
            { label: "Sample portfolio", value: sampleLoaded ? "Loaded" : "Not loaded" },
          ]}
        />
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <Button
            variant="soft"
            size="md"
            disabled={!completed || sampleLoaded}
            onClick={() => {
              loadSample();
              toast("Sample portfolio loaded");
            }}
            icon={<Sparkles className="size-4" aria-hidden />}
          >
            Load sample portfolio
          </Button>
          <Button variant="danger" size="md" onClick={() => setConfirmReset(true)} icon={<RotateCcw className="size-4" aria-hidden />}>
            Reset demo
          </Button>
        </div>
        {!completed && <p className="mt-2 text-[12.5px] text-ink-2">The sample portfolio becomes available after setup.</p>}
      </Card>

      <Card className="mt-4">
        <CardTitle>
          <span className="inline-flex items-center gap-2">
            <CircleHelp className="size-[18px] text-primary" aria-hidden /> Help
          </span>
        </CardTitle>
        <dl className="space-y-3 text-[14px]">
          <div>
            <dt className="font-medium text-ink">What counts as a transaction?</dt>
            <dd className="mt-0.5 text-ink-2">One successful, customer-authorised exchange for one connection, one period and one purpose, producing a verified Energy Readiness Pack and receipt. Retries and failed attempts don&apos;t count.</dd>
          </div>
          <div>
            <dt className="font-medium text-ink">How do I test failure states?</dt>
            <dd className="mt-0.5 text-ink-2">Open the “Demo” control at the bottom of the authority, credential and verification steps and choose an outcome.</dd>
          </div>
        </dl>
      </Card>

      <Dialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset the demo?"
        description="This clears your business, sites, connections, consents, receipts and bills from this browser."
        footer={
          <>
            <Button variant="secondary" size="md" onClick={() => setConfirmReset(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="md"
              onClick={() => {
                reset();
                setConfirmReset(false);
                toast("Demo reset", "info");
                router.push("/welcome");
              }}
            >
              Reset everything
            </Button>
          </>
        }
      />
    </>
  );
}
