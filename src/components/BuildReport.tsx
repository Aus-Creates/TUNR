import { AlertTriangle, FileText } from "lucide-react";
import { BuildHealthMeter } from "@/components/BuildHealthMeter";
import { ConfidenceScore } from "@/components/ConfidenceScore";
import { CostEstimateCard } from "@/components/CostEstimateCard";
import { DataConfidencePanel } from "@/components/DataConfidencePanel";
import { FitmentClaimsPanel, type FitmentClaimView } from "@/components/FitmentClaimsPanel";
import { RequiredPartsChecklist } from "@/components/RequiredPartsChecklist";
import { SafetyDisclaimer } from "@/components/SafetyDisclaimer";
import { SourceBadge } from "@/components/SourceBadge";
import { WarningPanel } from "@/components/WarningPanel";
import { manuals } from "@/data/mock/manuals";
import { partsById } from "@/data/mock/parts";
import { evaluateCompatibility } from "@/lib/compatibilityEngine";
import type { BuildGoal, Part, Vehicle } from "@/types/domain";

function claimsFromCompatibility(vehicle: Vehicle, selectedParts: Part[]): FitmentClaimView[] {
  const result = evaluateCompatibility(vehicle, selectedParts);
  const requiredClaims = result.requiredPartChecks
    .filter((item) => item.status !== "Already in build")
    .map((item) => ({
      id: `computed-required-${item.id}`,
      claimText: `${item.label} is ${item.status.toLowerCase()} for this build. ${item.reason}`,
      claimType: item.status === "Unknown" ? "UNKNOWN" : "REQUIRES_SUPPORTING_PART",
      confidenceLevel: item.safetyCritical ? "MEDIUM" : result.overallConfidenceScore > 80 ? "HIGH" : "MEDIUM",
      reviewStatus: "PENDING_REVIEW",
      conflictStatus: "NEEDS_REVIEW",
      sourceEvidenceCount: 0,
      supportingEvidenceCount: 0,
      conflictingEvidenceCount: 0,
      whatItProves: "The rule engine detected a supporting part or verification item that belongs in the planning report.",
      whatItDoesNotProve: "This is not proof that the support part is sufficient, dimensionally accurate, legally compliant, or safe to install.",
      lastVerifiedAt: null,
      evidence: [],
    }));
  const warningClaims = [...result.conflicts, ...result.warnings].map((item) => ({
    id: `computed-warning-${item.id}`,
    claimText: item.message,
    claimType: item.severity === "Critical" ? "WARNING" : "UNKNOWN",
    confidenceLevel: item.source === "UNKNOWN" ? "LOW" : "MEDIUM",
    reviewStatus: "PENDING_REVIEW",
    conflictStatus: item.severity === "Critical" ? "CONFLICTING_REPORTS" : "NEEDS_REVIEW",
    sourceEvidenceCount: item.source === "UNKNOWN" ? 0 : 1,
    supportingEvidenceCount: item.source === "UNKNOWN" ? 0 : 1,
    conflictingEvidenceCount: item.severity === "Critical" ? 1 : 0,
    whatItProves: "The compatibility evaluation found a warning, unknown, or conflict to review before purchase.",
    whatItDoesNotProve: "This warning is not final engineering certification or a guarantee of fitment outcome.",
    lastVerifiedAt: null,
    evidence: [],
  }));
  return [...requiredClaims, ...warningClaims];
}

