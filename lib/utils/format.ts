const IN = "en-IN";

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function formatKwh(value: number, opts: { compact?: boolean } = {}): string {
  if (opts.compact && Math.abs(value) >= 100000) {
    return `${(value / 100000).toLocaleString(IN, { maximumFractionDigits: 2 })} lakh kWh`;
  }
  return `${Math.round(value).toLocaleString(IN)} kWh`;
}

export function formatNumber(value: number, digits = 0): string {
  return value.toLocaleString(IN, { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

/** ₹4.2 lakh style, or full rupees when `inLakh` is false. */
export function formatInr(value: number, inLakh = true): string {
  if (inLakh && Math.abs(value) >= 100000) {
    const lakh = value / 100000;
    return `₹${lakh.toLocaleString(IN, { maximumFractionDigits: lakh >= 100 ? 0 : 2 })} lakh`;
  }
  return `₹${Math.round(value).toLocaleString(IN)}`;
}

/** Signed rupee change in full rupees: +₹57,800 / −₹9,700. */
export function formatInrChange(value: number): string {
  const r = Math.round(value);
  return `${r > 0 ? "+" : r < 0 ? "−" : ""}₹${Math.abs(r).toLocaleString(IN)}`;
}

export function formatPct(value: number, digits = 1, signed = false): string {
  const sign = signed && value > 0 ? "+" : "";
  return `${sign}${value.toFixed(digits)}%`;
}

export function formatTonnes(value: number, digits = 1): string {
  return `${value.toLocaleString(IN, { minimumFractionDigits: digits, maximumFractionDigits: digits })} tCO₂e`;
}

/** Parse an ISO date-only string as a local date (avoids UTC shift). */
export function parseDate(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatDate(iso: string): string {
  return parseDate(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateShort(iso: string): string {
  return parseDate(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function formatPeriod(start: string, end: string): string {
  const s = parseDate(start);
  const e = parseDate(end);
  const sameYear = s.getFullYear() === e.getFullYear();
  const startText = s.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  });
  return `${startText} – ${formatDate(end)}`;
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function monthLabel(monthKey: string, style: "short" | "long" = "long"): string {
  const d = parseDate(`${monthKey}-01`);
  return d.toLocaleDateString("en-GB", { month: style, year: "numeric" });
}

export function monthShort(monthKey: string): string {
  return parseDate(`${monthKey}-01`).toLocaleDateString("en-GB", { month: "short" });
}

export function greeting(now = new Date()): string {
  const h = now.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}
