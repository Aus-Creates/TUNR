import { AlertTriangle, CheckCircle2, CircleHelp, ShieldAlert, Wrench } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { CompatibilityStatus, WarningSeverity } from "@/types/domain";
const statusStyles: Record<CompatibilityStatus, string> = { DIRECT_FIT: "border-[#32D583]/35 bg-[#123528] text-[#77e7b2]", NEEDS_SUPPORTING_PARTS: "border-[#F4B740]/35 bg-[#352912] text-[#ffd77a]", FABRICATION_LIKELY: "border-[#35D3FF]/35 bg-[#102d38] text-[#8de8ff]", KNOWN_CONFLICT: "border-[#FF4D4F]/35 bg-[#35171b] text-[#ffb6b7]", UNKNOWN: "border-[#788394]/35 bg-[#1d242d] text-[#c4ccd6]" };
const severityStyles: Record<WarningSeverity, string> = { Info: "border-[#35D3FF]/35 bg-[#102d38] text-[#8de8ff]", Caution: "border-[#F4B740]/35 bg-[#352912] text-[#ffd77a]", Warning: "border-[#F4B740]/45 bg-[#3f2c12] text-[#ffca5f]", Critical: "border-[#FF4D4F]/40 bg-[#35171b] text-[#ffb6b7]" };
export function StatusBadge({ children, status, severity, className }: { children?: string; status?: CompatibilityStatus; severity?: WarningSeverity; className?: string }) {
  const label = children || status?.replaceAll("_", " ") || severity || "Unknown";
  const Icon = status === "DIRECT_FIT" ? CheckCircle2 : status === "FABRICATION_LIKELY" ? Wrench : status === "KNOWN_CONFLICT" || severity === "Critical" ? ShieldAlert : status === "UNKNOWN" ? CircleHelp : AlertTriangle;
  return <span className={cn("inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-semibold", status ? statusStyles[status] : severity ? severityStyles[severity] : "border-[#263241] bg-[#16202B] text-[#9BA8B5]", className)}><Icon className="h-3.5 w-3.5" aria-hidden="true" />{label}</span>;
}
