import { Chip } from "@/components/ui/status";
import type { Connection } from "@/lib/types";

export function ConnectionStatusChip({ status }: { status: Connection["status"] }) {
  if (status === "active") return <Chip tone="success">Verified (simulated)</Chip>;
  if (status === "unsupported") return <Chip tone="warning">Not enabled</Chip>;
  if (status === "disconnected") return <Chip tone="neutral">Disconnected</Chip>;
  return <Chip tone="neutral">Not verified</Chip>;
}
