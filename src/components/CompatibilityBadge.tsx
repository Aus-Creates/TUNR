import type { CompatibilityStatus } from "@/types/domain";
import { StatusBadge } from "./StatusBadge";
export function CompatibilityBadge({ status }: { status: CompatibilityStatus }) { return <StatusBadge status={status}>{status.replaceAll("_", " ")}</StatusBadge>; }
