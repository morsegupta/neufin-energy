/**
 * Shared domain model. The same records power the golden flow, the Energy
 * Readiness Pack and all three feature areas. Provenance lives on the record
 * (`source`, `verificationStatus`, `simulated`), never on the screen.
 */

export type DataSource = "ies_verified" | "customer_uploaded" | "illustrative_demo";

export type VerificationStatus = "verified" | "unverified" | "failed" | "pending";

export type BusinessType = "Manufacturing" | "Commercial" | "Services" | "Other";

export type ConnectionType = "LT" | "HT" | "Other" | "Unknown";

export type Business = {
  id: string;
  name: string;
  businessType: BusinessType;
  contactName: string;
  /** Kept on-device for the demo only. Never sent to analytics. */
  workEmail: string;
  phone?: string;
  createdAt: string;
};

export type Site = {
  id: string;
  businessId: string;
  name: string;
  address: string;
  city: string;
  state: string;
  siteType?: string;
  /** Seeded sample sites are illustrative; user-entered sites are customer-entered. */
  origin: "customer_entered" | "sample";
  archived?: boolean;
  createdAt: string;
};

export type Connection = {
  id: string;
  siteId: string;
  utility: string;
  /** Display form, e.g. "•••• 0098". The full reference is not persisted. */
  maskedReference: string;
  /** Salted hash of the normalised reference, used for duplicate and mismatch checks. */
  referenceHash: string;
  connectionType: ConnectionType;
  sanctionedLoad?: { value: number; unit: "kW" | "kVA" };
  status: "active" | "pending" | "unsupported" | "disconnected";
  origin: "customer_entered" | "sample";
  createdAt: string;
};

export type CredentialType = "consumer_energy_passport" | "consumer_meter_digest";

export type MonthlyReading = {
  periodStart: string; // ISO date (inclusive)
  periodEnd: string; // ISO date (inclusive)
  consumptionKwh: number;
};

export type Credential = {
  id: string;
  connectionId: string;
  credentialType: CredentialType;
  issuer: string;
  issuerId: string;
  subjectReferenceHash: string;
  periodStart?: string;
  periodEnd?: string;
  consumptionKwh?: number;
  monthlyReadings?: MonthlyReading[];
  issuedAt: string;
  expiresAt: string;
  signature: string;
  verificationStatus: VerificationStatus;
  simulated: boolean;
  retrievedAt: string;
};

export type ConsentRecord = {
  id: string;
  connectionId: string;
  purpose: string;
  recipient: string;
  dataCategories: string[];
  periodStart: string;
  periodEnd: string;
  decision: "granted" | "declined" | "revoked";
  createdAt: string;
  revokedAt?: string;
};

export type EnergyRecord = {
  id: string;
  connectionId: string;
  periodStart: string;
  periodEnd: string;
  consumptionKwh: number;
  unit: "kWh";
  source: DataSource;
  verificationStatus: VerificationStatus;
  simulated: boolean;
  /** Where the value came from, for display: a credential id or an upload. */
  originRef?: string;
  createdAt: string;
};

export type EnergyTransaction = {
  id: string;
  connectionId: string;
  businessId: string;
  siteId: string;
  purpose: string;
  periodStart: string;
  periodEnd: string;
  credentialTypes: CredentialType[];
  consentId: string;
  consentAt: string;
  verificationStatus: VerificationStatus;
  status: "completed" | "failed" | "pending";
  simulated: boolean;
  createdAt: string;
  completedAt: string;
  idempotencyKey: string;
};

export type ChargeLine = { label: string; amountInr: number };

export type BillRecord = {
  id: string;
  connectionId: string;
  periodStart: string;
  periodEnd: string;
  /** Undefined when the bill did not state billed units (an exception case). */
  billedUnitsKwh?: number;
  amountInr?: number;
  charges?: ChargeLine[];
  source: DataSource;
  fileName?: string;
  label?: string;
  createdAt: string;
};

export type EmissionsFactor = {
  id: string;
  geography: string;
  reportingYear: number;
  kgCo2ePerKwh: number;
  sourceName: string;
  sourceUrl?: string;
  isIllustrative: boolean;
};

export type ActivityItem = {
  id: string;
  kind:
    | "business_created"
    | "site_created"
    | "connection_added"
    | "consent_granted"
    | "consent_declined"
    | "consent_revoked"
    | "verification_failed"
    | "transaction_completed"
    | "bill_added"
    | "manual_upload"
    | "report_generated"
    | "sample_loaded";
  title: string;
  detail?: string;
  href?: string;
  createdAt: string;
};

/** A consumption figure resolved for one site and one period, with its provenance. */
export type ResolvedConsumption = {
  kwh: number;
  basis: "billed" | "metered";
  source: DataSource;
  verificationStatus: VerificationStatus;
  simulated: boolean;
  periodStart: string;
  periodEnd: string;
  /** True when the underlying billing/meter period is not the calendar month. */
  offCycle: boolean;
};
