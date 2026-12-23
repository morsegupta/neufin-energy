import type { BillRecord, EnergyRecord } from "@/lib/types";
import { comparePeriods, overlapDays, type PeriodMatch } from "./periods";

/** Variance % = (Billed units − Recorded units) / Billed units × 100 */
export function variancePct(billedKwh: number, recordedKwh: number): number {
  if (billedKwh === 0) return 0;
  return ((billedKwh - recordedKwh) / billedKwh) * 100;
}

/** Demo tolerance bands — assumptions, to be agreed with Neufin operations. */
export const TOLERANCE_PCT = 2;
export const LARGE_VARIANCE_PCT = 10;

export type ExceptionTone = "danger" | "warning" | "info" | "success";
export type ReconException = { code: string; tone: ExceptionTone; title: string; detail: string };

export type ReconciliationResult = {
  status: "ready" | "needs_acknowledgement" | "blocked";
  periodMatch: PeriodMatch;
  record?: EnergyRecord;
  billedKwh?: number;
  recordedKwh?: number;
  differenceKwh?: number;
  variancePct?: number;
  severity?: "within" | "review" | "large";
  effectiveRateInr?: number;
  /** What the bill would come to on the recorded units (estimate). */
  expectedInr?: number;
  /** Billed amount − expected amount. Positive = billed above expected. */
  extraInr?: number;
  expected?: ExpectedBill;
  exceptions: ReconException[];
};

export type ExpectedBill = { expectedInr: number; extraInr: number; variableInr: number; unchangedInr: number; basis: "charge_lines" | "average_rate" };

/**
 * Expected bill = charges that move with units × (recorded ÷ billed) + charges that don't.
 * Energy charges and electricity duty move with units; fixed/demand charges and
 * meter rent stay as billed. Without charge lines the whole amount is scaled
 * (average rate), which is a rougher estimate. No tariff order is applied.
 */
export function expectedBill(bill: BillRecord, recordedKwh: number): ExpectedBill | null {
  if (bill.amountInr == null || !bill.billedUnitsKwh || bill.billedUnitsKwh <= 0) return null;
  const variableLines = (bill.charges ?? []).filter((c) => /energy|duty/i.test(c.label)).reduce((s, c) => s + c.amountInr, 0);
  const useLines = variableLines > 0 && variableLines <= bill.amountInr;
  const variableInr = useLines ? variableLines : bill.amountInr;
  const extraInr = Math.round(variableInr * (1 - recordedKwh / bill.billedUnitsKwh));
  return { expectedInr: bill.amountInr - extraInr, extraInr, variableInr, unchangedInr: bill.amountInr - variableInr, basis: useLines ? "charge_lines" : "average_rate" };
}

export function findBestRecord(bill: BillRecord, records: EnergyRecord[]): { record?: EnergyRecord; match: PeriodMatch } {
  const forConn = records.filter((r) => r.connectionId === bill.connectionId);
  const exact = forConn.find((r) => comparePeriods(bill.periodStart, bill.periodEnd, r.periodStart, r.periodEnd) === "exact");
  if (exact) return { record: exact, match: "exact" };
  let best: EnergyRecord | undefined;
  let bestDays = 0;
  for (const r of forConn) {
    const d = overlapDays(bill.periodStart, bill.periodEnd, r.periodStart, r.periodEnd);
    if (d > bestDays) {
      best = r;
      bestDays = d;
    }
  }
  return best ? { record: best, match: "partial" } : { match: "none" };
}

