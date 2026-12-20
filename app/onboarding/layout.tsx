import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ClientGate } from "@/components/layout/client-gate";

export const metadata: Metadata = { title: "Set up" };

export default function OnboardingLayout({ children }: { children: ReactNode }) {
  return <ClientGate>{children}</ClientGate>;
}
