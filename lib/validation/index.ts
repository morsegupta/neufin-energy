import { longHash } from "@/lib/utils/ids";

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

export type BusinessDraft = {
  name: string;
  businessType: string;
  contactName: string;
  workEmail: string;
  phone: string;
};

export type SiteDraft = {
  name: string;
  address: string;
  city: string;
  state: string;
  siteType: string;
};

export type ConnectionDraft = {
  utility: string;
  reference: string;
  connectionType: string;
  siteId: string;
  sanctionedLoad: string;
  sanctionedLoadUnit: "kW" | "kVA";
};

export const BUSINESS_TYPES = ["Manufacturing", "Commercial", "Services", "Other"] as const;
export const CONNECTION_TYPES = ["LT", "HT", "Other", "Unknown"] as const;
export const SITE_TYPES = ["Manufacturing plant", "Warehouse", "Office", "Retail", "Cold storage", "Other"] as const;

export const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Delhi", "Goa", "Gujarat",
  "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra",
  "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands",
  "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Jammu and Kashmir", "Ladakh", "Lakshadweep",
  "Puducherry",
] as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateBusiness(d: BusinessDraft): FieldErrors<BusinessDraft> {
  const e: FieldErrors<BusinessDraft> = {};
  if (d.name.trim().length < 2) e.name = "Enter your business name.";
  else if (d.name.trim().length > 80) e.name = "Keep the name under 80 characters.";
  if (!BUSINESS_TYPES.includes(d.businessType as (typeof BUSINESS_TYPES)[number])) e.businessType = "Choose a business type.";
  if (d.contactName.trim().length < 2) e.contactName = "Enter the contact person's name.";
  if (!d.workEmail.trim()) e.workEmail = "Enter a work email.";
  else if (!EMAIL_RE.test(d.workEmail.trim())) e.workEmail = "Enter a valid email, like name@company.com.";
  if (d.phone.trim()) {
    const digits = d.phone.replace(/[\s-]/g, "").replace(/^\+91/, "");
    if (!/^[6-9]\d{9}$/.test(digits)) e.phone = "Enter a 10-digit Indian mobile number, or leave it blank.";
  }
  return e;
}

export function validateSite(d: SiteDraft): FieldErrors<SiteDraft> {
  const e: FieldErrors<SiteDraft> = {};
  if (d.name.trim().length < 2) e.name = "Enter a site or plant name.";
  if (d.address.trim().length < 5) e.address = "Enter the site address.";
  if (d.city.trim().length < 2) e.city = "Enter the city.";
  if (!INDIAN_STATES.includes(d.state as (typeof INDIAN_STATES)[number])) e.state = "Choose a state.";
  return e;
}

/** Normalise a consumer number for comparison: uppercase, no spaces or dashes. */
export function normaliseReference(ref: string): string {
  return ref.toUpperCase().replace(/[\s-]/g, "");
}

export function hashReference(ref: string): string {
  return longHash(normaliseReference(ref));
}

export function maskReference(ref: string): string {
  const n = normaliseReference(ref);
  return `•••• ${n.slice(-4)}`;
}

export function validateConnection(
  d: ConnectionDraft,
  ctx: { existingHashes: string[]; utilities: string[]; ownHash?: string },
): FieldErrors<ConnectionDraft> {
  const e: FieldErrors<ConnectionDraft> = {};
  if (!ctx.utilities.includes(d.utility)) e.utility = "Choose your utility (DISCOM).";
  const n = normaliseReference(d.reference);
  if (!n) e.reference = "Enter the consumer number from your electricity bill.";
  else if (!/^[A-Z0-9]+$/.test(n)) e.reference = "Use letters and numbers only (spaces and dashes are ignored).";
  else if (n.length < 6 || n.length > 20) e.reference = "Consumer numbers are usually 6 to 20 characters.";
  else {
    const h = hashReference(d.reference);
    if (h !== ctx.ownHash && ctx.existingHashes.includes(h)) {
      e.reference = "This connection is already added to your business.";
    }
  }
  if (!CONNECTION_TYPES.includes(d.connectionType as (typeof CONNECTION_TYPES)[number])) e.connectionType = "Choose a connection type.";
  if (!d.siteId) e.siteId = "Choose the site this connection supplies.";
  if (d.sanctionedLoad.trim()) {
    const v = Number(d.sanctionedLoad);
    if (!Number.isFinite(v) || v <= 0 || v > 100000) e.sanctionedLoad = "Enter a positive number, or leave it blank.";
  }
  return e;
}

export function hasErrors<T>(e: FieldErrors<T>): boolean {
  return Object.keys(e).length > 0;
}
