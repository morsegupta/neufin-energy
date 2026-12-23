import { describe, expect, it } from "vitest";
import { attentionItems, buildPortfolio, connectionMonth, rankByCostChange, totalCostChange } from "@/lib/calculations/analytics";
import { billChecks, billHeadline, emissionsChange } from "@/lib/calculations/insights";
import { expectedBill, findDuplicateBill, parseBillCsv, reconcile, variancePct } from "@/lib/calculations/reconciliation";
import { calculateScope2, emissionsTonnes } from "@/lib/calculations/scope2";
import { createOrGetTransaction, idempotencyKey, type TransactionInput } from "@/lib/calculations/transactions";
import { ILLUSTRATIVE_FACTOR, illustrativeCharges, SAMPLE_BILL_CSV, SAMPLE_BILL_OPTIONS } from "@/lib/data/fixtures";
import type { BillRecord, Connection, EnergyRecord, Site } from "@/lib/types";

const T = "2026-12-01T00:00:00.000Z";
const rec = (connectionId: string, start: string, end: string, kwh: number): EnergyRecord => ({
  id: `r-${connectionId}-${start}`,
  connectionId,
  periodStart: start,
  periodEnd: end,
  consumptionKwh: kwh,
  unit: "kWh",
  source: "illustrative_demo",
  verificationStatus: "verified",
  simulated: true,
  createdAt: T,
});
const bill = (connectionId: string, start: string, end: string, kwh?: number, amount?: number): BillRecord => ({
  id: `b-${connectionId}-${start}`,
  connectionId,
  periodStart: start,
  periodEnd: end,
  billedUnitsKwh: kwh,
  amountInr: amount,
  source: "illustrative_demo",
  createdAt: T,
});

describe("bill reconciliation", () => {
  const records = [rec("c1", "2026-10-01", "2026-10-31", 48150), rec("c1", "2026-11-01", "2026-11-30", 49800)];

  it("reproduces the documented example: 52,000 billed vs 49,800 recorded = 2,200 kWh, 4.2%", () => {
    const r = reconcile(bill("c1", "2026-11-01", "2026-11-30", 52000, 420000), records);
    expect(r.status).toBe("ready");
    expect(r.periodMatch).toBe("exact");
    expect(r.differenceKwh).toBe(2200);
    expect(r.variancePct!.toFixed(1)).toBe("4.2");
    expect(r.severity).toBe("review");
    expect(r.exceptions.map((e) => e.code)).toContain("BILLED_ABOVE_RECORD");
    expect(r.exceptions.map((e) => e.code)).toContain("RECORD_NOT_IES_VERIFIED");
  });

  it("uses (billed - recorded) / billed", () => {
    expect(variancePct(52000, 49800)).toBeCloseTo(4.2308, 3);
    expect(variancePct(40000, 44000)).toBeCloseTo(-10, 6);
  });

  it("blocks when billed units are missing", () => {
    const r = reconcile(bill("c1", "2026-11-01", "2026-11-30", undefined, 418000), records);
    expect(r.status).toBe("blocked");
    expect(r.exceptions[0].code).toBe("MISSING_BILLED_UNITS");
  });

  it("blocks when there is no consumption record and never treats missing as zero", () => {
    const r = reconcile(bill("c1", "2026-12-01", "2026-12-31", 50900), records);
    expect(r.status).toBe("blocked");
    expect(r.exceptions[0].code).toBe("NO_CONSUMPTION_RECORD");
    expect(r.variancePct).toBeUndefined();
  });

  it("requires explicit acknowledgement for different billing and meter periods", () => {
    const b = bill("c1", "2026-10-20", "2026-11-19", 50600);
    const before = reconcile(b, records);
    expect(before.status).toBe("needs_acknowledgement");
    expect(before.exceptions[0].code).toBe("PERIOD_MISMATCH");
    const after = reconcile(b, records, { acknowledgeMismatch: true });
    expect(after.status).toBe("ready");
    expect(after.exceptions[0].code).toBe("PERIOD_MISMATCH");
  });

  it("flags unusually large and negative variances", () => {
    expect(reconcile(bill("c1", "2026-11-01", "2026-11-30", 61500), records).severity).toBe("large");
    const under = reconcile(bill("c1", "2026-11-01", "2026-11-30", 44000), records);
    expect(under.differenceKwh).toBe(-5800);
    expect(under.exceptions.some((e) => e.code === "LARGE_VARIANCE" || e.code === "BILLED_BELOW_RECORD")).toBe(true);
  });

  it("detects a duplicate bill for the same connection and period", () => {
    const existing = [bill("c1", "2026-11-01", "2026-11-30", 52000)];
    expect(findDuplicateBill(existing, { connectionId: "c1", periodStart: "2026-11-01", periodEnd: "2026-11-30" })).toBeTruthy();
    expect(findDuplicateBill(existing, { connectionId: "c2", periodStart: "2026-11-01", periodEnd: "2026-11-30" })).toBeUndefined();
  });

  it("sample 'matching' bill scales to exactly 52,000 kWh for the 49,800 record", () => {
    const b = SAMPLE_BILL_OPTIONS.find((o) => o.key === "nov-match")!.build(49800);
    expect(b.billedUnitsKwh).toBe(52000);
    expect(b.amountInr).toBe(420000);
    expect(b.charges!.reduce((s, c) => s + c.amountInr, 0)).toBe(420000);
  });

  it("parses the demo CSV format and rejects malformed files", () => {
    const ok = parseBillCsv(SAMPLE_BILL_CSV);
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.bill.billedUnitsKwh).toBe(52000);
      expect(ok.bill.charges.reduce((s, c) => s + c.amountInr, 0)).toBe(420000);
    }
    expect(parseBillCsv("field,value\nfoo,bar").ok).toBe(false);
    expect(parseBillCsv("").ok).toBe(false);
    expect(parseBillCsv("field,value\nperiod_start,2026-11-30\nperiod_end,2026-11-01").ok).toBe(false);
  });
});

