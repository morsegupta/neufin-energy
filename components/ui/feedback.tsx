import { AlertTriangle, CheckCircle2, CircleDashed, Info, LoaderCircle, XCircle, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/format";

type NoticeTone = "info" | "success" | "warning" | "danger" | "demo";

const noticeStyle: Record<NoticeTone, { box: string; icon: LucideIcon; iconClass: string }> = {
  info: { box: "bg-surface-blue text-ink", icon: Info, iconClass: "text-primary" },
  success: { box: "bg-success-soft text-ink", icon: CheckCircle2, iconClass: "text-success" },
  warning: { box: "bg-warning-soft text-ink", icon: AlertTriangle, iconClass: "text-warning-ink" },
  danger: { box: "bg-danger-soft text-ink", icon: XCircle, iconClass: "text-danger-ink" },
  demo: { box: "bg-demo text-demo-ink", icon: Info, iconClass: "text-demo-ink" },
};

export function Notice({ tone = "info", title, children, action, className, role }: { tone?: NoticeTone; title?: ReactNode; children?: ReactNode; action?: ReactNode; className?: string; role?: "alert" | "status" }) {
  const s = noticeStyle[tone];
  const Icon = s.icon;
  return (
    <div role={role} className={cn("flex gap-3 rounded-2xl px-4 py-3.5", s.box, className)}>
      <Icon className={cn("mt-0.5 size-[18px] shrink-0", s.iconClass)} aria-hidden />
      <div className="min-w-0 flex-1 text-[14px] leading-relaxed">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn(title ? "mt-0.5" : undefined, "text-ink/80")}>{children}</div>}
        {action && <div className="mt-3 flex flex-wrap gap-2">{action}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action, className }: { icon: LucideIcon; title: string; children?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center rounded-[var(--radius-card)] bg-card px-6 py-10 text-center shadow-[var(--shadow-card)]", className)}>
      <span className="flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary">
        <Icon className="size-6" aria-hidden />
      </span>
      <h2 className="mt-4 text-[17px] font-semibold text-ink">{title}</h2>
      {children && <div className="mt-1.5 max-w-sm text-[14px] leading-relaxed text-ink-2">{children}</div>}
      {action && <div className="mt-5 flex w-full max-w-xs flex-col gap-2">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} aria-hidden />;
}

export function PageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-xl space-y-4 px-5 pt-8" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="mt-6 h-36 w-full rounded-[20px]" />
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-24 rounded-[20px]" />
        <Skeleton className="h-24 rounded-[20px]" />
      </div>
      <Skeleton className="h-48 w-full rounded-[20px]" />
    </div>
  );
}

export type SequenceStep = { label: string; state: "todo" | "active" | "done" | "error" };

/** Visible progress sequence for multi-stage async work. */
export function ProgressSequence({ steps, label }: { steps: SequenceStep[]; label: string }) {
  return (
    <ol aria-label={label} className="space-y-1">
      {steps.map((s, i) => (
        <li key={s.label} className="flex items-center gap-3 rounded-2xl px-1 py-2.5" aria-current={s.state === "active" ? "step" : undefined}>
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold",
              s.state === "done" && "bg-success-soft text-success",
              s.state === "active" && "bg-primary-soft text-primary",
              s.state === "error" && "bg-danger-soft text-danger-ink",
              s.state === "todo" && "bg-surface text-ink-3",
            )}
          >
            {s.state === "done" ? (
              <CheckCircle2 className="size-[18px]" aria-hidden />
            ) : s.state === "active" ? (
              <LoaderCircle className="size-[18px] animate-spin" aria-hidden />
            ) : s.state === "error" ? (
              <XCircle className="size-[18px]" aria-hidden />
            ) : (
              <CircleDashed className="size-[18px]" aria-hidden />
            )}
          </span>
          <span className={cn("text-[15px]", s.state === "todo" ? "text-ink-2" : "text-ink", s.state === "active" && "font-medium")}>
            <span className="sr-only">Step {i + 1}: </span>
            {s.label}
            <span className="sr-only"> — {s.state === "done" ? "complete" : s.state === "active" ? "in progress" : s.state === "error" ? "failed" : "waiting"}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
