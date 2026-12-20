"use client";

import { useState } from "react";
import { ClientGate } from "@/components/layout/client-gate";
import { DeviceShell, shouldShowFrame } from "@/components/device/device-shell";
import { RootRedirect } from "@/components/device/root-redirect";

function Entry() {
  // Decided once in the browser: the iPhone frame on computers, the app itself
  // on phones and inside the frame.
  const [frame] = useState(() => (shouldShowFrame() ? new URLSearchParams(window.location.search).get("screen") ?? "/" : null));
  if (frame !== null) return <DeviceShell initialScreen={frame} />;
  return <RootRedirect />;
}

export default function Page() {
  return (
    <ClientGate fallback={<div className="fixed inset-0 bg-canvas" />}>
      <Entry />
    </ClientGate>
  );
}