describe("scope 2", () => {
  it("matches the illustrative table: 157,000 kWh × 0.7 = 109.9 tCO2e", () => {
    const r = calculateScope2(
      [
        { siteId: "a", siteName: "Plant A", kwh: 52000, monthsCovered: 1, monthsExpected: 1 },
        { siteId: "b", siteName: "Plant B", kwh: 38000, monthsCovered: 1, monthsExpected: 1 },
        { siteId: "c", siteName: "Plant C", kwh: 67000, monthsCovered: 1, monthsExpected: 1 },
      ],
      ILLUSTRATIVE_FACTOR,
    )!;
    expect(r.rows.map((x) => x.tonnes)).toEqual([36.4, 26.6, 46.9]);
    expect(r.totalKwh).toBe(157000);
    expect(r.totalTonnes).toBe(109.9);
    expect(r.rows.reduce((s, x) => s + (x.tonnes ?? 0), 0)).toBeCloseTo(r.totalTonnes, 9);
    expect(r.complete).toBe(true);
  });

  it("formula is kWh × kg/kWh ÷ 1000", () => {
    expect(emissionsTonnes(49800, 0.7)).toBeCloseTo(34.86, 9);
  });

  it("excludes missing sites instead of counting zero, and reports them", () => {
    const r = calculateScope2(
      [
        { siteId: "a", siteName: "Plant A", kwh: 52000, monthsCovered: 1, monthsExpected: 1 },
        { siteId: "d", siteName: "Plant D", kwh: null, monthsCovered: 0, monthsExpected: 1 },
      ],
      ILLUSTRATIVE_FACTOR,
    )!;
    expect(r.totalTonnes).toBe(36.4);
    expect(r.sitesWithData).toBe(1);
    expect(r.complete).toBe(false);
    expect(r.missing[0].siteName).toBe("Plant D");
  });

  it("returns null without a valid factor", () => {
    expect(calculateScope2([], null)).toBeNull();
    expect(calculateScope2([], { ...ILLUSTRATIVE_FACTOR, kgCo2ePerKwh: 0 })).toBeNull();
  });

  it("site figures always sum to the displayed total (rounded before summing)", () => {
    const factor = { ...ILLUSTRATIVE_FACTOR, kgCo2ePerKwh: 0.7163 };
    const r = calculateScope2(
      [12345, 67891, 23457].map((k, i) => ({ siteId: `${i}`, siteName: `S${i}`, kwh: k, monthsCovered: 1, monthsExpected: 1 })),
      factor,
    )!;
    const sum = Math.round(r.rows.reduce((s, x) => s + (x.tonnes ?? 0), 0) * 100) / 100;
    expect(sum).toBe(r.totalTonnes);
  });
});

