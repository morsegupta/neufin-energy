"use client";

import { useMemo } from "react";
import { useAppStore } from "./store";

/**
 * Everything scoped to the current demo business. Records of other businesses
 * are never mixed in. Raw slices are selected individually (stable
 * references) and the scoped view is memoised from them.
 */
export function useBusinessScope() {
  const businessId = useAppStore((s) => s.onboarding.businessId);
  const businesses = useAppStore((s) => s.businesses);
  const allSites = useAppStore((s) => s.sites);
  const allConnections = useAppStore((s) => s.connections);
  const allBills = useAppStore((s) => s.bills);
  const allRecords = useAppStore((s) => s.energyRecords);
  const allTransactions = useAppStore((s) => s.transactions);
  const allConsents = useAppStore((s) => s.consents);

  return useMemo(() => {
    const business = businesses.find((b) => b.id === businessId) ?? null;
    const sites = allSites.filter((x) => x.businessId === businessId && !x.archived);
    const siteIds = new Set(sites.map((x) => x.id));
    const connections = allConnections.filter((c) => siteIds.has(c.siteId));
    const connIds = new Set(connections.map((c) => c.id));
    return {
      business,
      sites,
      connections,
      bills: allBills.filter((b) => connIds.has(b.connectionId)),
      energyRecords: allRecords.filter((r) => connIds.has(r.connectionId)),
      transactions: allTransactions.filter((t) => connIds.has(t.connectionId)),
      consents: allConsents.filter((c) => connIds.has(c.connectionId)),
    };
  }, [businessId, businesses, allSites, allConnections, allBills, allRecords, allTransactions, allConsents]);
}
