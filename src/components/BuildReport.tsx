import { AlertTriangle, ClipboardList, DollarSign, FileText, Gauge, ShieldAlert, Wrench } from "lucide-react";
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
import type { SavedBuildReportSummary } from "@/lib/reports/buildReportSummary";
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

function miniToneClass(tone: "info" | "good" | "warn" | "danger" | "muted") {
  const classes = {
    info: "border-[#2F8CFF]/40 bg-[#10233a] text-[#9fd0ff]",
    good: "border-[#32D583]/35 bg-[#10281d] text-[#a7f3c8]",
    warn: "border-[#F4B740]/35 bg-[#2a2112] text-[#ffd77a]",
    danger: "border-[#FF4D4F]/35 bg-[#35171b] text-[#ffb3b4]",
    muted: "border-[#263241] bg-[#0B0F14] text-[#9BA8B5]",
  };
  return classes[tone];
}

function MiniStat({ label, value, detail, tone = "muted" }: { label: string; value: string | number; detail: string; tone?: "info" | "good" | "warn" | "danger" | "muted" }) {
  return (
    <div className={`rounded-md border p-3 ${miniToneClass(tone)}`}>
      <p className="text-xs font-semibold uppercase tracking-[0.12em] opacity-75">{label}</p>
      <p className="mt-2 text-lg font-semibold">{value}</p>
      <p className="mt-1 text-xs leading-5 opacity-80">{detail}</p>
    </div>
  );
}