describe("multi-site analytics", () => {
  const sites: Site[] = ["A", "B", "C"].map((n) => ({ id: n, businessId: "biz", name: `Plant ${n}`, address: "x", city: "y", state: "Uttar Pradesh", origin: "sample", createdAt: T }));
  const conns: Connection[] = sites.map((s) => ({ id: `c${s.id}`, siteId: s.id, utility: "PVVNL", maskedReference: "•••• 0000", referenceHash: s.id, connectionType: "HT", status: "active", origin: "sample", createdAt: T }));
  const data = {
    energyRecords: [rec("cA", "2026-10-01", "2026-10-31", 48150), rec("cA", "2026-11-01", "2026-11-30", 49800)],
    bills: [
      bill("cA", "2026-10-01", "2026-10-31", 48150, 390000),
      bill("cA", "2026-11-01", "2026-11-30", 52000, 420000),
      bill("cB", "2026-09-26", "2026-10-25", 39175, 319700),
      bill("cB", "2026-10-26", "2026-11-25", 38000, 310000),
      bill("cC", "2026-10-01", "2026-10-31", 59820, 482200),
      bill("cC", "2026-11-01", "2026-11-30", 67000, 540000),
    ],
  };

  it("reproduces the illustrative portfolio and totals reconcile to site rows", () => {
    const p = buildPortfolio(sites, conns, { kind: "month", month: "2026-11" }, data);
    const byName = Object.fromEntries(p.rows.map((r) => [r.site.name, r]));
    expect(byName["Plant A"].kwh).toBe(52000);
    expect(byName["Plant B"].kwh).toBe(38000);
    expect(byName["Plant C"].kwh).toBe(67000);
    expect(p.totals.kwh).toBe(157000);
    expect(p.totals.kwh).toBe(p.rows.reduce((s, r) => s + (r.kwh ?? 0), 0));
    expect(p.totals.costInr).toBe(1270000);
    expect(byName["Plant A"].mom!.pct.toFixed(0)).toBe("8");
    expect(byName["Plant B"].mom!.pct.toFixed(0)).toBe("-3");
    expect(byName["Plant C"].mom!.pct.toFixed(0)).toBe("12");
    expect(p.rows[0].site.name).toBe("Plant C"); // ranked by consumption
    expect(byName["Plant B"].offCycle).toBe(true);
  });

  it("prefers billed units, falls back to the meter record", () => {
    expect(connectionMonth("cA", "2026-11", data)!.basis).toBe("billed");
    expect(connectionMonth("cA", "2026-11", { ...data, bills: [] })!.basis).toBe("metered");
    expect(connectionMonth("cA", "2026-11", { ...data, bills: [] })!.kwh).toBe(49800);
    expect(connectionMonth("cA", "2026-08", data)).toBeNull();
  });

  it("shows missing sites and cost as missing, not zero", () => {
    const p = buildPortfolio(sites, conns, { kind: "month", month: "2026-09" }, data);
    expect(p.rows.every((r) => r.kwh == null)).toBe(true);
    expect(p.totals.sitesWithData).toBe(0);
    const items = attentionItems(p, "September 2026");
    expect(items.filter((i) => i.tone === "danger")).toHaveLength(3);
    const noBills = buildPortfolio(sites.slice(0, 1), conns, { kind: "month", month: "2026-11" }, { ...data, bills: [] });
    expect(noBills.rows[0].costInr).toBeNull();
    expect(noBills.totals.costSites).toBe(0);
  });

  it("range periods sum covered months and list missing ones", () => {
    const p = buildPortfolio(sites, conns, { kind: "range", months: ["2026-10", "2026-11"], label: "Oct–Nov" }, data);
    expect(p.totals.kwh).toBe(52000 + 48150 + 38000 + 39175 + 67000 + 59820);
    expect(p.rows.every((r) => r.mom == null)).toBe(true);
  });
});

