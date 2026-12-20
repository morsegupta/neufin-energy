"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, FlaskConical } from "lucide-react";
import { WelcomeIllustration } from "@/components/brand/illustration";
import { Wordmark } from "@/components/brand/logo";
import { ClientGate } from "@/components/layout/client-gate";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/lib/data/store";
import { resumeStep, stepHref } from "@/lib/onboarding";

function Welcome() {
  const router = useRouter();
  const start = useAppStore((s) => s.startOnboarding);
  const inProgress = useAppStore((s) => !!s.onboarding.businessId && !s.onboarding.completed);
  const completed = useAppStore((s) => s.onboarding.completed);
  const resumeHref = useAppStore((s) => stepHref(resumeStep(s)));

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-[max(20px,env(safe-area-inset-top))]">
      <header className="flex items-center justify-between">
        <Wordmark />
        <span className="inline-flex items-center gap-1 rounded-full bg-demo px-2.5 py-1 text-[12px] font-medium text-demo-ink">
          <FlaskConical className="size-3.5" aria-hidden /> Demo
        </span>
      </header>

      <div className="animate-fade-up mt-6 overflow-hidden rounded-[32px]">
        <WelcomeIllustration className="h-auto w-full" />
      </div>

      <main id="main" className="mt-8 flex flex-1 flex-col">
        <h1 className="text-[34px] font-semibold leading-[1.08] tracking-[-0.03em] text-ink">Your energy, all in one place.</h1>
        <p className="mt-3 text-[16px] leading-relaxed text-ink-2">
          Connect your electricity information and turn it into clearer energy decisions.
        </p>

        <p className="mt-5 rounded-2xl bg-demo px-4 py-3 text-[13px] leading-snug text-demo-ink">
          This is a demo. The India Energy Stack exchange is simulated, no utility is contacted, and all figures are illustrative. Your entries stay in this browser.
        </p>

        <div className="mt-auto space-y-3 pt-8">
          {completed ? (
            <Button block onClick={() => router.push("/home")} trailingIcon={<ArrowRight className="size-4" aria-hidden />}>
              Go to energy overview
            </Button>
          ) : inProgress ? (
            <Button block onClick={() => router.push(resumeHref)} trailingIcon={<ArrowRight className="size-4" aria-hidden />}>
              Resume setup
            </Button>
          ) : (
            <>
              <Button
                block
                onClick={() => {
                  start();
                  router.push("/onboarding/business");
                }}
                trailingIcon={<ArrowRight className="size-4" aria-hidden />}
              >
                Get started
              </Button>
              <button
                type="button"
                onClick={() => {
                  start({ sample: true });
                  router.push("/onboarding/business");
                }}
                className="block w-full rounded-2xl py-3 text-center text-[15px] font-medium text-primary-pressed hover:bg-primary-soft"
              >
                Explore demo with sample details
              </button>
            </>
          )}
          <p className="text-center text-[12px] text-ink-2">
            No sign-up needed for the demo. <Link href="/profile#about" className="underline underline-offset-2">What&apos;s simulated?</Link>
          </p>
        </div>
      </main>
    </div>
  );
}

export default function WelcomePage() {
  return (
    <ClientGate>
      <Welcome />
    </ClientGate>
  );
}
