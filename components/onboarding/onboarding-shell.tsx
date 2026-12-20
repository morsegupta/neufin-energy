"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { PageSkeleton } from "@/components/ui/feedback";
import { useAppStore } from "@/lib/data/store";
import { canAccess, previousStep, resumeStep, STEPS, stepHref, visibleSteps, type StepKey } from "@/lib/onboarding";

/** Redirects to the furthest reachable step when a step's prerequisites aren't met. */
export function useStepGuard(step: StepKey): boolean {
  const router = useRouter();
  const allowed = useAppStore((s) => canAccess(step, s));
  const target = useAppStore((s) => stepHref(resumeStep(s)));
  useEffect(() => {
    if (!allowed) router.replace(target);
  }, [allowed, target, router]);
  return allowed;
}

export function OnboardingShell({
  step,
  title,
  subtitle,
  children,
}: {
  step: StepKey;
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
}) {
  const allowed = useStepGuard(step);
  const mode = useAppStore((s) => s.exchange.mode);
  const completed = useAppStore((s) => s.onboarding.completed);
  // Editing an onboarding-only step (e.g. business details) after setup still shows the full step list.
  const steps = visibleSteps(mode).includes(step) ? visibleSteps(mode) : visibleSteps("onboarding");
  const index = steps.indexOf(step);
  const total = steps.length;
  const back = previousStep(step, mode);
  const label = STEPS.find((s) => s.key === step)?.label ?? "";
  const pct = Math.round(((index + 1) / total) * 100);

  if (!allowed) return <PageSkeleton />;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 bg-canvas/90 px-5 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex h-16 max-w-lg items-center gap-3">
          {back && (
            <Link
              href={back}
              aria-label="Back to previous step"
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-card text-ink shadow-[var(--shadow-card)] hover:bg-surface"
            >
              <ChevronLeft className="size-5" aria-hidden />
            </Link>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-medium text-ink-2">
              {mode === "additional" ? "Connect & verify" : "Set up"} · Step {index + 1} of {total} · {label}
            </p>
            <div
              role="progressbar"
              aria-label="Setup progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line"
            >
              <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <Link href={completed || mode === "additional" ? "/connections" : "/home"} className="shrink-0 rounded-full px-3 py-2 text-[13px] font-medium text-primary-pressed hover:bg-primary-soft">
            {completed || mode === "additional" ? "Close" : "Save & exit"}
          </Link>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-lg flex-1 px-5 pb-12 pt-3">
        <h1 className="animate-fade-up text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink">{title}</h1>
        {subtitle && <div className="mt-2 text-[15px] leading-relaxed text-ink-2">{subtitle}</div>}
        <div className="mt-6">{children}</div>
      </main>
    </div>
  );
}

/** Collapsible demo-only control for choosing the mock provider's outcome. */
export function DemoOutcome<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <details className="group mt-6 rounded-2xl border border-dashed border-line-strong bg-card/60 px-4 py-3">
      <summary className="cursor-pointer list-none text-[13px] font-medium text-ink-2 marker:hidden">
        <span className="inline-flex items-center gap-1.5">
          <span className="rounded-full bg-demo px-2 py-0.5 text-[11px] text-demo-ink">Demo</span>
          {label}: <span className="text-ink">{options.find((o) => o.value === value)?.label}</span>
          <span className="text-primary-pressed group-open:hidden">· Change</span>
        </span>
      </summary>
      <fieldset className="mt-3">
        <legend className="sr-only">{label}</legend>
        <p className="mb-2 text-[12.5px] text-ink-2">Choose what the mock IES provider returns next. For testing only.</p>
        <div className="flex flex-wrap gap-2">
          {options.map((o) => (
            <label
              key={o.value}
              className="cursor-pointer rounded-full border border-line-strong px-3 py-1.5 text-[13px] text-ink-2 has-[:checked]:border-primary has-[:checked]:bg-primary-soft has-[:checked]:text-primary-pressed"
            >
              <input type="radio" className="sr-only" name={label} value={o.value} checked={o.value === value} onChange={() => onChange(o.value)} />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>
    </details>
  );
}
