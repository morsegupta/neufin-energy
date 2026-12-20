import { AlertTriangle, BadgeCheck, CircleDashed, FlaskConical, Upload, XCircle, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { DataSource, VerificationStatus } from "@/lib/types";
import { cn } from "@/lib/utils/format";

export type Tone = "success" | "warning" | "danger" | "info" | "demo" | "neutral" | "primary";

const toneClass: Record<Tone, string> = {
  success: "bg-success-soft text-success-ink",
  warning: "bg-warning-soft text-warning-ink",
  danger: "bg-danger-soft text-danger-ink",
  info: "bg-primary-soft text-primary-pressed",
  primary: "bg-primary text-white",
  demo: "bg-demo text-demo-ink",
  neutral: "bg-surface text-ink-2",
};

export function Chip({ tone = "neutral", icon: Icon, children, className, title }: { tone?: Tone; icon?: LucideIcon; children: ReactNode; className?: string; title?: string }) {
  return (
    <span
      title={title}
      className={cn("inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-medium leading-none", toneClass[tone], className)}
    >
      {Icon && <Icon className="size-3.5 shrink-0" aria-hidden />}
      <span className="truncate">{children}</span>
    </span>
  );
}

export type ProvenanceKind = "ies_verified" | "customer_uploaded" | "illustrative" | "needs_attention" | "simulated_verified";

export const PROVENANCE: Record<ProvenanceKind, { label: string; tone: Tone; icon: LucideIcon; explain: string }> = {
  ies_verified: {
    label: "IES-verified",
    tone: "success",
    icon: BadgeCheck,
    explain: "Verified through a real, approved IES integration. Not used anywhere in this demo.",
  },
  simulated_verified: {
    label: "Illustrative · simulated check",
    tone: "demo",
    icon: FlaskConical,
    explain: "Demo credential that passed the mock verification checks. No utility or IES service was contacted.",
  },
  customer_uploaded: {
    label: "Customer-uploaded",
    tone: "neutral",
    icon: Upload,
    explain: "Supplied by the customer and not independently verified.",
  },
  illustrative: {
    label: "Illustrative demo data",
    tone: "demo",
    icon: FlaskConical,
    explain: "Seeded or sample values used to demonstrate the product.",
  },
  needs_attention: {
    label: "Needs attention",
    tone: "warning",
    icon: AlertTriangle,
    explain: "Missing, inconsistent or incomplete data.",
  },
};

export function provenanceOf(source: DataSource, verification?: VerificationStatus, simulated?: boolean): ProvenanceKind {
  if (verification === "failed") return "needs_attention";
  if (source === "ies_verified" && !simulated && verification === "verified") return "ies_verified";
  if (source === "customer_uploaded") return "customer_uploaded";
  if (verification === "verified" && simulated) return "simulated_verified";
  return "illustrative";
}

export function ProvenanceBadge({ kind, className }: { kind: ProvenanceKind; className?: string }) {
  const p = PROVENANCE[kind];
  return (
    <Chip tone={p.tone} icon={p.icon} className={className} title={p.explain}>
      {p.label}
    </Chip>
  );
}

export function SourceBadge({ source, verification, simulated, className }: { source: DataSource; verification?: VerificationStatus; simulated?: boolean; className?: string }) {
  return <ProvenanceBadge kind={provenanceOf(source, verification, simulated)} className={className} />;
}

export function VerificationChip({ status, simulated }: { status: VerificationStatus; simulated?: boolean }) {
  if (status === "verified")
    return (
      <Chip tone={simulated ? "demo" : "success"} icon={BadgeCheck}>
        {simulated ? "Verified (simulated)" : "Verified"}
      </Chip>
    );
  if (status === "failed")
    return (
      <Chip tone="danger" icon={XCircle}>
        Failed
      </Chip>
    );
  if (status === "pending")
    return (
      <Chip tone="neutral" icon={CircleDashed}>
        Pending
      </Chip>
    );
  return (
    <Chip tone="neutral" icon={CircleDashed}>
      Unverified
    </Chip>
  );
}

export function DemoBanner({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-start gap-2 rounded-2xl bg-demo px-3.5 py-2.5 text-[13px] leading-snug text-demo-ink", className)}>
      <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{children ?? "Demo mode: data is illustrative and the IES exchange is simulated. No utility is contacted."}</span>
    </p>
  );
}
