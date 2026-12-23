"use client";

import { Sparkles } from "lucide-react";
import { ResumeCard } from "@/components/home/resume-card";
import { InsightWidgets } from "@/components/insights/widgets";
import { PageHeader } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { DemoBanner } from "@/components/ui/status";
import { LATEST_MONTH } from "@/lib/data/fixtures";
import { useAppStore } from "@/lib/data/store";
import { monthLabel } from "@/lib/utils/format";

export default function InsightsPage() {
  const completed = useAppStore((s) => s.onboarding.completed);
  const sampleLoaded = useAppStore((s) => s.samplePortfolioLoaded);
  const loadSample = useAppStore((s) => s.loadSamplePortfolio);
  return (
    <>
      <PageHeader title="Insights" subtitle={`What changed in ${monthLabel(LATEST_MONTH)}, and what it cost you.`} />
      {!completed ? (
        <ResumeCard />
      ) : (
        <>
          {!sampleLoaded && (
            <div className="mb-3 rounded-[var(--radius-card)] bg-surface-blue p-4">
              <p className="text-[14px] leading-relaxed text-ink">Load sample bills and two more plants to see these cards with cost changes.</p>
              <Button size="sm" className="mt-3" onClick={loadSample} icon={<Sparkles className="size-4" aria-hidden />}>
                Load sample portfolio
              </Button>
            </div>
          )}
          <InsightWidgets />
          <DemoBanner className="mt-4" />
        </>
      )}
    </>
  );
}
