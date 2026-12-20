"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/chips";
import { FieldShell, SelectField, TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/feedback";
import { UTILITIES, isDemoEnabledUtility } from "@/lib/data/fixtures";
import type { Site } from "@/lib/types";
import { CONNECTION_TYPES, validateConnection, type ConnectionDraft } from "@/lib/validation";

export function useConnectionForm(
  draft: ConnectionDraft,
  ctx: { existingHashes: string[]; ownHash?: string; keepExistingReference?: boolean },
) {
  const [touched, setTouched] = useState<Partial<Record<keyof ConnectionDraft, boolean>>>({});
  const errors = validateConnection(draft, { existingHashes: ctx.existingHashes, utilities: UTILITIES.map((u) => u.id), ownHash: ctx.ownHash });
  if (ctx.keepExistingReference && !draft.reference.trim()) delete errors.reference;
  return { errors, touched, setTouched, valid: Object.keys(errors).length === 0 };
}

export function ConnectionFields({
  draft,
  onChange,
  errors,
  touched,
  setTouched,
  submitted,
  sites,
  savedMasked,
}: {
  draft: ConnectionDraft;
  onChange: (patch: Partial<ConnectionDraft>) => void;
  errors: Partial<Record<keyof ConnectionDraft, string>>;
  touched: Partial<Record<keyof ConnectionDraft, boolean>>;
  setTouched: (fn: (t: Partial<Record<keyof ConnectionDraft, boolean>>) => Partial<Record<keyof ConnectionDraft, boolean>>) => void;
  submitted: boolean;
  sites: Site[];
  savedMasked?: string;
}) {
  const err = (k: keyof ConnectionDraft) => (submitted || touched[k] ? errors[k] : undefined);
  const blur = (k: keyof ConnectionDraft) => () => setTouched((t) => ({ ...t, [k]: true }));
  const unsupported = !!draft.utility && !isDemoEnabledUtility(draft.utility);

  return (
    <div className="space-y-5">
      <SelectField
        label="Utility (DISCOM)"
        placeholder="Choose your utility"
        value={draft.utility}
        options={UTILITIES.map((u) => ({ value: u.id, label: u.option ?? u.label }))}
        onValueChange={(v) => {
          onChange({ utility: v });
          setTouched((t) => ({ ...t, utility: true }));
        }}
        onBlur={blur("utility")}
        error={err("utility")}
        helper="Only PVVNL is enabled in this demo, and even there the exchange is simulated."
      />
      {unsupported && (
        <Notice tone="warning" title="Not enabled in this demo" role="status">
          You can save this connection, but a verified exchange can&apos;t be completed for it here. You&apos;ll be able to add consumption from a bill instead — it will be labelled customer-uploaded and unverified.
        </Notice>
      )}
      <TextField
        label="Consumer number"
        value={draft.reference}
        onValueChange={(v) => onChange({ reference: v })}
        onBlur={blur("reference")}
        error={err("reference")}
        autoComplete="off"
        spellCheck={false}
        placeholder={savedMasked ? `Saved as ${savedMasked} — leave blank to keep` : "As printed on your bill"}
        helper={
          savedMasked
            ? `Saved and masked as ${savedMasked}. Type a new number only if it changed.`
            : "Use a fictional number for the demo. It's masked after saving and only a hash is kept for matching."
        }
      />
      <FieldShell label="Connection type" id="connection-type" error={err("connectionType")} helper="LT and HT are shown on your bill as the supply category.">
        <SegmentedControl
          label="Connection type"
          value={draft.connectionType}
          options={CONNECTION_TYPES.map((t) => ({ value: t, label: t }))}
          onChange={(v) => {
            onChange({ connectionType: v });
            setTouched((t) => ({ ...t, connectionType: true }));
          }}
        />
      </FieldShell>
      <SelectField
        label="Site"
        placeholder="Choose a site"
        value={draft.siteId}
        options={sites.map((s) => ({ value: s.id, label: `${s.name} — ${s.city}` }))}
        onValueChange={(v) => {
          onChange({ siteId: v });
          setTouched((t) => ({ ...t, siteId: true }));
        }}
        onBlur={blur("siteId")}
        error={err("siteId")}
      />
      <div className="grid grid-cols-[minmax(0,1fr)_112px] items-start gap-3">
        <TextField
          label="Sanctioned load"
          optional
          inputMode="decimal"
          value={draft.sanctionedLoad}
          onValueChange={(v) => onChange({ sanctionedLoad: v })}
          onBlur={blur("sanctionedLoad")}
          error={err("sanctionedLoad")}
          helper="If you know it"
        />
        <SelectField
          label="Unit"
          value={draft.sanctionedLoadUnit}
          options={[
            { value: "kVA", label: "kVA" },
            { value: "kW", label: "kW" },
          ]}
          onValueChange={(v) => onChange({ sanctionedLoadUnit: v as "kW" | "kVA" })}
        />
      </div>
    </div>
  );
}
