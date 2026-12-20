"use client";

/**
 * Demo repository: one typed data universe persisted in this browser's
 * localStorage. Business logic lives in lib/calculations and lib/ies; this
 * module orchestrates it and records provenance on every record it writes.
 */
import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { addSink, track, type TrackedEvent } from "@/lib/analytics";
import { createOrGetTransaction } from "@/lib/calculations/transactions";
import { findDuplicateBill } from "@/lib/calculations/reconciliation";
import {
  EXCHANGE_PERIOD,
  EXCHANGE_PURPOSE,
  EXCHANGE_PURPOSE_CODE,
  PRIMARY_SAMPLE_BILLS,
  RECIPIENT,
  SAMPLE_BUSINESS,
  SAMPLE_CONNECTION,
  SAMPLE_SITE,
  SAMPLE_SITES,
  isDemoEnabledUtility,
  monthBounds,
  seedBill,
  utilityLabel,
} from "@/lib/data/fixtures";
import { getIESProvider, resetIESProvider, setScenarioSource } from "@/lib/ies/provider";
import { DEFAULT_SCENARIO, type MockScenario } from "@/lib/ies/mock-provider";
import type { ConnectionContext, CredentialResult } from "@/lib/ies/types";
import type {
  ActivityItem,
  BillRecord,
  Business,
  BusinessType,
  Connection,
  ConnectionType,
  ConsentRecord,
  Credential,
  CredentialType,
  EnergyRecord,
  EnergyTransaction,
  Site,
} from "@/lib/types";
import { formatPeriod } from "@/lib/utils/format";
import { uid } from "@/lib/utils/ids";
import {
  hashReference,
  maskReference,
  type BusinessDraft,
  type ConnectionDraft,
  type SiteDraft,
} from "@/lib/validation";

export type StepError = { code: string; message: string; retryable: boolean };

export type ExchangeState = {
  connectionId: string | null;
  mode: "onboarding" | "additional";
  authority: "idle" | "verified" | "failed";
  authorityError?: StepError;
  retrieval: "idle" | "success" | "failed";
  retrievalError?: StepError;
  credentialIds: string[];
  consentId: string | null;
  consentDecision: "granted" | "declined" | null;
  verification: "idle" | "verified" | "failed";
  verificationError?: StepError;
  transactionId: string | null;
};

export type OnboardingState = {
  businessDraft: BusinessDraft;
  siteDraft: SiteDraft;
  connectionDraft: ConnectionDraft;
  businessId: string | null;
  siteId: string | null;
  primaryConnectionId: string | null;
  completed: boolean;
  completedVia: "verified" | "manual" | null;
};

type Data = {
  schemaVersion: 1;
  demoUserId: string;
  startedAt: string | null;
  businesses: Business[];
  sites: Site[];
  connections: Connection[];
  credentials: Credential[];
  consents: ConsentRecord[];
  energyRecords: EnergyRecord[];
  transactions: EnergyTransaction[];
  bills: BillRecord[];
  activity: ActivityItem[];
  events: TrackedEvent[];
  onboarding: OnboardingState;
  exchange: ExchangeState;
  scenario: MockScenario;
  prefs: { costInLakh: boolean };
  siteFilter: string;
  samplePortfolioLoaded: boolean;
};

export type BillInput = Omit<BillRecord, "id" | "createdAt">;