export function reconcile(
  bill: BillRecord,
  records: EnergyRecord[],
  opts: { acknowledgeMismatch?: boolean } = {},
): ReconciliationResult {
  const exceptions: ReconException[] = [];
  const { record, match } = findBestRecord(bill, records);
  const effectiveRateInr = bill.amountInr && bill.billedUnitsKwh ? bill.amountInr / bill.billedUnitsKwh : undefined;

  if (bill.charges?.length && bill.amountInr != null) {
    const sum = bill.charges.reduce((s, c) => s + c.amountInr, 0);
    if (Math.abs(sum - bill.amountInr) > 1) {
      exceptions.push({
        code: "CHARGES_DONT_ADD_UP",
        tone: "warning",
        title: "Charge lines don't add up to the bill total",
        detail: `Lines total ₹${Math.round(sum).toLocaleString("en-IN")} but the bill says ₹${Math.round(bill.amountInr).toLocaleString("en-IN")}.`,
      });
    }
  }

  if (bill.billedUnitsKwh == null) {
    exceptions.unshift({
      code: "MISSING_BILLED_UNITS",
      tone: "danger",
      title: "Billed units are missing",
      detail: "The bill doesn't state billed units (kWh), so it can't be compared. Enter the units from the bill to continue.",
    });
    return { status: "blocked", periodMatch: match, record, exceptions, effectiveRateInr };
  }
  if (bill.billedUnitsKwh <= 0) {
    exceptions.unshift({ code: "INVALID_UNITS", tone: "danger", title: "Billed units must be above zero", detail: "Check the units entered from the bill." });
    return { status: "blocked", periodMatch: match, record, exceptions };
  }
  if (!record || match === "none") {
    exceptions.unshift({
      code: "NO_CONSUMPTION_RECORD",
      tone: "danger",
      title: "No consumption record for this period",
      detail: "There's no meter record covering this billing period yet, so there's nothing to compare against. Missing data is not treated as zero.",
    });
    return { status: "blocked", periodMatch: "none", exceptions, effectiveRateInr };
  }

  if (match === "partial") {
    exceptions.unshift({
      code: "PERIOD_MISMATCH",
      tone: "warning",
      title: "Billing and meter periods differ",
      detail: `The bill covers ${bill.periodStart} to ${bill.periodEnd}; the meter record covers ${record.periodStart} to ${record.periodEnd}. Units are not directly comparable.`,
    });
    if (!opts.acknowledgeMismatch) {
      return { status: "needs_acknowledgement", periodMatch: match, record, exceptions, effectiveRateInr };
    }
  }

  const billed = bill.billedUnitsKwh;
  const recorded = record.consumptionKwh;
  const differenceKwh = billed - recorded;
  const v = variancePct(billed, recorded);
  const abs = Math.abs(v);
  const severity = abs <= TOLERANCE_PCT ? "within" : abs <= LARGE_VARIANCE_PCT ? "review" : "large";

  if (severity === "within") {
    exceptions.push({ code: "WITHIN_TOLERANCE", tone: "success", title: `Within ±${TOLERANCE_PCT}% tolerance`, detail: "Billed and recorded units broadly agree." });
  } else if (differenceKwh > 0) {
    exceptions.push({
      code: severity === "large" ? "LARGE_VARIANCE" : "BILLED_ABOVE_RECORD",
      tone: severity === "large" ? "danger" : "warning",
      title: severity === "large" ? "Unusually large difference — billed above recorded" : "Billed units are above the meter record",
      detail: `${Math.round(differenceKwh).toLocaleString("en-IN")} kWh more was billed than recorded. Check meter readings, estimated billing or tariff adjustments with the utility.`,
    });
  } else {
    exceptions.push({
      code: severity === "large" ? "LARGE_VARIANCE" : "BILLED_BELOW_RECORD",
      tone: severity === "large" ? "danger" : "warning",
      title: severity === "large" ? "Unusually large difference — billed below recorded" : "Billed units are below the meter record",
      detail: `${Math.round(-differenceKwh).toLocaleString("en-IN")} kWh less was billed than recorded. This can mean an estimated or partial bill; a later bill may catch up.`,
    });
  }

  if (record.source !== "ies_verified") {
    exceptions.push({
      code: "RECORD_NOT_IES_VERIFIED",
      tone: "info",
      title: record.simulated ? "Meter record comes from a simulated credential" : "Meter record is not independently verified",
      detail: record.simulated
        ? "This comparison demonstrates the method with illustrative data. It is not an IES-verified result."
        : "The record was supplied by the customer. Treat the comparison as indicative.",
    });
  }
  if (bill.source !== "ies_verified") {
    exceptions.push({
      code: bill.source === "customer_uploaded" ? "BILL_CUSTOMER_UPLOADED" : "BILL_ILLUSTRATIVE",
      tone: "info",
      title: bill.source === "customer_uploaded" ? "Bill values were entered from an upload" : "Bill values are illustrative",
      detail: bill.source === "customer_uploaded" ? "Values were not independently checked against the utility." : "Sample bill for demonstration only.",
    });
  }

  const exp = expectedBill(bill, recorded) ?? undefined;
  return { status: "ready", expected: exp, expectedInr: exp?.expectedInr, extraInr: exp?.extraInr, periodMatch: match, record, billedKwh: billed, recordedKwh: recorded, differenceKwh, variancePct: v, severity, effectiveRateInr, exceptions };
}

export function findDuplicateBill(bills: BillRecord[], candidate: Pick<BillRecord, "connectionId" | "periodStart" | "periodEnd">): BillRecord | undefined {
  return bills.find(
    (b) => b.connectionId === candidate.connectionId && b.periodStart === candidate.periodStart && b.periodEnd === candidate.periodEnd,
  );
}

/** Minimal CSV bill parser for the demo format (field,value rows). */
export function parseBillCsv(text: string):
  | { ok: true; bill: { periodStart: string; periodEnd: string; billedUnitsKwh?: number; amountInr?: number; charges: { label: string; amountInr: number }[] } }
  | { ok: false; error: string } {
  const rows = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (rows.length < 2) return { ok: false, error: "The file is empty or has no data rows." };
  const map = new Map<string, string>();
  const charges: { label: string; amountInr: number }[] = [];
  for (const row of rows.slice(1)) {
    const idx = row.lastIndexOf(",");
    if (idx <= 0) return { ok: false, error: `Couldn't read the row "${row.slice(0, 40)}".` };
    const k = row.slice(0, idx).trim();
    const v = row.slice(idx + 1).trim();
    if (k.toLowerCase().startsWith("charge:")) {
      const n = Number(v);
      if (!Number.isFinite(n)) return { ok: false, error: `Charge "${k.slice(7)}" isn't a number.` };
      charges.push({ label: k.slice(7).trim(), amountInr: n });
    } else map.set(k.toLowerCase(), v);
  }
  const ps = map.get("period_start");
  const pe = map.get("period_end");
  const iso = /^\d{4}-\d{2}-\d{2}$/;
  if (!ps || !pe || !iso.test(ps) || !iso.test(pe)) return { ok: false, error: "The billing period (period_start, period_end as YYYY-MM-DD) is missing." };
  if (ps > pe) return { ok: false, error: "The billing period ends before it starts." };
  const unitsRaw = map.get("billed_units_kwh");
  const amountRaw = map.get("amount_inr");
  const units = unitsRaw ? Number(unitsRaw) : undefined;
  const amount = amountRaw ? Number(amountRaw) : undefined;
  if (units != null && !Number.isFinite(units)) return { ok: false, error: "billed_units_kwh isn't a number." };
  if (amount != null && !Number.isFinite(amount)) return { ok: false, error: "amount_inr isn't a number." };
  return { ok: true, bill: { periodStart: ps, periodEnd: pe, billedUnitsKwh: units, amountInr: amount, charges } };
}
