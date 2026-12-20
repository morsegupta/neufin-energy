import { createRoot } from "react-dom/client";
import type { ComponentType, ReactNode } from "react";
import { setMatcher, useLocation } from "./next-navigation";
import { Toaster } from "@/components/ui/toast";
import AppLayout from "@/app/(app)/layout";
import { ClientGate } from "@/components/layout/client-gate";
import RootPage from "@/app/page";
import Welcome from "@/app/welcome/page";
import Business from "@/app/onboarding/business/page";
import SiteStep from "@/app/onboarding/site/page";
import ConnectionStep from "@/app/onboarding/connection/page";
import Authority from "@/app/onboarding/authority/page";
import Credential from "@/app/onboarding/credential/page";
import Consent from "@/app/onboarding/consent/page";
import Verification from "@/app/onboarding/verification/page";
import EnergyPack from "@/app/onboarding/energy-pack/page";
import ManualUpload from "@/app/onboarding/manual-upload/page";
import Home from "@/app/(app)/home/page";
import Receipt from "@/app/(app)/transactions/[transactionId]/page";
import Connections from "@/app/(app)/connections/page";
import NewSite from "@/app/(app)/connections/new-site/page";
import NewConnection from "@/app/(app)/connections/new-connection/page";
import ConnectionDetail from "@/app/(app)/connections/[connectionId]/page";
import Insights from "@/app/(app)/insights/page";
import Recon from "@/app/(app)/insights/bill-reconciliation/page";
import MultiSite from "@/app/(app)/insights/multi-site/page";
import SiteDetail from "@/app/(app)/insights/multi-site/[siteId]/page";
import Scope2 from "@/app/(app)/insights/scope-2/page";
import Profile from "@/app/(app)/profile/page";
import NotFound from "@/app/not-found";

type Shell = "none" | "app" | "onb";
const ROUTES: [string, ComponentType, Shell][] = [
  ["/", RootPage, "none"], ["/welcome", Welcome, "none"],
  ["/onboarding/business", Business, "onb"], ["/onboarding/site", SiteStep, "onb"], ["/onboarding/connection", ConnectionStep, "onb"],
  ["/onboarding/authority", Authority, "onb"], ["/onboarding/credential", Credential, "onb"], ["/onboarding/consent", Consent, "onb"],
  ["/onboarding/verification", Verification, "onb"], ["/onboarding/energy-pack", EnergyPack, "onb"], ["/onboarding/manual-upload", ManualUpload, "onb"],
  ["/home", Home, "app"], ["/transactions/:transactionId", Receipt, "app"], ["/connections", Connections, "app"],
  ["/connections/new-site", NewSite, "app"], ["/connections/new-connection", NewConnection, "app"], ["/connections/:connectionId", ConnectionDetail, "app"],
  ["/insights", Insights, "app"], ["/insights/bill-reconciliation", Recon, "app"], ["/insights/multi-site", MultiSite, "app"],
  ["/insights/multi-site/:siteId", SiteDetail, "app"], ["/insights/scope-2", Scope2, "app"], ["/profile", Profile, "app"],
];

function match(path: string) {
  const parts = path.split("/").filter(Boolean);
  for (const r of ROUTES) {
    const segs = r[0].split("/").filter(Boolean);
    if (segs.length !== parts.length) continue;
    const params: Record<string, string> = {};
    if (segs.every((s, i) => (s.startsWith(":") ? ((params[s.slice(1)] = decodeURIComponent(parts[i])), true) : s === parts[i]))) return { route: r, params };
  }
  return null;
}
setMatcher((p) => match(p)?.params ?? {});

function App() {
  const { path } = useLocation();
  const m = match(path);
  if (!m) return <NotFound />;
  const [, Page, shell] = m.route;
  const page = <Page key={path} />;
  let out: ReactNode = page;
  if (shell === "app") out = <AppLayout>{page}</AppLayout>;
  if (shell === "onb") out = <ClientGate>{page}</ClientGate>;
  return <>{out}<Toaster /></>;
}
createRoot(document.getElementById("root")!).render(<App />);