type Actions = {
  startOnboarding: (opts?: { sample?: boolean }) => void;
  updateBusinessDraft: (patch: Partial<BusinessDraft>) => void;
  updateSiteDraft: (patch: Partial<SiteDraft>) => void;
  updateConnectionDraft: (patch: Partial<ConnectionDraft>) => void;
  fillSample: (step: "business" | "site" | "connection") => void;
  saveBusiness: () => string;
  saveSite: () => string;
  saveConnection: () => string;
  addSite: (draft: SiteDraft) => string;
  addConnection: (draft: ConnectionDraft) => string;
  startExchange: (connectionId: string) => void;
  setScenario: (patch: Partial<MockScenario>) => void;
  runAuthorityCheck: () => Promise<boolean>;
  retrieveCredentials: () => Promise<boolean>;
  submitConsent: (decision: "granted" | "declined") => void;
  verifyCredentials: () => Promise<boolean>;
  generatePack: () => { transactionId: string; created: boolean } | { error: string };
  submitManualRecord: (input: { periodStart: string; periodEnd: string; kwh: number; fileName?: string }) => void;
  revokeConsent: (consentId: string) => void;
  addBill: (input: BillInput, opts?: { allowDuplicate?: boolean }) => { bill?: BillRecord; duplicateOf?: BillRecord };
  updateBill: (billId: string, patch: Partial<Pick<BillRecord, "billedUnitsKwh" | "amountInr">>) => void;
  removeBill: (billId: string) => void;
  loadSamplePortfolio: () => void;
  logReport: (reportType: string, period: string, detail?: string) => void;
  logFeatureView: (feature: string) => void;
  setSiteFilter: (siteId: string) => void;
  setPref: (patch: Partial<Data["prefs"]>) => void;
  resetDemo: () => void;
};

export type AppState = Data & Actions;

const emptyBusinessDraft = (): BusinessDraft => ({ name: "", businessType: "", contactName: "", workEmail: "", phone: "" });
const emptySiteDraft = (): SiteDraft => ({ name: "", address: "", city: "", state: "", siteType: "" });
const emptyConnectionDraft = (): ConnectionDraft => ({ utility: "", reference: "", connectionType: "", siteId: "", sanctionedLoad: "", sanctionedLoadUnit: "kVA" });

export const emptyExchange = (connectionId: string | null = null, mode: ExchangeState["mode"] = "onboarding"): ExchangeState => ({
  connectionId,
  mode,
  authority: "idle",
  retrieval: "idle",
  credentialIds: [],
  consentId: null,
  consentDecision: null,
  verification: "idle",
  transactionId: null,
});

const initialData = (): Data => ({
  schemaVersion: 1,
  demoUserId: uid("demo"),
  startedAt: null,
  businesses: [],
  sites: [],
  connections: [],
  credentials: [],
  consents: [],
  energyRecords: [],
  transactions: [],
  bills: [],
  activity: [],
  events: [],
  onboarding: {
    businessDraft: emptyBusinessDraft(),
    siteDraft: emptySiteDraft(),
    connectionDraft: emptyConnectionDraft(),
    businessId: null,
    siteId: null,
    primaryConnectionId: null,
    completed: false,
    completedVia: null,
  },
  exchange: emptyExchange(),
  scenario: { ...DEFAULT_SCENARIO },
  prefs: { costInLakh: true },
  siteFilter: "all",
  samplePortfolioLoaded: false,
});

const now = () => new Date().toISOString();

const noopStorage: StateStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };

function activity(kind: ActivityItem["kind"], title: string, detail?: string, href?: string): ActivityItem {
  return { id: uid("act"), kind, title, detail, href, createdAt: now() };
}

