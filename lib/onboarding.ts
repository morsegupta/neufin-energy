import type { AppState } from "@/lib/data/store";

export type StepKey = "business" | "site" | "connection" | "authority" | "credential" | "consent" | "verification" | "energy-pack";

export const STEPS: { key: StepKey; label: string; href: string }[] = [
  { key: "business", label: "Business", href: "/onboarding/business" },
  { key: "site", label: "Site", href: "/onboarding/site" },
  { key: "connection", label: "Connection", href: "/onboarding/connection" },
  { key: "authority", label: "Authority", href: "/onboarding/authority" },
  { key: "credential", label: "Credential", href: "/onboarding/credential" },
  { key: "consent", label: "Consent", href: "/onboarding/consent" },
  { key: "verification", label: "Verification", href: "/onboarding/verification" },
  { key: "energy-pack", label: "Energy Readiness Pack", href: "/onboarding/energy-pack" },
];

export const EXCHANGE_STEPS: StepKey[] = ["authority", "credential", "consent", "verification", "energy-pack"];

type Slice = Pick<AppState, "onboarding" | "exchange" | "connections">;

/** Whether the prerequisites for a step are met. */
export function canAccess(step: StepKey, s: Slice): boolean {
  const ex = s.exchange;
  const hasConn = !!ex.connectionId && s.connections.some((c) => c.id === ex.connectionId);
  switch (step) {
    case "business":
      return true;
    case "site":
      return !!s.onboarding.businessId;
    case "connection":
      return !!s.onboarding.siteId;
    case "authority":
      return hasConn;
    case "credential":
      return hasConn && ex.authority === "verified";
    case "consent":
      return hasConn && ex.retrieval === "success" && ex.credentialIds.length > 0;
    case "verification":
      return hasConn && ex.consentDecision === "granted";
    case "energy-pack":
      return hasConn && ex.verification === "verified";
  }
}

/** The furthest step the user can resume at. */
export function resumeStep(s: Slice): StepKey {
  const order = STEPS.map((x) => x.key);
  let last: StepKey = "business";
  for (const k of order) {
    if (canAccess(k, s)) last = k;
    else break;
  }
  return last;
}

export function stepHref(k: StepKey): string {
  return STEPS.find((s) => s.key === k)!.href;
}

export function visibleSteps(mode: "onboarding" | "additional"): StepKey[] {
  return mode === "additional" ? EXCHANGE_STEPS : STEPS.map((s) => s.key);
}

export function previousStep(k: StepKey, mode: "onboarding" | "additional"): string | null {
  const list = visibleSteps(mode);
  const i = list.indexOf(k);
  if (i <= 0) return mode === "additional" ? "/connections" : "/welcome";
  return stepHref(list[i - 1]);
}
