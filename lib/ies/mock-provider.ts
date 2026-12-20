/**
 * MockIESProvider — a deterministic stand-in for the India Energy Stack
 * credential journey. It does NOT contact any utility, DigiLocker or IES
 * service. Every response carries `simulated: true`.
 *
 * Outcomes are chosen by a demo scenario (set from the UI's "Demo outcome"
 * control), so testers can reproduce each success and failure path.
 * Transient failures (network, verification service) fail on the first attempt
 * and succeed on retry, to demonstrate retry without losing data.
 */
import { DEMO_MONTHS, EXCHANGE_PERIOD, PRIMARY_DIGEST_KWH, isDemoEnabledUtility, monthBounds } from "@/lib/data/fixtures";
import { hashString, longHash } from "@/lib/utils/ids";
import type {
  AuthorityResult,
  ConnectionContext,
  CredentialResult,
  CredentialType,
  IESProvider,
  VerificationFailureCode,
  VerificationResult,
} from "./types";

export type AuthorityScenario = "success" | "not_authorised";
export type RetrievalScenario = "success" | "unavailable" | "expired" | "network_error";
export type VerificationScenario =
  | "valid"
  | "invalid_signature"
  | "unknown_issuer"
  | "expired"
  | "connection_mismatch"
  | "missing_data"
  | "service_unavailable";

export type MockScenario = {
  authority: AuthorityScenario;
  retrieval: RetrievalScenario;
  verification: VerificationScenario;
};

export const DEFAULT_SCENARIO: MockScenario = { authority: "success", retrieval: "success", verification: "valid" };

export const TRUSTED_ISSUERS: Record<string, string> = {
  "did:demo:pvvnl": "PVVNL (simulated issuer)",
};

const DEMO_SIGNING_KEY = "neufin-demo-only-not-a-secret";
const DAY = 24 * 60 * 60 * 1000;

type SignedFields = Pick<
  CredentialResult,
  "credentialId" | "credentialType" | "issuerId" | "subjectReferenceHash" | "periodStart" | "periodEnd" | "consumptionKwh" | "monthlyReadings" | "expiresAt"
>;

export function signCredential(c: SignedFields): string {
  const canonical = JSON.stringify([
    c.credentialId,
    c.credentialType,
    c.issuerId,
    c.subjectReferenceHash,
    c.periodStart ?? null,
    c.periodEnd ?? null,
    c.consumptionKwh ?? null,
    (c.monthlyReadings ?? []).map((r) => [r.periodStart, r.periodEnd, r.consumptionKwh]),
    c.expiresAt,
  ]);
  return `demo-sig:${longHash(`${canonical}|${DEMO_SIGNING_KEY}`)}`;
}

/** Deterministic monthly kWh for non-primary connections, seeded by the reference hash. */
export function derivedDigest(referenceHash: string): number[] {
  const seed = parseInt(hashString(referenceHash), 36);
  const base = 28000 + (seed % 26000);
  const steps = [0, 0.035, 0.07, 0.05, 0.095, 0.12];
  return steps.map((s, i) => Math.round((base * (1 + s) + ((seed >> i) % 7) * 100) / 50) * 50);
}

function digestReadings(connection: ConnectionContext) {
  const values = connection.seed === "primary" ? [...PRIMARY_DIGEST_KWH] : derivedDigest(connection.referenceHash);
  return DEMO_MONTHS.map((m, i) => {
    const b = monthBounds(m);
    return { periodStart: b.start, periodEnd: b.end, consumptionKwh: values[i] };
  });
}

const sleep = (ms: number) => (ms > 0 ? new Promise((r) => setTimeout(r, ms)) : Promise.resolve());

export class MockIESProvider implements IESProvider {
  readonly name = "Mock IES provider (demo)";
  readonly simulated = true;
  private attempts = new Map<string, number>();