export const CREDENTIAL_LABELS: Record<CredentialType, string> = {
  consumer_energy_passport: "Consumer Energy Passport",
  consumer_meter_digest: "Consumer Meter Digest",
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => {
      const connectionContext = (c: Connection): ConnectionContext => ({
        connectionId: c.id,
        utility: c.utility,
        referenceHash: c.referenceHash,
        maskedReference: c.maskedReference,
        seed: c.id === get().onboarding.primaryConnectionId ? "primary" : c.referenceHash,
      });
      const exchangeConnection = () => get().connections.find((c) => c.id === get().exchange.connectionId) ?? null;
      const pushActivity = (item: ActivityItem) => set((s) => ({ activity: [item, ...s.activity].slice(0, 40) }));
      const resetDownstream = (connectionId: string | null) =>
        set((s) => ({ exchange: emptyExchange(connectionId, s.onboarding.completed ? "additional" : "onboarding") }));

      return {
        ...initialData(),

        startOnboarding: (opts) => {
          const s = get();
          if (!s.startedAt) {
            set({ startedAt: now() });
            track("onboarding_started", { demo_user_id: s.demoUserId });
          }
          if (opts?.sample) {
            set((st) => ({
              onboarding: {
                ...st.onboarding,
                businessDraft: st.onboarding.businessId ? st.onboarding.businessDraft : { ...SAMPLE_BUSINESS },
                siteDraft: st.onboarding.siteId ? st.onboarding.siteDraft : { ...SAMPLE_SITE },
                connectionDraft: st.onboarding.primaryConnectionId
                  ? st.onboarding.connectionDraft
                  : { ...SAMPLE_CONNECTION, siteId: st.onboarding.siteId ?? "" },
              },
            }));
          }
        },

        updateBusinessDraft: (patch) => set((s) => ({ onboarding: { ...s.onboarding, businessDraft: { ...s.onboarding.businessDraft, ...patch } } })),
        updateSiteDraft: (patch) => set((s) => ({ onboarding: { ...s.onboarding, siteDraft: { ...s.onboarding.siteDraft, ...patch } } })),
        updateConnectionDraft: (patch) => set((s) => ({ onboarding: { ...s.onboarding, connectionDraft: { ...s.onboarding.connectionDraft, ...patch } } })),

        fillSample: (step) =>
          set((s) => {
            const o = s.onboarding;
            if (step === "business") return { onboarding: { ...o, businessDraft: { ...SAMPLE_BUSINESS } } };
            if (step === "site") return { onboarding: { ...o, siteDraft: { ...SAMPLE_SITE } } };
            return { onboarding: { ...o, connectionDraft: { ...SAMPLE_CONNECTION, siteId: o.siteId ?? "" } } };
          }),

        saveBusiness: () => {
          const s = get();
          const d = s.onboarding.businessDraft;
          const fields = {
            name: d.name.trim(),
            businessType: d.businessType as BusinessType,
            contactName: d.contactName.trim(),
            workEmail: d.workEmail.trim(),
            phone: d.phone.trim() || undefined,
          };
          if (s.onboarding.businessId) {
            const id = s.onboarding.businessId;
            set((st) => ({ businesses: st.businesses.map((b) => (b.id === id ? { ...b, ...fields } : b)) }));
            return id;
          }
          const business: Business = { id: uid("biz"), createdAt: now(), ...fields };
          set((st) => ({ businesses: [...st.businesses, business], onboarding: { ...st.onboarding, businessId: business.id } }));
          pushActivity(activity("business_created", "Business profile created", business.name));
          track("business_created", { business_id: business.id, business_type: business.businessType, demo_user_id: s.demoUserId });
          return business.id;
        },

        saveSite: () => {
          const s = get();
          const businessId = s.onboarding.businessId;
          if (!businessId) throw new Error("Create the business first.");
          const d = s.onboarding.siteDraft;
          const fields = { name: d.name.trim(), address: d.address.trim(), city: d.city.trim(), state: d.state, siteType: d.siteType || undefined };
          if (s.onboarding.siteId) {
            const id = s.onboarding.siteId;
            set((st) => ({ sites: st.sites.map((x) => (x.id === id ? { ...x, ...fields } : x)) }));
            return id;
          }
          const site: Site = { id: uid("site"), businessId, origin: "customer_entered", createdAt: now(), ...fields };
          set((st) => ({
            sites: [...st.sites, site],
            onboarding: { ...st.onboarding, siteId: site.id, connectionDraft: { ...st.onboarding.connectionDraft, siteId: st.onboarding.connectionDraft.siteId || site.id } },
          }));
          pushActivity(activity("site_created", "Site added", `${site.name}, ${site.city}`));
          track("site_created", { site_id: site.id, state: site.state, business_id: businessId });
          return site.id;
        },

        saveConnection: () => {
          const s = get();
          const d = s.onboarding.connectionDraft;
          const existingId = s.onboarding.primaryConnectionId;
          const existing = existingId ? s.connections.find((c) => c.id === existingId) : undefined;
          const keepRef = existing && !d.reference.trim();
          const referenceHash = keepRef ? existing!.referenceHash : hashReference(d.reference);
          const maskedReference = keepRef ? existing!.maskedReference : maskReference(d.reference);
          const load = d.sanctionedLoad.trim() ? { value: Number(d.sanctionedLoad), unit: d.sanctionedLoadUnit } : undefined;
          const status: Connection["status"] = isDemoEnabledUtility(d.utility) ? "pending" : "unsupported";
          if (existing) {
            const material = existing.referenceHash !== referenceHash || existing.utility !== d.utility;
            set((st) => ({
              connections: st.connections.map((c) =>
                c.id === existing.id
                  ? { ...c, utility: d.utility, referenceHash, maskedReference, connectionType: d.connectionType as ConnectionType, siteId: d.siteId, sanctionedLoad: load, status: material ? status : c.status }
                  : c,
              ),
              onboarding: { ...st.onboarding, connectionDraft: { ...st.onboarding.connectionDraft, reference: "" } },
            }));
            if (material) resetDownstream(existing.id);
            else if (get().exchange.connectionId !== existing.id) resetDownstream(existing.id);
            return existing.id;
          }
          const connection: Connection = {
            id: uid("conn"),
            siteId: d.siteId,
            utility: d.utility,
            referenceHash,
            maskedReference,
            connectionType: d.connectionType as ConnectionType,
            sanctionedLoad: load,
            status,
            origin: "customer_entered",
            createdAt: now(),
          };
          set((st) => ({
            connections: [...st.connections, connection],
            onboarding: { ...st.onboarding, primaryConnectionId: connection.id, connectionDraft: { ...st.onboarding.connectionDraft, reference: "" } },
            exchange: emptyExchange(connection.id, "onboarding"),
          }));
          pushActivity(activity("connection_added", "Electricity connection added", `${connection.utility} ${connection.maskedReference}`));
          track("connection_added", { connection_id: connection.id, utility: connection.utility, connection_type: connection.connectionType, business_id: s.onboarding.businessId ?? "" });
          return connection.id;
        },

        addSite: (d) => {
          const s = get();
          const businessId = s.onboarding.businessId;
          if (!businessId) throw new Error("Create the business first.");
          const site: Site = { id: uid("site"), businessId, name: d.name.trim(), address: d.address.trim(), city: d.city.trim(), state: d.state, siteType: d.siteType || undefined, origin: "customer_entered", createdAt: now() };
          set((st) => ({ sites: [...st.sites, site] }));
          pushActivity(activity("site_created", "Site added", `${site.name}, ${site.city}`));
          track("site_created", { site_id: site.id, state: site.state, business_id: businessId });
          return site.id;
        },

        addConnection: (d) => {
          const connection: Connection = {
            id: uid("conn"),
            siteId: d.siteId,
            utility: d.utility,
            referenceHash: hashReference(d.reference),
            maskedReference: maskReference(d.reference),
            connectionType: d.connectionType as ConnectionType,
            sanctionedLoad: d.sanctionedLoad.trim() ? { value: Number(d.sanctionedLoad), unit: d.sanctionedLoadUnit } : undefined,
            status: isDemoEnabledUtility(d.utility) ? "pending" : "unsupported",
            origin: "customer_entered",
            createdAt: now(),
          };
          set((st) => ({ connections: [...st.connections, connection] }));
          pushActivity(activity("connection_added", "Electricity connection added", `${connection.utility} ${connection.maskedReference}`, `/connections/${connection.id}`));
          track("connection_added", { connection_id: connection.id, utility: connection.utility, connection_type: connection.connectionType });
          return connection.id;
        },

        startExchange: (connectionId) => {
          const s = get();
          if (s.exchange.connectionId === connectionId && s.exchange.verification !== "verified") return;
          set({ exchange: emptyExchange(connectionId, s.onboarding.completed ? "additional" : "onboarding") });
        },

        setScenario: (patch) => set((s) => ({ scenario: { ...s.scenario, ...patch } })),

        runAuthorityCheck: async () => {
          const conn = exchangeConnection();
          if (!conn) return false;
          const result = await getIESProvider().checkAuthority(connectionContext(conn));
          set((s) => ({
            exchange: {
              ...s.exchange,
              authority: result.success ? "verified" : "failed",
              authorityError: result.success ? undefined : { code: result.reasonCode ?? "FAILED", message: result.message ?? "Authority check failed.", retryable: result.reasonCode !== "UNSUPPORTED_UTILITY" },
              // A new authority result invalidates anything downstream.
              retrieval: "idle",
              retrievalError: undefined,
              credentialIds: [],
              consentId: null,
              consentDecision: null,
              verification: "idle",
              verificationError: undefined,
            },
          }));
          track("authority_check_completed", { connection_id: conn.id, result: result.success ? "success" : result.reasonCode ?? "failed", simulated: result.simulated });
          return result.success;
        },

        retrieveCredentials: async () => {
          const conn = exchangeConnection();
          if (!conn || get().exchange.authority !== "verified") return false;
          const provider = getIESProvider();
          const types: CredentialType[] = ["consumer_energy_passport", "consumer_meter_digest"];
          const results: CredentialResult[] = [];
          for (const t of types) {
            track("credential_retrieval_started", { credential_type: t, utility: conn.utility, connection_id: conn.id });
            const r = await provider.retrieveCredential(connectionContext(conn), t);
            track("credential_retrieval_completed", { credential_type: t, result: r.success ? "success" : r.errorCode ?? "failed", simulated: r.simulated, connection_id: conn.id });
            results.push(r);
            if (!r.success) {
              set((s) => ({
                exchange: { ...s.exchange, retrieval: "failed", retrievalError: { code: r.errorCode ?? "FAILED", message: r.message ?? "Retrieval failed.", retryable: !!r.retryable }, credentialIds: [] },
              }));
              return false;
            }
          }
          const retrievedAt = now();
          const creds: Credential[] = results.map((r) => ({
            id: r.credentialId!,
            connectionId: conn.id,
            credentialType: r.credentialType!,
            issuer: r.issuer ?? "Unknown issuer",
            issuerId: r.issuerId ?? "",
            subjectReferenceHash: r.subjectReferenceHash ?? "",
            periodStart: r.periodStart,
            periodEnd: r.periodEnd,
            consumptionKwh: r.consumptionKwh,
            monthlyReadings: r.monthlyReadings,
            issuedAt: r.issuedAt ?? retrievedAt,
            expiresAt: r.expiresAt ?? retrievedAt,
            signature: r.signature ?? "",
            verificationStatus: "pending",
            simulated: r.simulated,
            retrievedAt,
          }));
          set((s) => ({
            credentials: [...s.credentials.filter((c) => !creds.some((n) => n.id === c.id)), ...creds],
            exchange: { ...s.exchange, retrieval: "success", retrievalError: undefined, credentialIds: creds.map((c) => c.id), consentId: null, consentDecision: null, verification: "idle", verificationError: undefined },
          }));
          return true;
        },

        submitConsent: (decision) => {
          const s = get();
          const conn = exchangeConnection();
          if (!conn) return;
          const creds = s.credentials.filter((c) => s.exchange.credentialIds.includes(c.id));
          const consent: ConsentRecord = {
            id: uid("consent"),
            connectionId: conn.id,
            purpose: EXCHANGE_PURPOSE,
            recipient: RECIPIENT,
            dataCategories: consentCategories(creds.map((c) => c.credentialType)),
            periodStart: EXCHANGE_PERIOD.start,
            periodEnd: EXCHANGE_PERIOD.end,
            decision,
            createdAt: now(),
          };
          set((st) => ({ consents: [...st.consents, consent], exchange: { ...st.exchange, consentId: consent.id, consentDecision: decision, verification: "idle", verificationError: undefined } }));
          pushActivity(
            activity(
              decision === "granted" ? "consent_granted" : "consent_declined",
              decision === "granted" ? "Consent given" : "Consent declined — nothing shared",
              `${utilityLabel(conn.utility).split(" — ")[0]} ${conn.maskedReference}`,
              `/connections/${conn.id}`,
            ),
          );
          track("consent_submitted", { purpose: EXCHANGE_PURPOSE_CODE, decision, connection_id: conn.id });
        },

        verifyCredentials: async () => {
          const s = get();
          const conn = exchangeConnection();
          if (!conn || s.exchange.consentDecision !== "granted") return false;
          const provider = getIESProvider();
          const creds = s.credentials.filter((c) => s.exchange.credentialIds.includes(c.id));
          if (!creds.length) return false;
          for (const c of creds) {
            const presented = presentCredential(c, conn.maskedReference);
            const r = await provider.verifyCredential(presented, { expectedReferenceHash: conn.referenceHash });
            track("credential_verification_completed", { result: r.status, failure_reason: r.reason ?? "", credential_type: c.credentialType, simulated: r.simulated, connection_id: conn.id });
            if (!r.success) {
              set((st) => ({
                credentials: st.credentials.map((x) => (x.id === c.id ? { ...x, verificationStatus: "failed" } : x)),
                exchange: { ...st.exchange, verification: "failed", verificationError: { code: r.reason ?? "FAILED", message: r.message ?? "Verification failed.", retryable: !!r.retryable } },
              }));
              pushActivity(activity("verification_failed", "Credential verification failed", r.message, `/connections/${conn.id}`));
              return false;
            }
          }
          set((st) => ({
            credentials: st.credentials.map((x) => (creds.some((c) => c.id === x.id) ? { ...x, verificationStatus: "verified" } : x)),
            exchange: { ...st.exchange, verification: "verified", verificationError: undefined },
          }));
          return true;
        },

        generatePack: () => {
          const s = get();
          const conn = exchangeConnection();
          const ex = s.exchange;
          if (!conn) return { error: "No connection selected." };
          if (ex.verification !== "verified") return { error: "Verify the credential before generating the pack." };
          const consent = s.consents.find((c) => c.id === ex.consentId);
          if (!consent || consent.decision !== "granted") return { error: "Consent is required." };
          const site = s.sites.find((x) => x.id === conn.siteId);
          const creds = s.credentials.filter((c) => ex.credentialIds.includes(c.id));
          const simulated = creds.some((c) => c.simulated);
          const { transaction, created } = createOrGetTransaction(
            s.transactions,
            {
              connectionId: conn.id,
              businessId: site?.businessId ?? s.onboarding.businessId ?? "",
              siteId: conn.siteId,
              purpose: EXCHANGE_PURPOSE,
              purposeCode: EXCHANGE_PURPOSE_CODE,
              periodStart: EXCHANGE_PERIOD.start,
              periodEnd: EXCHANGE_PERIOD.end,
              credentialTypes: creds.map((c) => c.credentialType),
              consentId: consent.id,
              consentAt: consent.createdAt,
              verified: creds.length > 0 && creds.every((c) => c.verificationStatus === "verified"),
              simulated,
            },
            now(),
          );
          if (!transaction) return { error: "Exchange could not be completed." };

          const digest = creds.find((c) => c.credentialType === "consumer_meter_digest");
          const newRecords: EnergyRecord[] = (digest?.monthlyReadings ?? []).map((r) => ({
            id: uid("rec"),
            connectionId: conn.id,
            periodStart: r.periodStart,
            periodEnd: r.periodEnd,
            consumptionKwh: r.consumptionKwh,
            unit: "kWh",
            source: simulated ? "illustrative_demo" : "ies_verified",
            verificationStatus: "verified",
            simulated,
            originRef: digest!.id,
            createdAt: now(),
          }));
          set((st) => {
            const keep = st.energyRecords.filter(
              (e) => !(e.connectionId === conn.id && newRecords.some((n) => n.periodStart === e.periodStart && n.periodEnd === e.periodEnd)),
            );
            return {
              transactions: created ? [transaction, ...st.transactions] : st.transactions,
              energyRecords: created || !st.energyRecords.some((e) => e.originRef === digest?.id) ? [...keep, ...newRecords] : st.energyRecords,
              connections: st.connections.map((c) => (c.id === conn.id ? { ...c, status: "active" } : c)),
              exchange: { ...st.exchange, transactionId: transaction.id },
              onboarding: st.onboarding.completed ? st.onboarding : { ...st.onboarding, completed: true, completedVia: "verified" },
            };
          });
          if (created) {
            pushActivity(activity("transaction_completed", "Energy Readiness Pack generated", `${transaction.id} · ${formatPeriod(transaction.periodStart, transaction.periodEnd)}`, `/transactions/${transaction.id}`));
            track("energy_pack_generated", { transaction_id: transaction.id, data_period: `${transaction.periodStart}/${transaction.periodEnd}`, simulated });
            track("transaction_completed", { transaction_id: transaction.id, connection_id: conn.id, purpose: EXCHANGE_PURPOSE_CODE, simulated });
          }
          return { transactionId: transaction.id, created };
        },

        submitManualRecord: ({ periodStart, periodEnd, kwh, fileName }) => {
          const conn = exchangeConnection();
          if (!conn) return;
          const record: EnergyRecord = {
            id: uid("rec"),
            connectionId: conn.id,
            periodStart,
            periodEnd,
            consumptionKwh: kwh,
            unit: "kWh",
            source: "customer_uploaded",
            verificationStatus: "unverified",
            simulated: false,
            originRef: fileName ? `upload:${fileName}` : "manual-entry",
            createdAt: now(),
          };
          set((st) => ({
            energyRecords: [...st.energyRecords, record],
            onboarding: st.onboarding.completed ? st.onboarding : { ...st.onboarding, completed: true, completedVia: "manual" },
          }));
          pushActivity(activity("manual_upload", "Consumption added from a document", `${kwh.toLocaleString("en-IN")} kWh · customer-uploaded, not verified`, `/connections/${conn.id}`));
        },

        revokeConsent: (consentId) => {
          const c = get().consents.find((x) => x.id === consentId);
          if (!c || c.decision !== "granted") return;
          set((st) => ({ consents: st.consents.map((x) => (x.id === consentId ? { ...x, decision: "revoked", revokedAt: now() } : x)) }));
          pushActivity(activity("consent_revoked", "Consent revoked", "No further exchanges will run under this consent.", `/connections/${c.connectionId}`));
          track("consent_submitted", { purpose: EXCHANGE_PURPOSE_CODE, decision: "revoked", connection_id: c.connectionId });
        },

        addBill: (input, opts) => {
          const dup = findDuplicateBill(get().bills, input);
          if (dup && !opts?.allowDuplicate) return { duplicateOf: dup };
          const bill: BillRecord = { ...input, id: uid("bill"), createdAt: now() };
          set((st) => ({ bills: [...st.bills, bill] }));
          pushActivity(activity("bill_added", input.source === "customer_uploaded" ? "Bill uploaded" : "Sample bill added", formatPeriod(bill.periodStart, bill.periodEnd), "/insights/bill-reconciliation"));
          return { bill };
        },

        updateBill: (billId, patch) =>
          set((st) => ({
            // A value typed in by the user makes the bill customer-supplied, whatever it was before.
            bills: st.bills.map((b) => (b.id === billId ? { ...b, ...patch, source: "customer_uploaded" } : b)),
          })),

        removeBill: (billId) => set((st) => ({ bills: st.bills.filter((b) => b.id !== billId) })),

        loadSamplePortfolio: () => {
          const s = get();
          const businessId = s.onboarding.businessId;
          if (!businessId || s.samplePortfolioLoaded) return;
          const t = now();
          const newSites: Site[] = [];
          const newConns: Connection[] = [];
          const newBills: BillRecord[] = [];
          for (const seed of SAMPLE_SITES) {
            const site: Site = { id: uid("site"), businessId, ...seed.site, origin: "sample", createdAt: t };
            const conn: Connection = {
              id: uid("conn"),
              siteId: site.id,
              utility: seed.connection.utility,
              referenceHash: hashReference(seed.connection.reference),
              maskedReference: maskReference(seed.connection.reference),
              connectionType: seed.connection.connectionType,
              status: isDemoEnabledUtility(seed.connection.utility) ? "pending" : "unsupported",
              origin: "sample",
              createdAt: t,
            };
            newSites.push(site);
            newConns.push(conn);
            seed.bills.forEach((b) => newBills.push(seedBill(conn.id, b, t, uid("bill"))));
          }
          const primary = s.onboarding.primaryConnectionId;
          if (primary) {
            for (const b of PRIMARY_SAMPLE_BILLS) {
              const bounds = monthBounds(b.month);
              if (!findDuplicateBill([...s.bills], { connectionId: primary, periodStart: bounds.start, periodEnd: bounds.end })) {
                newBills.push(seedBill(primary, b, t, uid("bill")));
              }
            }
          }
          set((st) => ({
            sites: [...st.sites, ...newSites],
            connections: [...st.connections, ...newConns],
            bills: [...st.bills, ...newBills],
            samplePortfolioLoaded: true,
          }));
          pushActivity(activity("sample_loaded", "Sample portfolio loaded", "Plant B and Plant C with illustrative bills", "/insights/multi-site"));
        },

        logReport: (reportType, period, detail) => {
          pushActivity(activity("report_generated", `${reportType} report generated`, detail ?? period));
          track("report_generated", { report_type: reportType, period });
        },

        logFeatureView: (feature) => {
          track("feature_viewed", { feature_name: feature });
        },

        setSiteFilter: (siteId) => set({ siteFilter: siteId }),
        setPref: (patch) => set((s) => ({ prefs: { ...s.prefs, ...patch } })),

        resetDemo: () => {
          resetIESProvider();
          set({ ...initialData() });
        },
      };
    },
    {
      name: "neufin-ies-demo",
      version: 1,
      storage: createJSONStorage(() => (typeof window !== "undefined" ? window.localStorage : noopStorage)),
      partialize: (s) => {
        const data: Partial<AppState> = { ...s };
        for (const k of Object.keys(data) as (keyof AppState)[]) if (typeof data[k] === "function") delete data[k];
        return data as Data;
      },
    },
  ),
);

