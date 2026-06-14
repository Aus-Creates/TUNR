import { BadgeCheck, Database, FileCheck, Store, Users } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import type { VerificationSource } from "@/types/domain";
const labels: Record<VerificationSource, string> = { MANUFACTURER_VERIFIED: "Manufacturer Verified", SHOP_VERIFIED: "Shop Verified", COMMUNITY_VERIFIED: "Community Verified", LICENSED_DATA: "Licensed Data", USER_SUBMITTED: "User Submitted", AI_ASSISTED_UNVERIFIED: "AI Assisted / Unverified", MARKETPLACE_PROVIDED: "Marketplace Provided", ACES_IMPORT: "ACES Import", PIES_IMPORT: "PIES Import", NHTSA_VPIC: "NHTSA vPIC", FUELECONOMY_GOV: "FuelEconomy.gov", NHTSA_RECALLS: "NHTSA Recalls", NHTSA_SAFETY_RATINGS: "NHTSA Safety Ratings", MOCK_DEMO_DATA: "Mock Demo Data", UNKNOWN: "Unknown" };
export function SourceBadge({ source, className }: { source: VerificationSource; className?: string }) {
  const Icon = source === "MANUFACTURER_VERIFIED" || source === "SHOP_VERIFIED" ? BadgeCheck : source === "COMMUNITY_VERIFIED" || source === "USER_SUBMITTED" ? Users : source === "MARKETPLACE_PROVIDED" ? Store : source.includes("NHTSA") || source === "FUELECONOMY_GOV" ? Database : FileCheck;
  return <span className={cn("inline-flex items-center gap-1.5 rounded-md border border-[#263241] bg-[#111821] px-2 py-1 text-xs font-medium text-[#c7d0dc]", className)}><Icon className="h-3.5 w-3.5 text-[#35D3FF]" aria-hidden="true" />{labels[source]}</span>;
}
