import type { CredentialType, MonthlyReading } from "@/lib/types";

export type { CredentialType };

/**
 * What the provider needs to know about a connection. The UI passes this in so
 * the provider never reaches into app state. The full consumer number is not
 * included — only its salted hash and masked display form.
 */
export type ConnectionContext = {
  connectionId: string;
  utility: string;
  referenceHash: string;
  maskedReference: string;
  /** "primary" makes the mock return the documented sample record (49,800 kWh for Nov 2026). */
  seed?: "primary" | string;
};

export type AuthorityResult = {
  success: boolean;
  simulated: boolean;
  reasonCode?: "NOT_AUTHORISED" | "UNSUPPORTED_UTILITY";
  message?: string;
};

export type RetrievalErrorCode =
  | "CREDENTIAL_UNAVAILABLE"
  | "UNSUPPORTED_UTILITY"
  | "EXPIRED_CREDENTIAL"
  | "NETWORK_ERROR";

export type CredentialResult = {
  success: boolean;
  simulated: boolean;
  credentialId?: string;
  credentialType?: CredentialType;
  issuer?: string;
  issuerId?: string;
  /** Masked display form only. */
  connectionReference?: string;
  subjectReferenceHash?: string;
  periodStart?: string;
  periodEnd?: string;
  consumptionKwh?: number;
  monthlyReadings?: MonthlyReading[];
  issuedAt?: string;
  expiresAt?: string;
  signature?: string;
  errorCode?: RetrievalErrorCode;
  message?: string;
  retryable?: boolean;
};

export type VerificationFailureCode =
  | "INVALID_SIGNATURE"
  | "UNKNOWN_ISSUER"
  | "EXPIRED"
  | "CONNECTION_MISMATCH"
  | "MISSING_DATA"
  | "SERVICE_UNAVAILABLE";

export type VerificationResult = {
  success: boolean;
  simulated: boolean;
  status: "verified" | "failed";
  reason?: VerificationFailureCode;
  message?: string;
  retryable?: boolean;
};

/**
 * Integration boundary. Screens call this interface only. A real provider can
 * implement it once Neufin has approved IES documentation, credentials,
 * sandbox access and permission to integrate.
 *
 * Deviation from the build spec: methods take a ConnectionContext rather than
 * a bare connectionId, and verification receives the expected connection so a
 * mismatched credential can be detected without the provider reading app state.
 */
export interface IESProvider {
  readonly name: string;
  readonly simulated: boolean;
  checkAuthority(connection: ConnectionContext): Promise<AuthorityResult>;
  retrieveCredential(connection: ConnectionContext, credentialType: CredentialType): Promise<CredentialResult>;
  verifyCredential(
    credential: CredentialResult,
    context: { expectedReferenceHash: string; now?: Date },
  ): Promise<VerificationResult>;
}