/** Rebuild the provider payload from a stored credential so it can be presented for verification. */
export function presentCredential(c: Credential, maskedReference: string): CredentialResult {
  return {
    success: true,
    simulated: c.simulated,
    credentialId: c.id,
    credentialType: c.credentialType,
    issuer: c.issuer,
    issuerId: c.issuerId,
    connectionReference: maskedReference,
    subjectReferenceHash: c.subjectReferenceHash,
    periodStart: c.periodStart,
    periodEnd: c.periodEnd,
    consumptionKwh: c.consumptionKwh,
    monthlyReadings: c.monthlyReadings,
    issuedAt: c.issuedAt,
    expiresAt: c.expiresAt,
    signature: c.signature,
  };
}

export function consentCategories(types: CredentialType[]): string[] {
  const out: string[] = [];
  if (types.includes("consumer_energy_passport")) out.push("Connection identity — utility, masked consumer number and connection category");
  if (types.includes("consumer_meter_digest")) out.push(`Monthly electricity consumption (kWh), ${formatPeriod(EXCHANGE_PERIOD.start, EXCHANGE_PERIOD.end)}`);
  return out;
}

// Route the mock provider's scenario to the persisted demo controls.
setScenarioSource(() => useAppStore.getState().scenario);

// Keep a short, sanitised event log on-device so the demo can show instrumentation.
if (typeof window !== "undefined") {
  // Lets the iPhone frame page's "Reset demo" button reset the app running inside it.
  (window as Window & { __neufinResetDemo?: () => void }).__neufinResetDemo = () => useAppStore.getState().resetDemo();
  addSink((e) => useAppStore.setState((s) => ({ events: [e, ...s.events].slice(0, 60) })));
}
