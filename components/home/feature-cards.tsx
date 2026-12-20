import Link from "next/link";
import { ArrowUpRight, Building2, Leaf, ReceiptText, type LucideIcon } from "lucide-react";

export const FEATURES: { href: string; title: string; text: string; icon: LucideIcon; key: string }[] = [
  { key: "bill_reconciliation", href: "/insights/bill-reconciliation", title: "Bill reconciliation", text: "Check billed units against the meter record and see what needs attention.", icon: ReceiptText },
  { key: "multi_site", href: "/insights/multi-site", title: "Multi-site analytics", text: "Compare consumption, cost and monthly change across your sites.", icon: Building2 },
  { key: "scope_2", href: "/insights/scope-2", title: "Scope 2 reporting", text: "Draft a location-based emissions estimate with a visible formula and factor.", icon: Leaf },
];

export function FeatureCards({ className }: { className?: string }) {
  return (
    <ul className={className ?? "grid gap-3 sm:grid-cols-3"}>
      {FEATURES.map(({ href, title, text, icon: Icon }) => (
        <li key={href}>
          <Link href={href} className="group flex h-full flex-col rounded-[var(--radius-card)] bg-card p-4 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-float)]">
            <span className="flex items-center justify-between">
              <span className="flex size-10 items-center justify-center rounded-full bg-primary-soft text-primary">
                <Icon className="size-5" aria-hidden />
              </span>
              <ArrowUpRight className="size-4 text-ink-3 transition-colors group-hover:text-primary" aria-hidden />
            </span>
            <span className="mt-3 text-[15px] font-semibold text-ink">{title}</span>
            <span className="mt-1 text-[13px] leading-snug text-ink-2">{text}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
