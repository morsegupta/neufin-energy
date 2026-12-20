import { parseDate } from "@/lib/utils/format";

const DAY = 24 * 60 * 60 * 1000;

export function daysInclusive(start: string, end: string): number {
  return Math.round((parseDate(end).getTime() - parseDate(start).getTime()) / DAY) + 1;
}

export function overlapDays(aStart: string, aEnd: string, bStart: string, bEnd: string): number {
  const s = Math.max(parseDate(aStart).getTime(), parseDate(bStart).getTime());
  const e = Math.min(parseDate(aEnd).getTime(), parseDate(bEnd).getTime());
  return e < s ? 0 : Math.round((e - s) / DAY) + 1;
}

export type PeriodMatch = "exact" | "partial" | "none";

export function comparePeriods(aStart: string, aEnd: string, bStart: string, bEnd: string): PeriodMatch {
  if (aStart === bStart && aEnd === bEnd) return "exact";
  return overlapDays(aStart, aEnd, bStart, bEnd) > 0 ? "partial" : "none";
}

/** Month key (YYYY-MM) a period is reported under: the month its end date falls in. */
export function reportingMonth(periodEnd: string): string {
  return periodEnd.slice(0, 7);
}

export function isCalendarMonth(start: string, end: string): boolean {
  const s = parseDate(start);
  const e = parseDate(end);
  const last = new Date(e.getFullYear(), e.getMonth() + 1, 0).getDate();
  return s.getDate() === 1 && e.getDate() === last && s.getMonth() === e.getMonth() && s.getFullYear() === e.getFullYear();
}

export function previousMonth(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
