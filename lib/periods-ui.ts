import type { PeriodSelection } from "@/lib/calculations/analytics";
import { DEMO_MONTHS, LATEST_MONTH } from "@/lib/data/fixtures";
import { monthLabel } from "@/lib/utils/format";

/** Period options shared by multi-site analytics and Scope 2. */
export const PERIOD_OPTIONS: { value: string; label: string; selection: PeriodSelection }[] = [
  ...[...DEMO_MONTHS].reverse().map((m) => ({ value: m, label: monthLabel(m), selection: { kind: "month", month: m } as PeriodSelection })),
  {
    value: "q-sep-nov",
    label: "Sep – Nov 2026 (3 months)",
    selection: { kind: "range", months: ["2026-09", "2026-10", "2026-11"], label: "Sep – Nov 2026" } as PeriodSelection,
  },
  {
    value: "h-jun-nov",
    label: "Jun – Nov 2026 (6 months)",
    selection: { kind: "range", months: [...DEMO_MONTHS], label: "Jun – Nov 2026" } as PeriodSelection,
  },
];

export function periodFrom(value: string | null | undefined): { value: string; label: string; selection: PeriodSelection } {
  return PERIOD_OPTIONS.find((p) => p.value === value) ?? PERIOD_OPTIONS.find((p) => p.value === LATEST_MONTH)!;
}