function SavedReportSections({ summary }: { summary: SavedBuildReportSummary }) {
  return (
    <>
      <section className="rounded-lg border border-[#263241] bg-[#111821] p-5">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-4 w-4 text-[#35D3FF]" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-[#F4F7FA]">Saved Build Plan</h2>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-4">
          <MiniStat label="Recipe" value={summary.plan.recipeName} detail={`Current stage: ${summary.plan.currentStage}`} tone="info" />
          <MiniStat label="Planned" value={summary.plan.plannedItems} detail={`${summary.plan.completedItems} complete / ${summary.plan.skippedItems} skipped`} tone={summary.plan.plannedItems ? "good" : "muted"} />
          <MiniStat label="Warnings" value={summary.warnings.savedWarningCount + summary.warnings.missingRequiredCount} detail={`${summary.warnings.criticalWarningCount} critical / ${summary.warnings.unknownCount} unknown`} tone={summary.warnings.criticalWarningCount ? "danger" : summary.warnings.savedWarningCount ? "warn" : "good"} />
          <MiniStat label="Evidence" value={summary.evidence.claimCount} detail={`${summary.evidence.approvedClaimCount} approved / ${summary.evidence.unreviewedClaimCount} pending`} tone={summary.evidence.conflictingClaimCount ? "danger" : summary.evidence.approvedClaimCount ? "good" : "warn"} />
        </div>
        {summary.plan.stages.length ? (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {summary.plan.stages.slice(0, 6).map((stage) => (
              <div key={stage.stageName} className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                <p className="text-sm font-semibold text-[#F4F7FA]">{stage.stageName}</p>
                <p className="mt-1 text-xs text-[#9BA8B5]">{stage.completedItems}/{stage.plannedItems} active items complete</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-md border border-[#263241] bg-[#0B0F14] p-3 text-sm text-[#9BA8B5]">No recipe or timeline items are saved yet.</p>
        )}
      </section>

      <section className="rounded-lg border border-[#263241] bg-[#111821] p-5">
        <div className="flex items-center gap-2">
          <Gauge className="h-4 w-4 text-[#35D3FF]" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-[#F4F7FA]">Next Planned Work</h2>
        </div>
        <div className="mt-4 space-y-3">
          {summary.plan.nextItems.length ? summary.plan.nextItems.map((item) => (
            <div key={item.id} className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
              <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="text-sm font-semibold text-[#F4F7FA]">{item.title}</p>
                  <p className="mt-1 text-xs text-[#9BA8B5]">{item.stageName} / {item.status}</p>
                </div>
                <span className="rounded-md border border-[#263241] bg-[#111821] px-2 py-1 text-xs text-[#c7d0dc]">{item.budgetLabel}</span>
              </div>
              <p className="mt-2 text-xs leading-5 text-[#9BA8B5]">
                {item.difficulty ? `${item.difficulty} generic install difficulty.` : "No install profile attached yet."}
                {item.installChoice ? ` ${item.installChoice}.` : " Install choice not selected."}
              </p>
            </div>
          )) : (
            <p className="rounded-md border border-[#263241] bg-[#0B0F14] p-3 text-sm text-[#9BA8B5]">No open planned items. Add or edit build stages in the builder to make the report more useful.</p>
          )}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-[#263241] bg-[#111821] p-5">
          <div className="flex items-center gap-2">
            <Wrench className="h-4 w-4 text-[#35D3FF]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#F4F7FA]">Tools and Install Realism</h2>
          </div>
          <p className="mt-3 text-sm leading-6 text-[#9BA8B5]">{summary.tools.statusLabel}</p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <MiniStat label="Tools saved" value={summary.tools.selectedToolCount} detail={summary.tools.isPublicRedacted ? "Hidden on shared report" : "Owner tool inventory"} tone={summary.tools.selectedToolCount ? "good" : "muted"} />
            <MiniStat label="Adjusted difficulty" value={summary.difficulty.highestAdjustedLabel ?? "Not estimated"} detail={`${summary.difficulty.itemsWithDifficultyIncrease} item(s) increased by tools`} tone={summary.difficulty.itemsWithDifficultyIncrease ? "warn" : "info"} />
            <MiniStat label="Shop help" value={summary.difficulty.shopRecommendedCount} detail="Generic profiles recommend help" tone={summary.difficulty.shopRecommendedCount ? "warn" : "good"} />
            <MiniStat label="Tool buffer" value={summary.tools.estimatedMissingToolsLabel} detail="Planning estimate only" tone={summary.tools.missingRequiredTools.length ? "warn" : "muted"} />
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#66717F]">Missing required tools</p>
              <p className="mt-2 text-sm text-[#F4F7FA]">{summary.tools.missingRequiredTools.slice(0, 6).join(", ") || "None detected"}</p>
            </div>
            <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#66717F]">Missing recommended tools</p>
              <p className="mt-2 text-sm text-[#F4F7FA]">{summary.tools.missingRecommendedTools.slice(0, 6).join(", ") || "None detected"}</p>
            </div>
          </div>
          {summary.difficulty.reasons.length ? (
            <div className="mt-4 space-y-2">
              {summary.difficulty.reasons.slice(0, 4).map((reason) => (
                <p key={reason} className="rounded-md border border-[#263241] bg-[#0B0F14] p-3 text-xs leading-5 text-[#c7d0dc]">{reason}</p>
              ))}
            </div>
          ) : null}
        </div>

        <div className="rounded-lg border border-[#263241] bg-[#111821] p-5">
          <div className="flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-[#35D3FF]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#F4F7FA]">Budget Reality</h2>
          </div>
          <p className="mt-3 text-sm leading-6 text-[#9BA8B5]">{summary.budget.statusLabel}. This is a planning estimate, not a quote.</p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <MiniStat label="Listed parts" value={summary.budget.listedPartsLabel} detail="Saved parts or item costs" tone="info" />
            <MiniStat label="Realistic total" value={summary.budget.realisticTotalLabel} detail="Includes generic buffers when available" tone={summary.budget.realisticTotalLabel === "Not estimated yet" ? "muted" : "good"} />
            <MiniStat label="Estimated extras" value={summary.budget.extraCostLabel} detail="Tools, labor, services, mistakes" tone="warn" />
            <MiniStat label="Missing costs" value={summary.budget.missingCostCount} detail="Timeline items without costs" tone={summary.budget.missingCostCount ? "warn" : "good"} />
          </div>
          {summary.tools.suggestions.length ? (
            <div className="mt-4 rounded-md border border-[#263241] bg-[#0B0F14] p-3">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#66717F]">Missing tool suggestions</p>
              <div className="mt-3 space-y-2">
                {summary.tools.suggestions.slice(0, 3).map((suggestion) => (
                  <p key={suggestion.tool} className="text-xs leading-5 text-[#c7d0dc]">
                    <span className="font-semibold text-[#F4F7FA]">{suggestion.tool}:</span> {suggestion.alternatives.slice(0, 2).join(" or ")}.
                  </p>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <section className="rounded-lg border border-[#263241] bg-[#111821] p-5">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-[#F4B740]" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-[#F4F7FA]">Evidence, Unknowns, and Boundaries</h2>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-4">
          <MiniStat label="Evidence refs" value={summary.evidence.evidenceCount} detail={summary.evidence.lastVerifiedLabel} tone={summary.evidence.evidenceCount ? "good" : "warn"} />
          <MiniStat label="Low confidence" value={summary.evidence.lowConfidenceClaimCount} detail="Claims needing stronger proof" tone={summary.evidence.lowConfidenceClaimCount ? "warn" : "good"} />
          <MiniStat label="Conflicts" value={summary.evidence.conflictingClaimCount} detail="Evidence or claims disagree" tone={summary.evidence.conflictingClaimCount ? "danger" : "good"} />
          <MiniStat label="Unknown areas" value={summary.warnings.unknownAreas.length} detail="Not fitment guarantees" tone={summary.warnings.unknownAreas.length ? "warn" : "good"} />
        </div>
        {summary.warnings.unknownAreas.length ? (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {summary.warnings.unknownAreas.map((item) => (
              <div key={item} className="rounded-md border border-[#788394]/30 bg-[#1d242d] p-3">
                <p className="flex items-start gap-2 text-sm leading-6 text-[#c7d0dc]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F4B740]" aria-hidden="true" />
                  {item}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-md border border-[#263241] bg-[#0B0F14] p-3 text-sm text-[#9BA8B5]">No saved unknown areas beyond the generic compatibility report. This still does not certify fitment.</p>
        )}
      </section>
    </>
  );
}

export function BuildReport({
  vehicle,
  goal,
  selectedParts,
  persistedClaims,
  savedReportSummary,
  buildName,
  updatedAt,
  reportEyebrow = "Export-ready risk report",
  reportPanelTitle = "Shareable beta report",
  reportPanelDescription = "Structured for future PDF export. This page is not editable.",
}: {
  vehicle: Vehicle;
  goal: BuildGoal;
  selectedParts: Part[];
  persistedClaims?: FitmentClaimView[];
  savedReportSummary?: SavedBuildReportSummary;
  buildName?: string;
  updatedAt?: string;
  reportEyebrow?: string;
  reportPanelTitle?: string;
  reportPanelDescription?: string;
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
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#35D3FF]">{reportEyebrow}</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-normal text-[#F4F7FA]">{buildName || `${vehicle.year} ${vehicle.make} ${vehicle.model}`} / {goal}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-[#9BA8B5]">
              Read-only planning report with required supporting parts, warnings, confidence, and claim evidence boundaries.
            </p>
            {updatedAt ? <p className="mt-2 text-xs text-[#66717F]">Last updated {new Date(updatedAt).toLocaleString()}</p> : null}
          </div>
          <div className="rounded-lg border border-[#263241] bg-[#0B0F14] p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F7FA]">
              <FileText className="h-4 w-4 text-[#35D3FF]" />
              {reportPanelTitle}
            </div>
            <p className="mt-2 text-xs leading-5 text-[#9BA8B5]">{reportPanelDescription}</p>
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

          {savedReportSummary ? <SavedReportSections summary={savedReportSummary} /> : null}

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