describe("cost-first insights", () => {
  const sites: Site[] = ["A", "B", "C"].map((n) => ({ id: n, businessId: "biz", name: `Plant ${n}`, address: "x", city: "y", state: "Uttar Pradesh", origin: "sample", createdAt: T }));
  const conns: Connection[] = sites.map((s) => ({ id: `c${s.id}`, siteId: s.id, utility: "PVVNL", maskedReference: "•••• 0000", referenceHash: s.id, connectionType: "HT", status: "active", origin: "sample", createdAt: T }));
  const nov = "2026-11";
  const pair = (id: string, a: [number, number], b: [number, number]) => [bill(id, "2026-10-01", "2026-10-31", ...a), bill(id, "2026-11-01", "2026-11-30", ...b)];
  const bills = [...pair("cA", [48150, 390000], [52000, 420000]), ...pair("cB", [39175, 319700], [38000, 310000]), ...pair("cC", [59820, 482200], [67000, 540000])];
  const energyRecords = [rec("cA", "2026-11-01", "2026-11-30", 49800)];

  it("expected bill rescales only the charges that move with units", () => {
    const e = expectedBill({ ...bill("cA", "2026-11-01", "2026-11-30", 52000, 420000), charges: illustrativeCharges(52000, 420000) }, 49800)!;
    expect(e.variableInr).toBe(374200);
    expect(e.extraInr).toBe(15832); // 374,200 × 2,200 ÷ 52,000
    expect(e.expectedInr).toBe(404168);
    expect(e.basis).toBe("charge_lines");
  });

  it("falls back to the average rate without charge lines, and needs an amount", () => {
    const e = expectedBill(bill("cA", "2026-11-01", "2026-11-30", 52000, 420000), 49800)!;
    expect(e.extraInr).toBe(17769);
    expect(e.basis).toBe("average_rate");
    expect(expectedBill(bill("cA", "2026-11-01", "2026-11-30", 52000), 49800)).toBeNull();
  });

  it("only counts bills that have a meter record", () => {
    const h = billHeadline(billChecks(conns, bills, energyRecords, nov));
    expect(h.bills).toBe(3);
    expect(h.checked).toHaveLength(1);
    expect(h.over[0].connection.id).toBe("cA");
  });

  it("ranks by cost increase, not by size", () => {
    const data = { bills: [...pair("cA", [48150, 390000], [60000, 490000]), ...bills.slice(2)], energyRecords: [] };
    const rows = buildPortfolio(sites, conns, { kind: "month", month: nov }, data).rows;
    expect(rows[0].site.name).toBe("Plant C"); // biggest consumer
    expect(rankByCostChange(rows).map((r) => r.site.name)).toEqual(["Plant A", "Plant C", "Plant B"]);
  });

  it("totals cost change only when every site can be compared", () => {
    const p = (b: BillRecord[]) => buildPortfolio(sites, conns, { kind: "month", month: nov }, { bills: b, energyRecords: [] }).rows;
    expect(totalCostChange(p(bills))!.inr).toBe(78100);
    expect(totalCostChange(p(bills.slice(1)))).toBeNull();
  });

  it("emissions change compares like with like, or not at all", () => {
    const e = emissionsChange(sites, conns, nov, { bills, energyRecords }, ILLUSTRATIVE_FACTOR);
    expect(e.comparable && e.delta.toFixed(1)).toBe("6.9");
    expect(e.comparable && e.topSite!.name).toBe("Plant C");
    expect(emissionsChange(sites, conns, nov, { bills: bills.slice(1), energyRecords: [] }, ILLUSTRATIVE_FACTOR).comparable).toBe(false);
  });
});

describe("transaction idempotency", () => {
  const input: TransactionInput = {
    connectionId: "c1",
    businessId: "b1",
    siteId: "s1",
    purpose: "Prepare your Energy Readiness Pack and energy profile.",
    purposeCode: "energy_readiness_pack",
    periodStart: "2026-06-01",
    periodEnd: "2026-11-30",
    credentialTypes: ["consumer_energy_passport", "consumer_meter_digest"],
    consentId: "consent1",
    consentAt: T,
    verified: true,
    simulated: true,
  };

  it("creates exactly one transaction per connection + period + purpose", () => {
    const first = createOrGetTransaction([], input, T);
    expect(first.created).toBe(true);
    const retry = createOrGetTransaction([first.transaction!], { ...input, consentId: "consent2" }, "2026-12-02T00:00:00.000Z");
    expect(retry.created).toBe(false);
    expect(retry.transaction!.id).toBe(first.transaction!.id);
  });

  it("a different period or connection is a new transaction", () => {
    const first = createOrGetTransaction([], input, T).transaction!;
    expect(createOrGetTransaction([first], { ...input, periodStart: "2026-12-01", periodEnd: "2026-12-31" }, T).created).toBe(true);
    expect(createOrGetTransaction([first], { ...input, connectionId: "c2" }, T).created).toBe(true);
  });

  it("never records a transaction for an unverified or unconsented exchange", () => {
    expect(createOrGetTransaction([], { ...input, verified: false }, T).transaction).toBeNull();
    expect(createOrGetTransaction([], { ...input, consentId: "" }, T).transaction).toBeNull();
  });

  it("idempotency key is deterministic", () => {
    expect(idempotencyKey(input)).toBe("c1|2026-06-01|2026-11-30|energy_readiness_pack");
  });
});
