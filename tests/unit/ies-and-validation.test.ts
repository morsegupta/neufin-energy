import { describe, expect, it } from "vitest";
import { sanitizeProps } from "@/lib/analytics";
import { MockIESProvider, type MockScenario } from "@/lib/ies/mock-provider";
import type { ConnectionContext } from "@/lib/ies/types";
import { hashReference, maskReference, validateBusiness, validateConnection } from "@/lib/validation";

const conn: ConnectionContext = {
  connectionId: "conn_1",
  utility: "PVVNL",
  referenceHash: hashReference("DEMO 4471 0098"),
  maskedReference: maskReference("DEMO 4471 0098"),
  seed: "primary",
};

function provider(s: Partial<MockScenario> = {}) {
  const scenario: MockScenario = { authority: "success", retrieval: "success", verification: "valid", ...s };
  return new MockIESProvider(() => scenario, 0, () => new Date("2026-12-20T10:00:00Z"));
}

describe("mock IES provider", () => {
  it("returns simulated credentials with the documented sample record", async () => {
    const p = provider();
    const digest = await p.retrieveCredential(conn, "consumer_meter_digest");
    expect(digest.success).toBe(true);
    expect(digest.simulated).toBe(true);
    expect(digest.monthlyReadings!.at(-1)!.consumptionKwh).toBe(49800);
    expect(digest.periodStart).toBe("2026-06-01");
    expect(digest.periodEnd).toBe("2026-11-30");
    const v = await p.verifyCredential(digest, { expectedReferenceHash: conn.referenceHash });
    expect(v).toMatchObject({ success: true, status: "verified", simulated: true });
  });

  it("is deterministic", async () => {
    const a = await provider().retrieveCredential(conn, "consumer_meter_digest");
    const b = await provider().retrieveCredential(conn, "consumer_meter_digest");
    expect(a.credentialId).toBe(b.credentialId);
    expect(a.monthlyReadings).toEqual(b.monthlyReadings);
  });

  it.each([
    ["invalid_signature", "INVALID_SIGNATURE"],
    ["unknown_issuer", "UNKNOWN_ISSUER"],
    ["expired", "EXPIRED"],
    ["connection_mismatch", "CONNECTION_MISMATCH"],
    ["missing_data", "MISSING_DATA"],
  ] as const)("never verifies a credential with %s", async (scenario, code) => {
    const p = provider({ verification: scenario });
    const cred = await p.retrieveCredential(conn, "consumer_meter_digest");
    const v = await p.verifyCredential(cred, { expectedReferenceHash: conn.referenceHash });
    expect(v.success).toBe(false);
    expect(v.status).toBe("failed");
    expect(v.reason).toBe(code);
    expect(v.simulated).toBe(true);
  });

  it("detects a credential issued for another connection even when the scenario is valid", async () => {
    const p = provider();
    const cred = await p.retrieveCredential(conn, "consumer_energy_passport");
    const v = await p.verifyCredential(cred, { expectedReferenceHash: hashReference("OTHER 1234") });
    expect(v.reason).toBe("CONNECTION_MISMATCH");
  });

  it("detects tampering after issue", async () => {
    const p = provider();
    const cred = await p.retrieveCredential(conn, "consumer_meter_digest");
    const v = await p.verifyCredential({ ...cred, consumptionKwh: 1 }, { expectedReferenceHash: conn.referenceHash });
    expect(v.reason).toBe("INVALID_SIGNATURE");
  });

  it("transient failures succeed on retry", async () => {
    const p = provider({ retrieval: "network_error", verification: "service_unavailable" });
    const first = await p.retrieveCredential(conn, "consumer_meter_digest");
    expect(first).toMatchObject({ success: false, errorCode: "NETWORK_ERROR", retryable: true });
    const second = await p.retrieveCredential(conn, "consumer_meter_digest");
    expect(second.success).toBe(true);
    const v1 = await p.verifyCredential(second, { expectedReferenceHash: conn.referenceHash });
    expect(v1.reason).toBe("SERVICE_UNAVAILABLE");
    const v2 = await p.verifyCredential(second, { expectedReferenceHash: conn.referenceHash });
    expect(v2.status).toBe("verified");
  });

  it("handles unavailable, expired and unsupported-utility retrievals", async () => {
    expect((await provider({ retrieval: "unavailable" }).retrieveCredential(conn, "consumer_meter_digest")).errorCode).toBe("CREDENTIAL_UNAVAILABLE");
    expect((await provider({ retrieval: "expired" }).retrieveCredential(conn, "consumer_meter_digest")).errorCode).toBe("EXPIRED_CREDENTIAL");
    const other = { ...conn, utility: "NPCL" };
    expect((await provider().retrieveCredential(other, "consumer_meter_digest")).errorCode).toBe("UNSUPPORTED_UTILITY");
    expect((await provider().checkAuthority(other)).reasonCode).toBe("UNSUPPORTED_UTILITY");
  });

  it("authority check has success and failure outcomes", async () => {
    expect((await provider().checkAuthority(conn)).success).toBe(true);
    expect((await provider({ authority: "not_authorised" }).checkAuthority(conn)).reasonCode).toBe("NOT_AUTHORISED");
  });
});

describe("validation and privacy", () => {
  it("requires business fields and validates email and phone", () => {
    const e = validateBusiness({ name: "", businessType: "", contactName: "", workEmail: "bad", phone: "123" });
    expect(Object.keys(e).sort()).toEqual(["businessType", "contactName", "name", "phone", "workEmail"]);
    expect(validateBusiness({ name: "Acme", businessType: "Manufacturing", contactName: "Asha", workEmail: "a@acme.example", phone: "" })).toEqual({});
  });

  it("masks references and detects duplicates regardless of spacing", () => {
    expect(maskReference("DEMO 4471 0098")).toBe("•••• 0098");
    expect(hashReference("demo-4471-0098")).toBe(hashReference("DEMO 4471 0098"));
    const draft = { utility: "PVVNL", reference: "demo44710098", connectionType: "HT", siteId: "s1", sanctionedLoad: "", sanctionedLoadUnit: "kVA" as const };
    const e = validateConnection(draft, { existingHashes: [hashReference("DEMO 4471 0098")], utilities: ["PVVNL"] });
    expect(e.reference).toMatch(/already added/);
  });

  it("analytics drops personal and unknown properties", () => {
    const out = sanitizeProps({ connection_id: "conn_1", email: "a@b.com", contact_name: "Asha", utility: "PVVNL", result: "a@b.com", simulated: true });
    expect(out).toEqual({ connection_id: "conn_1", utility: "PVVNL", simulated: true });
  });
});