export function BuildReport({
  vehicle,
  goal,
  selectedParts,
  persistedClaims,
  buildName,
  updatedAt,
}: {
  vehicle: Vehicle;
  goal: BuildGoal;
  selectedParts: Part[];
  persistedClaims?: FitmentClaimView[];
  buildName?: string;
  updatedAt?: string;
}) {
  const result = evaluateCompatibility(vehicle, selectedParts);
  const partsCost = selectedParts.reduce((sum, part) => sum + part.priceEstimate, 0);
  const missingCost = result.requiredMissingParts.reduce((sum, item) => sum + (item.matchedPartId ? 0 : partsById.get(item.sourcePartId || "")?.priceEstimate || 250), 0);
  const related = manuals.filter((manual) => manual.relatedVehicleIds.includes(vehicle.id) || manual.relatedPartIds.some((id) => selectedParts.some((part) => part.id === id)));
  const claims = persistedClaims?.length ? persistedClaims : claimsFromCompatibility(vehicle, selectedParts);

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-[#263241] bg-[#111821] p-5">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#35D3FF]">Export-ready risk report</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-normal text-[#F4F7FA]">{buildName || `${vehicle.year} ${vehicle.make} ${vehicle.model}`} / {goal}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-[#9BA8B5]">
              Read-only planning report with required supporting parts, warnings, confidence, and claim evidence boundaries.
            </p>
            {updatedAt ? <p className="mt-2 text-xs text-[#66717F]">Last updated {new Date(updatedAt).toLocaleString()}</p> : null}
          </div>
          <div className="rounded-lg border border-[#263241] bg-[#0B0F14] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F7FA]">
              <FileText className="h-4 w-4 text-[#35D3FF]" />
              Shareable beta report
            </div>
            <p className="mt-2 text-xs leading-5 text-[#9BA8B5]">Structured for future PDF export. This page is not editable.</p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="rounded-lg border border-[#263241] bg-[#111821] p-5">
            <h2 className="text-sm font-semibold text-[#F4F7FA]">Vehicle Summary</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {[
                ["Vehicle", `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim}`],
                ["Engine", vehicle.engine],
                ["Transmission", vehicle.transmission],
                ["Drivetrain", vehicle.drivetrain],
              ].map(([label, value]) => (
                <div key={label} className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                  <p className="text-xs text-[#66717F]">{label}</p>
                  <p className="mt-1 text-sm font-semibold text-[#F4F7FA]">{value}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-lg border border-[#263241] bg-[#111821] p-5">
            <h2 className="text-sm font-semibold text-[#F4F7FA]">Selected Parts</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {selectedParts.map((part) => (
                <div key={part.id} className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                  <p className="text-sm font-semibold text-[#F4F7FA]">{part.name}</p>
                  <p className="mt-1 text-xs text-[#9BA8B5]">{part.category} / {part.partNumber}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {part.verificationSources.slice(0, 2).map((source) => (
                      <SourceBadge key={`${part.id}-${source.source}`} source={source.source} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <RequiredPartsChecklist items={result.requiredPartChecks} />
          <WarningPanel warnings={result.warnings} />
          <WarningPanel title="Known Conflicts" warnings={result.conflicts} />
          <FitmentClaimsPanel claims={claims} />
          <DataConfidencePanel sources={result.verificationSummary} />
          <section className="rounded-lg border border-[#263241] bg-[#111821] p-5">
            <h2 className="text-sm font-semibold text-[#F4F7FA]">Unknown Areas and Fabrication Likely Areas</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {["Transmission tunnel and crossmember position", "Driveshaft length and yoke selection", "Header to steering shaft clearance", "Fan shroud depth and accessory clearance"].map((item) => (
                <div key={item} className="rounded-md border border-[#788394]/30 bg-[#1d242d] p-3">
                  <p className="flex items-center gap-2 text-sm text-[#c7d0dc]">
                    <AlertTriangle className="h-4 w-4 text-[#F4B740]" />
                    {item}
                  </p>
                </div>
              ))}
            </div>
          </section>
          <SafetyDisclaimer />
        </div>

        <aside className="space-y-6">
          <ConfidenceScore score={result.overallConfidenceScore} explanation={result.scoreExplanation} />
          <CostEstimateCard partsCost={partsCost} missingCost={missingCost} />
          <BuildHealthMeter items={result.buildHealthBySystem} />
          <section className="rounded-lg border border-[#263241] bg-[#111821] p-5">
            <h2 className="text-sm font-semibold text-[#F4F7FA]">Manuals Available</h2>
            <div className="mt-4 space-y-3">
              {related.slice(0, 6).map((manual) => (
                <div key={manual.id} className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                  <p className="text-sm font-medium text-[#F4F7FA]">{manual.title}</p>
                  <p className="mt-1 text-xs text-[#9BA8B5]">{manual.licenseStatus.replaceAll("_", " ")}</p>
                </div>
              ))}
            </div>
          </section>
          <section className="rounded-lg border border-[#263241] bg-[#111821] p-5">
            <h2 className="text-sm font-semibold text-[#F4F7FA]">Source History</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {result.verificationSummary.map((item) => (
                <SourceBadge key={item.source} source={item.source} />
              ))}
              {vehicle.sources.map((source) => (
                <SourceBadge key={`${vehicle.id}-${source.source}`} source={source.source} />
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
