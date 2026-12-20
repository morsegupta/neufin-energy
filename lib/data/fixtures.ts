/**
 * Seeded demo data. Every value here is ILLUSTRATIVE — fictional business,
 * fictional references, fictional consumption and bills. Nothing here is real
 * customer or utility data.
 */
import type { BillRecord, ChargeLine, EmissionsFactor } from "@/lib/types";
import type { BusinessDraft, ConnectionDraft, SiteDraft } from "@/lib/validation";

export const DEMO_MONTHS = ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"] as const;
export const LATEST_MONTH = "2026-11";
export const EXCHANGE_PERIOD = { start: "2026-06-01", end: "2026-11-30" } as const;
export const EXCHANGE_PURPOSE = "Prepare your Energy Readiness Pack and energy profile.";
export const EXCHANGE_PURPOSE_CODE = "energy_readiness_pack";
export const RECIPIENT = "Neufin (this platform)";

/** Monthly kWh the mock Consumer Meter Digest returns for the primary connection. */
export const PRIMARY_DIGEST_KWH = [43900, 45600, 47200, 46400, 48150, 49800] as const;

export type UtilityOption = { id: string; label: string; demoEnabled: boolean; option?: string };

/** Only PVVNL is enabled in this demo. Enabled ≠ guaranteed live credential. */
export const UTILITIES: UtilityOption[] = [
  { id: "PVVNL", label: "PVVNL — Paschimanchal Vidyut Vitran Nigam", demoEnabled: true, option: "PVVNL (Paschimanchal) · demo-enabled" },
  { id: "MVVNL", label: "MVVNL — Madhyanchal Vidyut Vitran Nigam", demoEnabled: false },
  { id: "DVVNL", label: "DVVNL — Dakshinanchal Vidyut Vitran Nigam", demoEnabled: false },
  { id: "PuVVNL", label: "PuVVNL — Purvanchal Vidyut Vitran Nigam", demoEnabled: false },
  { id: "KESCO", label: "KESCO — Kanpur Electricity Supply Co.", demoEnabled: false },
  { id: "NPCL", label: "NPCL — Noida Power Company", demoEnabled: false },
  { id: "BRPL", label: "BSES Rajdhani (BRPL)", demoEnabled: false },
  { id: "TPDDL", label: "Tata Power Delhi Distribution (TPDDL)", demoEnabled: false },
  { id: "DGVCL", label: "DGVCL — Dakshin Gujarat Vij", demoEnabled: false },
  { id: "APEPDCL", label: "APEPDCL — Eastern Power Distribution, AP", demoEnabled: false },
  { id: "OTHER", label: "Other / not listed", demoEnabled: false },
];

export function utilityLabel(id: string): string {
  return UTILITIES.find((u) => u.id === id)?.label ?? id;
}
export function isDemoEnabledUtility(id: string): boolean {
  return UTILITIES.some((u) => u.id === id && u.demoEnabled);
}

export const SAMPLE_BUSINESS: BusinessDraft = {
  name: "Kestrel Components (Demo)",
  businessType: "Manufacturing",
  contactName: "Aarav Sharma",
  workEmail: "aarav@kestrel.example",
  phone: "",
};

export const SAMPLE_SITE: SiteDraft = {
  name: "Plant A",
  address: "Plot 14, Industrial Area Site-4, Sahibabad",
  city: "Ghaziabad",
  state: "Uttar Pradesh",
  siteType: "Manufacturing plant",
};

export const SAMPLE_CONNECTION: Omit<ConnectionDraft, "siteId"> = {
  utility: "PVVNL",
  reference: "DEMO 4471 0098",
  connectionType: "HT",
  sanctionedLoad: "500",
  sanctionedLoadUnit: "kVA",
};

export const ILLUSTRATIVE_FACTOR: EmissionsFactor = {
  id: "ef_illustrative_2026",
  geography: "India — national grid (illustrative)",
  reportingYear: 2026,
  kgCo2ePerKwh: 0.7,
  sourceName: "Illustrative demo factor — not an official value",
  isIllustrative: true,
};

