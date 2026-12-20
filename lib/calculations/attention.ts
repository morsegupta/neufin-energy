import type { Connection, ConsentRecord, EnergyRecord, Site } from "@/lib/types";
import type { AttentionItem } from "./analytics";

/** Connection-level items: unverified connections, unsupported utilities, unverified uploads, revoked consent. */
export function connectionAttention(sites: Site[], connections: Connection[], records: EnergyRecord[], consents: ConsentRecord[]): AttentionItem[] {
  const items: AttentionItem[] = [];
  const siteName = (id: string) => sites.find((s) => s.id === id)?.name ?? "Site";
  for (const c of connections) {
    const name = `${siteName(c.siteId)} ${c.maskedReference}`;
    if (c.status === "unsupported") {
      items.push({ id: `unsup-${c.id}`, tone: "info", title: `${name}: utility not enabled in the demo`, detail: "Data for this connection can only come from bills (customer-uploaded or sample).", href: `/connections/${c.id}` });
    } else if (c.status === "pending") {
      items.push({ id: `pending-${c.id}`, tone: "warning", title: `${name}: not verified yet`, detail: "Connect and verify to retrieve its energy credential.", href: `/connections/${c.id}` });
    }
    if (records.some((r) => r.connectionId === c.id && r.source === "customer_uploaded")) {
      items.push({ id: `upload-${c.id}`, tone: "warning", title: `${name}: uses customer-uploaded data`, detail: "Not independently verified. Complete a verified exchange when a credential is available.", href: `/connections/${c.id}` });
    }
    const latest = consents.filter((x) => x.connectionId === c.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    if (latest?.decision === "revoked") {
      items.push({ id: `revoked-${c.id}`, tone: "info", title: `${name}: consent revoked`, detail: "No further exchanges will run for this connection until consent is given again.", href: `/connections/${c.id}` });
    }
  }
  return items;
}