  constructor(
    private readonly getScenario: () => MockScenario = () => DEFAULT_SCENARIO,
    private readonly latencyMs = 0,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  /** Test helper: forget transient-failure attempt counts. */
  resetAttempts() {
    this.attempts.clear();
  }

  private bump(key: string): number {
    const n = (this.attempts.get(key) ?? 0) + 1;
    this.attempts.set(key, n);
    return n;
  }

  async checkAuthority(connection: ConnectionContext): Promise<AuthorityResult> {
    await sleep(this.latencyMs);
    if (!isDemoEnabledUtility(connection.utility)) {
      return {
        success: false,
        simulated: true,
        reasonCode: "UNSUPPORTED_UTILITY",
        message: "This utility isn't enabled in the demo, so authority can't be checked here.",
      };
    }
    if (this.getScenario().authority === "not_authorised") {
      return {
        success: false,
        simulated: true,
        reasonCode: "NOT_AUTHORISED",
        message:
          "We couldn't confirm that you're authorised for this connection. The account holder's credential or a letter of authority would be needed.",
      };
    }
    return { success: true, simulated: true, message: "Demo authority check passed. No utility was contacted." };
  }

  async retrieveCredential(connection: ConnectionContext, credentialType: CredentialType): Promise<CredentialResult> {
    await sleep(this.latencyMs);
    const scenario = this.getScenario().retrieval;

    if (!isDemoEnabledUtility(connection.utility)) {
      return {
        success: false,
        simulated: true,
        errorCode: "UNSUPPORTED_UTILITY",
        message: "Credentials for this utility aren't available in the demo.",
        retryable: false,
      };
    }
    if (scenario === "network_error") {
      const n = this.bump(`retrieve:${connection.connectionId}`);
      if (n === 1) {
        return {
          success: false,
          simulated: true,
          errorCode: "NETWORK_ERROR",
          message: "The connection to the credential service dropped. Nothing was lost — try again.",
          retryable: true,
        };
      }
    }
    if (scenario === "unavailable" && credentialType === "consumer_meter_digest") {
      return {
        success: false,
        simulated: true,
        errorCode: "CREDENTIAL_UNAVAILABLE",
        message: "No Consumer Meter Digest is available for this connection yet.",
        retryable: false,
      };
    }
    if (scenario === "expired" && credentialType === "consumer_meter_digest") {
      return {
        success: false,
        simulated: true,
        errorCode: "EXPIRED_CREDENTIAL",
        message: "The only Consumer Meter Digest available has expired. It needs to be refreshed at the source before it can be shared.",
        retryable: false,
      };
    }

    const now = this.clock();
    const credentialId = `cred_${credentialType === "consumer_energy_passport" ? "cep" : "cmd"}_${hashString(`${connection.connectionId}|${credentialType}`)}`;
    const base: SignedFields = {
      credentialId,
      credentialType,
      issuerId: "did:demo:pvvnl",
      subjectReferenceHash: connection.referenceHash,
      expiresAt: new Date(now.getTime() + 90 * DAY).toISOString(),
    };
    if (credentialType === "consumer_meter_digest") {
      const readings = digestReadings(connection);
      base.monthlyReadings = readings;
      base.periodStart = EXCHANGE_PERIOD.start;
      base.periodEnd = EXCHANGE_PERIOD.end;
      base.consumptionKwh = readings.reduce((s, r) => s + r.consumptionKwh, 0);
    }
    return {
      success: true,
      simulated: true,
      ...base,
      issuer: TRUSTED_ISSUERS["did:demo:pvvnl"],
      connectionReference: connection.maskedReference,
      issuedAt: new Date(now.getTime() - 2 * DAY).toISOString(),
      signature: signCredential(base),
    };
  }

  async verifyCredential(
    credential: CredentialResult,
    context: { expectedReferenceHash: string; now?: Date },
  ): Promise<VerificationResult> {
    await sleep(this.latencyMs);
    const scenario = this.getScenario().verification;

    if (scenario === "service_unavailable") {
      const n = this.bump(`verify:${context.expectedReferenceHash}`);
      if (n === 1) {
        return {
          success: false,
          simulated: true,
          status: "failed",
          reason: "SERVICE_UNAVAILABLE",
          message: "The verification service didn't respond. Your consent and credential are saved — try again.",
          retryable: true,
        };
      }
    }

    const presented = applyDemoDefect(credential, scenario, this.clock());
    return verifyPresentedCredential(presented, context.expectedReferenceHash, context.now ?? this.clock());
  }
}

/**
 * Simulates a defective credential being presented. Defects other than a bad
 * signature are re-signed, so exactly one check fails.
 */
export function applyDemoDefect(c: CredentialResult, scenario: VerificationScenario, now: Date): CredentialResult {
  const resign = (x: CredentialResult): CredentialResult => ({ ...x, signature: signCredential(x) });
  switch (scenario) {
    case "invalid_signature":
      return { ...c, consumptionKwh: (c.consumptionKwh ?? 0) + 1000, subjectReferenceHash: c.subjectReferenceHash };
    case "unknown_issuer":
      return resign({ ...c, issuerId: "did:demo:unrecognised-issuer", issuer: "Unrecognised issuer" });
    case "expired":
      return resign({ ...c, expiresAt: new Date(now.getTime() - DAY).toISOString() });
    case "connection_mismatch":
      return resign({ ...c, subjectReferenceHash: longHash("ANOTHER-CONNECTION-0000") });
    case "missing_data":
      return c.credentialType === "consumer_meter_digest"
        ? resign({ ...c, monthlyReadings: undefined, consumptionKwh: undefined, periodStart: undefined, periodEnd: undefined })
        : resign({ ...c, subjectReferenceHash: undefined });
    default:
      return c;
  }
}

const FAILURE_MESSAGES: Record<VerificationFailureCode, string> = {
  INVALID_SIGNATURE: "The credential's signature doesn't match its contents, so it may have been altered.",
  UNKNOWN_ISSUER: "The credential was issued by an issuer we don't recognise.",
  EXPIRED: "The credential has expired.",
  CONNECTION_MISMATCH: "The credential was issued for a different electricity connection.",
  MISSING_DATA: "The credential is missing data needed for your Energy Readiness Pack.",
  SERVICE_UNAVAILABLE: "The verification service didn't respond.",
};

/** The actual checks. Never returns "verified" if any check fails. */
export function verifyPresentedCredential(c: CredentialResult, expectedReferenceHash: string, now: Date): VerificationResult {
  const fail = (reason: VerificationFailureCode): VerificationResult => ({
    success: false,
    simulated: true,
    status: "failed",
    reason,
    message: FAILURE_MESSAGES[reason],
    retryable: false,
  });
  if (!c.success || !c.credentialId) return fail("MISSING_DATA");
  if (!c.signature || c.signature !== signCredential(c)) return fail("INVALID_SIGNATURE");
  if (!c.issuerId || !TRUSTED_ISSUERS[c.issuerId]) return fail("UNKNOWN_ISSUER");
  if (!c.expiresAt || new Date(c.expiresAt).getTime() <= now.getTime()) return fail("EXPIRED");
  if (!c.subjectReferenceHash) return fail("MISSING_DATA");
  if (c.subjectReferenceHash !== expectedReferenceHash) return fail("CONNECTION_MISMATCH");
  if (c.credentialType === "consumer_meter_digest") {
    if (!c.periodStart || !c.periodEnd || !c.monthlyReadings?.length || c.consumptionKwh == null) return fail("MISSING_DATA");
  }
  return { success: true, simulated: true, status: "verified", message: "Signature, issuer, validity and connection match all passed (simulated)." };
}

export { FAILURE_MESSAGES };
