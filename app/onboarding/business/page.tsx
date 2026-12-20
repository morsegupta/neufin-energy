"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { FormFooter, SampleFill, focusFirstInvalid } from "@/components/onboarding/form-bits";
import { OnboardingShell } from "@/components/onboarding/onboarding-shell";
import { Button } from "@/components/ui/button";
import { SelectField, TextField } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { useAppStore } from "@/lib/data/store";
import { BUSINESS_TYPES, hasErrors, validateBusiness, type BusinessDraft } from "@/lib/validation";

export default function BusinessStep() {
  const router = useRouter();
  const draft = useAppStore((s) => s.onboarding.businessDraft);
  const isEdit = useAppStore((s) => !!s.onboarding.businessId);
  const update = useAppStore((s) => s.updateBusinessDraft);
  const fill = useAppStore((s) => s.fillSample);
  const save = useAppStore((s) => s.saveBusiness);
  const start = useAppStore((s) => s.startOnboarding);
  const [touched, setTouched] = useState<Partial<Record<keyof BusinessDraft, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const errors = validateBusiness(draft);
  const valid = !hasErrors(errors);
  const err = (k: keyof BusinessDraft) => (submitted || touched[k] ? errors[k] : undefined);
  const blur = (k: keyof BusinessDraft) => () => setTouched((t) => ({ ...t, [k]: true }));

  return (
    <OnboardingShell step="business" title="Tell us about your business" subtitle="We use this to organise your sites and electricity connections.">
      <SampleFill onFill={() => fill("business")} />
      <form
        ref={formRef}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(true);
          if (!valid) return focusFirstInvalid(formRef.current);
          start();
          save();
          if (isEdit) toast("Business details updated");
          router.push("/onboarding/site");
        }}
        className="space-y-5"
      >
        <TextField label="Business name" autoComplete="organization" value={draft.name} onValueChange={(v) => update({ name: v })} onBlur={blur("name")} error={err("name")} />
        <SelectField
          label="Business type"
          placeholder="Choose a type"
          value={draft.businessType}
          options={BUSINESS_TYPES.map((t) => ({ value: t, label: t }))}
          onValueChange={(v) => {
            update({ businessType: v });
            setTouched((t) => ({ ...t, businessType: true }));
          }}
          onBlur={blur("businessType")}
          error={err("businessType")}
        />
        <TextField label="Contact person" autoComplete="name" value={draft.contactName} onValueChange={(v) => update({ contactName: v })} onBlur={blur("contactName")} error={err("contactName")} />
        <TextField
          label="Work email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={draft.workEmail}
          onValueChange={(v) => update({ workEmail: v })}
          onBlur={blur("workEmail")}
          error={err("workEmail")}
          helper="Stays in this browser for the demo. Never sent to analytics."
        />
        <TextField label="Phone" optional type="tel" inputMode="tel" autoComplete="tel" value={draft.phone} onValueChange={(v) => update({ phone: v })} onBlur={blur("phone")} error={err("phone")} />
        <FormFooter hint={!valid ? "Complete the required fields to continue." : undefined}>
          <Button type="submit" block disabled={!valid}>
            Continue
          </Button>
        </FormFooter>
      </form>
    </OnboardingShell>
  );
}