// ---------------------------------------------------------------------------
// Sample portfolio (Plant B, Plant C) — added on request, labelled illustrative.
// Plant B bills on a 26th–25th cycle to demonstrate off-calendar periods.
// Plant C has no September bill to demonstrate a missing period.
// ---------------------------------------------------------------------------

type SampleBillSeed = { month: string; kwh: number; amount: number; start?: string; end?: string };

export const SAMPLE_SITES = [
  {
    key: "plant-b",
    site: { name: "Plant B", address: "Udyog Puram, Delhi Road", city: "Meerut", state: "Uttar Pradesh", siteType: "Manufacturing plant" },
    connection: { utility: "PVVNL", reference: "DEMO 5520 1143", connectionType: "LT" as const, maskedSuffix: "1143" },
    bills: [
      { month: "2026-06", kwh: 36800, amount: 300300, start: "2026-05-26", end: "2026-06-25" },
      { month: "2026-07", kwh: 37900, amount: 309300, start: "2026-06-26", end: "2026-07-25" },
      { month: "2026-08", kwh: 39600, amount: 323100, start: "2026-07-26", end: "2026-08-25" },
      { month: "2026-09", kwh: 40100, amount: 327200, start: "2026-08-26", end: "2026-09-25" },
      { month: "2026-10", kwh: 39175, amount: 319700, start: "2026-09-26", end: "2026-10-25" },
      { month: "2026-11", kwh: 38000, amount: 310000, start: "2026-10-26", end: "2026-11-25" },
    ] as SampleBillSeed[],
  },
  {
    key: "plant-c",
    site: { name: "Plant C", address: "Sector 63 Industrial Area", city: "Noida", state: "Uttar Pradesh", siteType: "Manufacturing plant" },
    connection: { utility: "NPCL", reference: "DEMO 8834 2207", connectionType: "HT" as const, maskedSuffix: "2207" },
    bills: [
      { month: "2026-06", kwh: 55400, amount: 446500 },
      { month: "2026-07", kwh: 57900, amount: 466700 },
      { month: "2026-08", kwh: 61200, amount: 493300 },
      // September intentionally missing.
      { month: "2026-10", kwh: 59820, amount: 482200 },
      { month: "2026-11", kwh: 67000, amount: 540000 },
    ] as SampleBillSeed[],
  },
] as const;

/** Sample bills attached to the user's primary connection when the sample portfolio loads. */
export const PRIMARY_SAMPLE_BILLS: SampleBillSeed[] = [
  { month: "2026-10", kwh: 48150, amount: 390000 },
  { month: "2026-11", kwh: 52000, amount: 420000 },
];

export function monthBounds(monthKey: string): { start: string; end: string } {
  const [y, m] = monthKey.split("-").map(Number);
  const last = new Date(y, m, 0).getDate();
  return { start: `${monthKey}-01`, end: `${monthKey}-${String(last).padStart(2, "0")}` };
}

/** Illustrative charge split that sums exactly to the bill amount. */
export function illustrativeCharges(kwh: number, amount: number): ChargeLine[] {
  const fixed = Math.round(amount * 0.095 / 100) * 100;
  const duty = Math.round(amount * 0.061 / 100) * 100;
  const other = Math.round(amount * 0.014 / 100) * 100;
  const energy = amount - fixed - duty - other;
  void kwh;
  return [
    { label: "Energy charges", amountInr: energy },
    { label: "Fixed / demand charges", amountInr: fixed },
    { label: "Electricity duty", amountInr: duty },
    { label: "Meter rent and other", amountInr: other },
  ];
}

export function seedBill(connectionId: string, b: SampleBillSeed, now: string, id: string): BillRecord {
  const bounds = monthBounds(b.month);
  return {
    id,
    connectionId,
    periodStart: b.start ?? bounds.start,
    periodEnd: b.end ?? bounds.end,
    billedUnitsKwh: b.kwh,
    amountInr: b.amount,
    charges: illustrativeCharges(b.kwh, b.amount),
    source: "illustrative_demo",
    label: "Sample bill",
    createdAt: now,
  };
}

