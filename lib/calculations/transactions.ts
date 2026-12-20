import type { CredentialType, EnergyTransaction } from "@/lib/types";
import { hashString } from "@/lib/utils/ids";

/**
 * Counting rule: one transaction = one successful, customer-authorised exchange
 * for one connection, one defined period and one purpose, producing a verified
 * Energy Readiness Pack and receipt. Retries, duplicates, failed exchanges,
 * sign-ups and API calls never create a new transaction.
 */
export function idempotencyKey(input: { connectionId: string; periodStart: string; periodEnd: string; purposeCode: string }): string {
  return [input.connectionId, input.periodStart, input.periodEnd, input.purposeCode].join("|");
}

/** Stable, human-readable id derived from the idempotency key. */
export function transactionIdFor(key: string): string {
  return `TXN-${hashString(key).toUpperCase().padStart(7, "0")}`;
}

export type TransactionInput = {
  connectionId: string;
  businessId: string;
  siteId: string;
  purpose: string;
  purposeCode: string;
  periodStart: string;
  periodEnd: string;
  credentialTypes: CredentialType[];
  consentId: string;
  consentAt: string;
  verified: boolean;
  simulated: boolean;
};

export function createOrGetTransaction(
  existing: EnergyTransaction[],
  input: TransactionInput,
  nowIso: string,
): { transaction: EnergyTransaction | null; created: boolean; reason?: string } {
  if (!input.verified) return { transaction: null, created: false, reason: "Credential not verified — no transaction recorded." };
  if (!input.consentId) return { transaction: null, created: false, reason: "No consent recorded — no transaction recorded." };
  const key = idempotencyKey(input);
  const found = existing.find((t) => t.idempotencyKey === key && t.status === "completed");
  if (found) return { transaction: found, created: false };
  const transaction: EnergyTransaction = {
    id: transactionIdFor(key),
    connectionId: input.connectionId,
    businessId: input.businessId,
    siteId: input.siteId,
    purpose: input.purpose,
    periodStart: input.periodStart,
    periodEnd: input.periodEnd,
    credentialTypes: input.credentialTypes,
    consentId: input.consentId,
    consentAt: input.consentAt,
    verificationStatus: "verified",
    status: "completed",
    simulated: input.simulated,
    createdAt: nowIso,
    completedAt: nowIso,
    idempotencyKey: key,
  };
  return { transaction, created: true };
}
