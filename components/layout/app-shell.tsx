"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartColumn, ChevronLeft, House, PlugZap, UserRound, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Wordmark } from "@/components/brand/logo";
import { cn } from "@/lib/utils/format";

const NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/home", label: "Home", icon: House },
  { href: "/insights", label: "Insights", icon: ChartColumn },
  { href: "/connections", label: "Connections", icon: PlugZap },
  { href: "/profile", label: "Profile", icon: UserRound },
];

function useActive() {
  const pathname = usePathname() ?? "";
  return (href: string) => pathname === href || pathname.startsWith(`${href}/`);
}

export function BottomNav() {
  const isActive = useActive();
  return (
    <nav aria-label="Main" className="no-print fixed inset-x-0 bottom-0 z-30 px-4 pb-[max(12px,env(safe-area-inset-bottom))] lg:hidden">
      <ul className="mx-auto flex h-[68px] max-w-[420px] items-center justify-between gap-1 rounded-full bg-card/95 px-2 shadow-[var(--shadow-float)] backdrop-blur">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <li key={href} className="flex flex-1 justify-center">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-[52px] items-center justify-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium transition-[background-color,color] duration-200",
                  active ? "bg-primary px-4 text-white" : "w-full flex-col gap-0.5 text-ink-2 hover:text-ink",
                )}
              >
                <Icon className={active ? "size-[18px]" : "size-5"} aria-hidden />
                <span className={cn(active ? "" : "text-[11px]")}>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function SideNav() {
  const isActive = useActive();
  return (
    <aside className="no-print sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-card px-4 py-6 lg:flex">
      <Link href="/home" className="px-2">
        <Wordmark />
      </Link>
      <nav aria-label="Main" className="mt-8">
        <ul className="space-y-1">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-11 items-center gap-3 rounded-[14px] px-3 text-[14px] font-medium transition-colors",
                    active ? "bg-primary text-white" : "text-ink-2 hover:bg-surface hover:text-ink",
                  )}
                >
                  <Icon className="size-[18px]" aria-hidden />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <p className="mt-auto rounded-2xl bg-demo px-3 py-2.5 text-[12px] leading-snug text-demo-ink">
        Demo build. IES exchange is simulated and all figures are illustrative.
      </p>
    </aside>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="lg:flex">
      <SideNav />
      <main id="main" className="mx-auto w-full max-w-xl px-5 pb-36 pt-[max(20px,env(safe-area-inset-top))] lg:max-w-5xl lg:px-10 lg:pb-16 lg:pt-8">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}

export function PageHeader({ title, subtitle, back, action }: { title: ReactNode; subtitle?: ReactNode; back?: string; action?: ReactNode }) {
  return (
    <header className="mb-5 flex items-start gap-3">
      {back && (
        <Link
          href={back}
          aria-label="Back"
          className="mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-full bg-card text-ink shadow-[var(--shadow-card)] hover:bg-surface"
        >
          <ChevronLeft className="size-5" aria-hidden />
        </Link>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink">{title}</h1>
        {subtitle && <div className="mt-1 text-[14px] text-ink-2">{subtitle}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}
