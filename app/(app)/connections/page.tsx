"use client";

import Link from "next/link";
import { Building2, ChevronRight, Factory, Plus, PlugZap, Sparkles } from "lucide-react";
import { ResumeCard } from "@/components/home/resume-card";
import { PageHeader } from "@/components/layout/app-shell";
import { LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { Chip } from "@/components/ui/status";
import { utilityLabel } from "@/lib/data/fixtures";
import { useBusinessScope } from "@/lib/data/selectors";
import { useAppStore } from "@/lib/data/store";
import { ConnectionStatusChip } from "@/components/connections/status-chip";

export default function ConnectionsPage() {
  const { business, sites, connections } = useBusinessScope();
  const completed = useAppStore((s) => s.onboarding.completed);
  const sampleLoaded = useAppStore((s) => s.samplePortfolioLoaded);
  const loadSample = useAppStore((s) => s.loadSamplePortfolio);

  if (!business) {
    return (
      <>
        <PageHeader title="Connections" />
        <EmptyState icon={PlugZap} title="No business yet" action={<LinkButton href="/welcome">Get started</LinkButton>}>
          Create your business profile to add sites and electricity connections.
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Connections" subtitle="Your business, sites and electricity connections." />
      {!completed && (
        <div className="mb-4">
          <ResumeCard />
        </div>
      )}

      <Card className="mb-4 flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
          <Building2 className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[16px] font-semibold text-ink">{business.name}</p>
          <p className="text-[13px] text-ink-2">
            {business.businessType} · {sites.length} site{sites.length === 1 ? "" : "s"} · {connections.length} connection{connections.length === 1 ? "" : "s"}
          </p>
        </div>
      </Card>

      <ul className="space-y-4">
        {sites.map((site) => {
          const conns = connections.filter((c) => c.siteId === site.id);
          return (
            <li key={site.id}>
              <Card>
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-ink-2">
                    <Factory className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-semibold text-ink">{site.name}</p>
                    <p className="text-[13px] text-ink-2">
                      {site.city}, {site.state}
                      {site.siteType ? ` · ${site.siteType}` : ""}
                    </p>
                  </div>
                  {site.origin === "sample" && <Chip tone="demo">Sample site</Chip>}
                </div>
                {conns.length ? (
                  <ul className="mt-3 divide-y divide-line border-t border-line">
                    {conns.map((c) => (
                      <li key={c.id}>
                        <Link href={`/connections/${c.id}`} className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-surface">
                          <PlugZap className="size-4 shrink-0 text-primary" aria-hidden />
                          <span className="min-w-0 flex-1">
                            <span className="tabular block truncate text-[14px] font-medium text-ink">
                              {utilityLabel(c.utility).split(" — ")[0]} {c.maskedReference}
                            </span>
                            <span className="block text-[12.5px] text-ink-2">{c.connectionType} supply</span>
                          </span>
                          <ConnectionStatusChip status={c.status} />
                          <ChevronRight className="size-4 shrink-0 text-ink-3" aria-hidden />
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 border-t border-line pt-3 text-[13px] text-ink-2">No electricity connection yet.</p>
                )}
                <Link href={`/connections/new-connection?site=${site.id}`} className="mt-2 inline-flex items-center gap-1.5 rounded-full px-2 py-1.5 text-[13px] font-medium text-primary-pressed hover:bg-primary-soft">
                  <Plus className="size-4" aria-hidden /> Add connection
                </Link>
              </Card>
            </li>
          );
        })}
      </ul>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <LinkButton href="/connections/new-site" variant="secondary" icon={<Plus className="size-4" aria-hidden />}>
          Add a site
        </LinkButton>
        {completed && !sampleLoaded && (
          <button type="button" onClick={loadSample} className="inline-flex h-[52px] items-center justify-center gap-2 rounded-[16px] bg-primary-soft px-5 text-[15px] font-medium text-primary-pressed hover:bg-[#dde9ff]">
            <Sparkles className="size-4" aria-hidden /> Load sample portfolio
          </button>
        )}
      </div>
    </>
  );
}
