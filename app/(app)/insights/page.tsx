"use client";

import { FeatureCards } from "@/components/home/feature-cards";
import { ResumeCard } from "@/components/home/resume-card";
import { PageHeader } from "@/components/layout/app-shell";
import { DemoBanner } from "@/components/ui/status";
import { useAppStore } from "@/lib/data/store";

export default function InsightsPage() {
  const completed = useAppStore((s) => s.onboarding.completed);
  return (
    <>
      <PageHeader title="Insights" subtitle="Turn your connected data into checks, comparisons and reports." />
      {!completed ? (
        <ResumeCard />
      ) : (
        <>
          <FeatureCards className="grid gap-3 lg:grid-cols-3" />
          <p className="mt-5 text-[13.5px] leading-relaxed text-ink-2">
            All three use the same business, site, connection and energy records from your setup. Every figure shows where it came from.
          </p>
          <DemoBanner className="mt-4" />
        </>
      )}
    </>
  );
}
