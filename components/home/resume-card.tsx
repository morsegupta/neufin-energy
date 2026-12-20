"use client";

import { ArrowRight, CircleCheck, CircleDashed } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { useAppStore } from "@/lib/data/store";
import { resumeStep, STEPS, stepHref } from "@/lib/onboarding";
import { cn } from "@/lib/utils/format";

/** Shown instead of an empty dashboard while the golden flow is incomplete. */
export function ResumeCard() {
  const state = useAppStore((s) => s);
  const current = resumeStep(state);
  const declined = state.exchange.consentDecision === "declined";
  const doneCount = STEPS.findIndex((s) => s.key === current);
  return (
    <section className="rounded-[var(--radius-card)] bg-card p-5 shadow-[var(--shadow-card)]">
      <p className="text-[13px] font-medium text-primary-pressed">Finish setting up</p>
      <h2 className="mt-1 text-[20px] font-semibold leading-snug text-ink">
        {declined ? "Sharing was declined, so there's no energy profile yet" : "Your energy profile appears once the exchange is complete"}
      </h2>
      <p className="mt-2 text-[14px] leading-relaxed text-ink-2">
        {declined
          ? "Nothing was shared. Review consent whenever you're ready — everything you entered is saved."
          : "Everything you've entered is saved. Pick up where you left off."}
      </p>
      <ol className="mt-4 space-y-1.5">
        {STEPS.map((s, i) => {
          const done = i < doneCount;
          const active = s.key === current;
          return (
            <li key={s.key} className={cn("flex items-center gap-2.5 text-[14px]", active ? "font-medium text-ink" : done ? "text-ink-2" : "text-ink-3")}>
              {done ? <CircleCheck className="size-4 text-success" aria-hidden /> : <CircleDashed className={cn("size-4", active ? "text-primary" : "text-ink-3")} aria-hidden />}
              {s.label}
              {active && <span className="sr-only"> (next)</span>}
            </li>
          );
        })}
      </ol>
      <LinkButton href={stepHref(current)} block className="mt-5" trailingIcon={<ArrowRight className="size-4" aria-hidden />}>
        {declined ? "Review consent" : "Resume setup"}
      </LinkButton>
    </section>
  );
}
