import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { ClientGate } from "@/components/layout/client-gate";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell>
      <ClientGate>{children}</ClientGate>
    </AppShell>
  );
}
