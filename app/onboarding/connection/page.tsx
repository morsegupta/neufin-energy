"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { ConnectionFields, useConnectionForm } from "@/components/forms/connection-form";
import { FormFooter, SampleFill, focusFirstInvalid } from "@/components/onboarding/form-bits";
import { OnboardingShell } from "@/components/onboarding/onboarding-shell";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/lib/data/store";

export default function ConnectionStep() {
  const router = useRouter();
  const draft = useAppStore((s) => s.onboarding.connectionDraft);
  const update = useAppStore((s) => s.updateConnectionDraft);
  const fill = useAppStore((s) => s.fillSample);
  const save = useAppStore((s) => s.saveConnection);
  const businessId = useAppStore((s) => s.onboarding.businessId);
  const sites = useAppStore(useShallow((s) => s.sites.filter((x) => x.businessId === businessId)));
  const existing = useAppStore((s) => s.connections.find((c) => c.id === s.onboarding.primaryConnectionId));
  const otherHashes = useAppStore(
    useShallow((s) => {
      const siteIds = new Set(s.sites.filter((x) => x.businessId === businessId).map((x) => x.id));
      return s.connections.filter((c) => siteIds.has(c.siteId) && c.id !== s.onboarding.primaryConnectionId).map((c) => c.referenceHash);
    }),
  );
  const { errors, touched, setTouched, valid } = useConnectionForm(draft, {
    existingHashes: otherHashes,
    ownHash: existing?.referenceHash,
    keepExistingReference: !!existing,
  });
  const [submitted, setSubmitted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <OnboardingShell step="connection" title="Add an electricity connection" subtitle="Find these details on a recent electricity bill for the site.">
      <SampleFill onFill={() => fill("connection")} label="Use sample connection" />
      <form
        ref={formRef}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(true);
          if (!valid) return focusFirstInvalid(formRef.current);
          save();
          router.push("/onboarding/authority");
        }}
      >
        <ConnectionFields
          draft={draft}
          onChange={update}
          errors={errors}
          touched={touched}
          setTouched={setTouched}
          submitted={submitted}
          sites={sites}
          savedMasked={existing?.maskedReference}
        />
        <FormFooter hint={!valid ? "Complete the required fields to continue." : "Adding a connection doesn't contact the utility."}>
          <Button type="submit" block disabled={!valid}>
            Save connection
          </Button>
        </FormFooter>
      </form>
    </OnboardingShell>
  );
}