// ---------------------------------------------------------------------------
// Sample bills offered inside Bill Reconciliation. Values scale from the
// connection's November meter record so the "matching" sample reproduces the
// documented example (52,000 billed vs 49,800 recorded = 4.2%).
// ---------------------------------------------------------------------------

export type SampleBillOption = {
  key: string;
  title: string;
  description: string;
  build: (novRecordKwh: number | null) => Omit<BillRecord, "id" | "connectionId" | "createdAt">;
};

const scale = (rec: number | null, ratio: number, fallback: number) => (rec ? Math.round((rec * ratio) / 100) * 100 : fallback);

export const SAMPLE_BILL_OPTIONS: SampleBillOption[] = [
  {
    key: "nov-match",
    title: "November 2026 bill",
    description: "Same period as the meter record",
    build: (rec) => {
      const kwh = scale(rec, 52000 / 49800, 52000);
      const amount = Math.round((kwh * 420000) / 52000 / 100) * 100;
      return { periodStart: "2026-11-01", periodEnd: "2026-11-30", billedUnitsKwh: kwh, amountInr: amount, charges: illustrativeCharges(kwh, amount), source: "illustrative_demo", label: "Sample bill", fileName: "sample-bill-nov-2026.pdf" };
    },
  },
  {
    key: "oct-match",
    title: "October 2026 bill",
    description: "Same period as the meter record",
    build: (rec) => {
      const kwh = rec ? Math.round(((rec * 48150) / 49800) / 50) * 50 : 48150;
      const amount = Math.round((kwh * 390000) / 48150 / 100) * 100;
      return { periodStart: "2026-10-01", periodEnd: "2026-10-31", billedUnitsKwh: kwh, amountInr: amount, charges: illustrativeCharges(kwh, amount), source: "illustrative_demo", label: "Sample bill", fileName: "sample-bill-oct-2026.pdf" };
    },
  },
  {
    key: "nov-cycle",
    title: "Bill on a 20 Oct – 19 Nov cycle",
    description: "Billing period differs from the meter period",
    build: (rec) => {
      const kwh = scale(rec, 50600 / 49800, 50600);
      const amount = Math.round((kwh * 8.1) / 100) * 100;
      return { periodStart: "2026-10-20", periodEnd: "2026-11-19", billedUnitsKwh: kwh, amountInr: amount, charges: illustrativeCharges(kwh, amount), source: "illustrative_demo", label: "Sample bill", fileName: "sample-bill-cycle.pdf" };
    },
  },
  {
    key: "nov-high",
    title: "November bill with high units",
    description: "Unusually large difference",
    build: (rec) => {
      const kwh = scale(rec, 61500 / 49800, 61500);
      const amount = Math.round((kwh * 8.08) / 100) * 100;
      return { periodStart: "2026-11-01", periodEnd: "2026-11-30", billedUnitsKwh: kwh, amountInr: amount, charges: illustrativeCharges(kwh, amount), source: "illustrative_demo", label: "Sample bill", fileName: "sample-bill-high.pdf" };
    },
  },
  {
    key: "nov-no-units",
    title: "November bill without billed units",
    description: "Amount only — units missing",
    build: () => ({ periodStart: "2026-11-01", periodEnd: "2026-11-30", amountInr: 418000, source: "illustrative_demo", label: "Sample bill", fileName: "sample-bill-no-units.pdf" }),
  },
  {
    key: "dec-no-record",
    title: "December 2026 bill",
    description: "No meter record for this period yet",
    build: (rec) => {
      const kwh = scale(rec, 50900 / 49800, 50900);
      const amount = Math.round((kwh * 8.08) / 100) * 100;
      return { periodStart: "2026-12-01", periodEnd: "2026-12-31", billedUnitsKwh: kwh, amountInr: amount, charges: illustrativeCharges(kwh, amount), source: "illustrative_demo", label: "Sample bill", fileName: "sample-bill-dec-2026.pdf" };
    },
  },
];

export const SAMPLE_BILL_CSV = `field,value
period_start,2026-11-01
period_end,2026-11-30
billed_units_kwh,52000
amount_inr,420000
charge:Energy charges,348400
charge:Fixed / demand charges,40000
charge:Electricity duty,25600
charge:Meter rent and other,6000
`;
