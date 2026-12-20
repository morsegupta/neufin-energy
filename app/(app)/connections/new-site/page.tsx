"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { SiteFields, SiteSummary, useSiteForm } from "@/components/forms/site-form";
import { focusFirstInvalid } from "@/components/onboarding/form-bits";
import { PageHeader } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/feedback";
import { LinkButton } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { useAppStore } from "@/lib/data/store";
import type { SiteDraft } from "@/lib/validation";
import { Building2 } from "lucide-react";

export default function NewSitePage() {
  const router = useRouter();
  const hasBusiness = useAppStore((s) => !!s.onboarding.businessId);
  const addSite = useAppStore((s) => s.addSite);
  const [draft, setDraft] = useState<SiteDraft>({ name: "", address: "", city: "", state: "", siteType: "" });
  const { errors, touched, setTouched, valid } = useSiteForm(draft);
  const [submitted, setSubmitted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  if (!hasBusiness) {
    return (
      <>
        <PageHeader title="Add a site" back="/connections" />
        <EmptyState icon={Building2} title="Create your business first" action={<LinkButton href="/welcome">Get started</LinkButton>} />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Add a site" subtitle="Sites group the electricity connections at one location." back="/connections" />
      <Card>
        <form
          ref={formRef}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
            if (!valid) return focusFirstInvalid(formRef.current);
            const id = addSite(draft);
            toast(`${draft.name.trim()} added`);
            router.push(`/connections/new-connection?site=${id}`);
          }}
        >
          <SiteFields draft={draft} onChange={(p) => setDraft((d) => ({ ...d, ...p }))} errors={errors} touched={touched} setTouched={setTouched} submitted={submitted} />
          <div className="mt-6 space-y-3">
            {valid && <SiteSummary draft={draft} />}
            <Button type="submit" block disabled={!valid}>
              Save site
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}
