import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils/format";

export function Card({ className, ...rest }: Omit<ComponentProps<"section">, "ref">) {
  return <section className={cn("rounded-[var(--radius-card)] bg-card p-4 shadow-[var(--shadow-card)] sm:p-5", className)} {...rest} />;
}

export function CardTitle({ children, className, action }: { children: ReactNode; className?: string; action?: ReactNode }) {
  return (
    <div className={cn("mb-3 flex items-start justify-between gap-3", className)}>
      <h2 className="text-[15px] font-semibold leading-snug text-ink">{children}</h2>
      {action}
    </div>
  );
}

export function SectionTitle({ children, action, id }: { children: ReactNode; action?: ReactNode; id?: string }) {
  return (
    <div className="mb-3 mt-7 flex items-end justify-between gap-3 first:mt-0">
      <h2 id={id} className="text-lg font-semibold tracking-[-0.01em] text-ink">
        {children}
      </h2>
      {action}
    </div>
  );
}

/** A tappable list row with optional leading icon and trailing value. */
export function RowLink({
  href,
  icon,
  title,
  subtitle,
  trailing,
  className,
}: {
  href: string;
  icon?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("flex items-center gap-3 rounded-2xl px-1 py-3 transition-colors hover:bg-surface", className)}
    >
      {icon && <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-medium text-ink">{title}</span>
        {subtitle && <span className="mt-0.5 block truncate text-[13px] text-ink-2">{subtitle}</span>}
      </span>
      {trailing}
      <ChevronRight className="size-4 shrink-0 text-ink-3" aria-hidden />
    </Link>
  );
}

export function DefinitionList({ items, className }: { items: { label: string; value: ReactNode }[]; className?: string }) {
  return (
    <dl className={cn("divide-y divide-line", className)}>
      {items.map((it) => (
        <div key={it.label} className="flex items-start justify-between gap-4 py-2.5">
          <dt className="shrink-0 text-[13px] text-ink-2">{it.label}</dt>
          <dd className="min-w-0 text-right text-[14px] font-medium text-ink [overflow-wrap:anywhere]">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}
