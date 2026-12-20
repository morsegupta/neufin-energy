"use client";

import { MapPin } from "lucide-react";
import { useState } from "react";
import { SelectField, TextField } from "@/components/ui/field";
import { INDIAN_STATES, SITE_TYPES, validateSite, type SiteDraft } from "@/lib/validation";

export function useSiteForm(draft: SiteDraft) {
  const [touched, setTouched] = useState<Partial<Record<keyof SiteDraft, boolean>>>({});
  const errors = validateSite(draft);
  return { errors, touched, setTouched, valid: Object.keys(errors).length === 0 };
}

export function SiteFields({
  draft,
  onChange,
  errors,
  touched,
  setTouched,
  submitted,
}: {
  draft: SiteDraft;
  onChange: (patch: Partial<SiteDraft>) => void;
  errors: Partial<Record<keyof SiteDraft, string>>;
  touched: Partial<Record<keyof SiteDraft, boolean>>;
  setTouched: (fn: (t: Partial<Record<keyof SiteDraft, boolean>>) => Partial<Record<keyof SiteDraft, boolean>>) => void;
  submitted: boolean;
}) {
  const err = (k: keyof SiteDraft) => (submitted || touched[k] ? errors[k] : undefined);
  const blur = (k: keyof SiteDraft) => () => setTouched((t) => ({ ...t, [k]: true }));
  return (
    <div className="space-y-5">
      <TextField label="Site or plant name" value={draft.name} onValueChange={(v) => onChange({ name: v })} onBlur={blur("name")} error={err("name")} placeholder="e.g. Plant A" />
      <TextField label="Address" autoComplete="street-address" value={draft.address} onValueChange={(v) => onChange({ address: v })} onBlur={blur("address")} error={err("address")} />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <TextField label="City" autoComplete="address-level2" value={draft.city} onValueChange={(v) => onChange({ city: v })} onBlur={blur("city")} error={err("city")} />
        <SelectField
          label="State"
          placeholder="Choose a state"
          value={draft.state}
          options={INDIAN_STATES.map((s) => ({ value: s, label: s }))}
          onValueChange={(v) => {
            onChange({ state: v });
            setTouched((t) => ({ ...t, state: true }));
          }}
          onBlur={blur("state")}
          error={err("state")}
        />
      </div>
      <SelectField
        label="Site type"
        optional
        placeholder="Choose a type"
        value={draft.siteType}
        options={SITE_TYPES.map((s) => ({ value: s, label: s }))}
        onValueChange={(v) => onChange({ siteType: v })}
      />
    </div>
  );
}

export function SiteSummary({ draft }: { draft: SiteDraft }) {
  return (
    <div className="animate-fade-up flex items-start gap-3 rounded-[20px] bg-card p-4 shadow-[var(--shadow-card)]" aria-live="polite">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
        <MapPin className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-[12px] text-ink-2">Site summary</p>
        <p className="truncate text-[15px] font-semibold text-ink">{draft.name}</p>
        <p className="text-[13px] text-ink-2">
          {draft.address}, {draft.city}, {draft.state}
          {draft.siteType ? ` · ${draft.siteType}` : ""}
        </p>
      </div>
    </div>
  );
}
