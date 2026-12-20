"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { PageSkeleton } from "@/components/ui/feedback";

const subscribe = () => () => {};

/** False during server render and hydration, true once running in the browser. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

/**
 * Demo state lives in this browser's localStorage, so screens that read it
 * render only in the browser. The server sends a skeleton instead, which
 * avoids hydration mismatches and layout jumps.
 */
export function ClientGate({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  const hydrated = useHydrated();
  if (!hydrated) return <>{fallback ?? <PageSkeleton />}</>;
  return <>{children}</>;
}
