import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import { Toaster } from "@/components/ui/toast";
import { FrameGuard } from "@/components/device/frame-guard";

export const metadata: Metadata = {
  title: {
    default: "Neufin Energy Intelligence (Demo)",
    template: "%s · Neufin Energy (Demo)",
  },
  description:
    "Demo MVP: connect a business electricity connection, give consent, verify a simulated energy credential and get an Energy Readiness Pack, bill reconciliation, multi-site analytics and a draft Scope 2 estimate.",
  applicationName: "Neufin Energy",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f7f8fa",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className="h-full antialiased">
      <body className="min-h-full">
        {children}
        <Toaster />
        <FrameGuard />
      </body>
    </html>
  );
}
