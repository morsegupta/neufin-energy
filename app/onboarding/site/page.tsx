"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { SiteFields, SiteSummary, useSiteForm } from "@/components/forms/site-form";
import { FormFooter, SampleFill, focusFirstInvalid } from "@/components/onboarding/form-bits";
import { OnboardingShell } from "@/components/onboarding/onboarding-shell";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/lib/data/store";

export default function SiteStep() {
  const router = useRouter();
  const draft = useAppStore((s) => s.onboarding.siteDraft);
  const update = useAppStore((s) => s.updateSiteDraft);
  const fill = useAppStore((s) => s.fillSample);
  const save = useAppStore((s) => s.saveSite);
  const businessName = useAppStore((s) => s.businesses.find((b) => b.id === s.onboarding.businessId)?.name);
  const { errors, touched, setTouched, valid } = useSiteForm(draft);
  const [submitted, setSubmitted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <OnboardingShell step="site" title="Add your first site" subtitle={<>Where is the electricity used? You can add more sites to {businessName ?? "your business"} later.</>}>
      <SampleFill onFill={() => fill("site")} />
      <form
        ref={formRef}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(true);
          if (!valid) return focusFirstInvalid(formRef.current);
          save();
          router.push("/onboarding/connection");
        }}
      >
        <SiteFields draft={draft} onChange={update} errors={errors} touched={touched} setTouched={setTouched} submitted={submitted} />
        <FormFooter hint={!valid ? "Complete the required fields to continue." : undefined}>
          {valid && <SiteSummary draft={draft} />}
          <div className="pt-2">
            <Button type="submit" block disabled={!valid}>
              Continue
            </Button>
          </div>
        </FormFooter>
      </form>
    </OnboardingShell>
  );
}
