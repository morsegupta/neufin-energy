/**
 * Lightweight event tracking abstraction. Properties are filtered through an
 * allow-list so names, emails, phone numbers, full connection numbers and bill
 * contents can never reach an analytics sink. Wire a real sink (e.g. Vercel
 * Analytics, PostHog) with `addSink` — none is connected in the demo.
 */
export type EventName =
  | "onboarding_started"
  | "business_created"
  | "site_created"
  | "connection_added"
  | "authority_check_completed"
  | "credential_retrieval_started"
  | "credential_retrieval_completed"
  | "consent_submitted"
  | "credential_verification_completed"
  | "energy_pack_generated"
  | "transaction_completed"
  | "feature_viewed"
  | "report_generated";

export type EventProps = Record<string, string | number | boolean>;
export type TrackedEvent = { name: EventName; props: EventProps; at: string };

const ALLOWED_PROPS = new Set([
  "demo_user_id",
  "business_id",
  "site_id",
  "connection_id",
  "transaction_id",
  "utility",
  "credential_type",
  "result",
  "simulated",
  "feature_name",
  "period",
  "data_period",
  "business_type",
  "state",
  "connection_type",
  "purpose",
  "decision",
  "failure_reason",
  "report_type",
]);

const LOOKS_SENSITIVE = [/@/, /\+?\d[\d\s-]{8,}\d/];

export function sanitizeProps(props: Record<string, unknown>): EventProps {
  const out: EventProps = {};
  for (const [k, v] of Object.entries(props)) {
    if (!ALLOWED_PROPS.has(k)) continue;
    if (typeof v === "boolean" || typeof v === "number") out[k] = v;
    else if (typeof v === "string") {
      if (LOOKS_SENSITIVE.some((re) => re.test(v))) continue;
      out[k] = v.slice(0, 64);
    }
  }
  return out;
}

type Sink = (e: TrackedEvent) => void;
const sinks = new Set<Sink>();

export function addSink(sink: Sink): () => void {
  sinks.add(sink);
  return () => sinks.delete(sink);
}

export function track(name: EventName, props: Record<string, unknown> = {}): TrackedEvent {
  const event: TrackedEvent = { name, props: sanitizeProps(props), at: new Date().toISOString() };
  sinks.forEach((s) => {
    try {
      s(event);
    } catch {
      /* a failing sink must never break the product */
    }
  });
  if (process.env.NODE_ENV === "development") console.debug("[track]", name, event.props);
  return event;
}
