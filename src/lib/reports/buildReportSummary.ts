import { formatCurrency } from "@/lib/utils/format";
import type { SavedBuildDto } from "@/lib/db/repositories/builds.repository";
import type { GarageBuildSummary } from "@/lib/garage/garageSummary";
import {
  calculateToolCoverage,
  normalizeToolInventory,
  type ToolCoverageSummary,
  type ToolSuggestion,
} from "@/lib/toolAwareDifficulty";
import { installDifficultyLabel, userInstallChoiceLabel } from "@/lib/installRealism";

export interface ReportStageSummary {
  stageName: string;
  totalItems: number;
  completedItems: number;
  plannedItems: number;
  skippedItems: number;
}

export interface ReportNextItem {
  id: string;
  title: string;
  stageName: string;
  status: string;
  installChoice: string | null;
  difficulty: string | null;
  budgetLabel: string;
}

export interface SavedBuildReportSummary {
  plan: {
    recipeName: string;
    currentStage: string;
    totalItems: number;
    completedItems: number;
    plannedItems: number;
    skippedItems: number;
    stages: ReportStageSummary[];
    nextItems: ReportNextItem[];
  };
  tools: {
    isPublicRedacted: boolean;
    selectedToolCount: number;
    statusLabel: string;
    missingRequiredTools: string[];
    missingRecommendedTools: string[];
    estimatedMissingToolsLabel: string;
    coverage: ToolCoverageSummary | null;
    suggestions: ToolSuggestion[];
  };
  difficulty: {
    easyCount: number;
    moderateCount: number;
    hardOrExpertCount: number;
    shopRecommendedCount: number;
    highestAdjustedLabel: string | null;
    itemsWithDifficultyIncrease: number;
    reasons: string[];
    shopRecommendedItems: string[];
  };
  budget: {
    statusLabel: string;
    listedPartsLabel: string;
    realisticTotalLabel: string;
    extraCostLabel: string;
    missingCostCount: number;
  };
  evidence: {
    claimCount: number;
    approvedClaimCount: number;
    unreviewedClaimCount: number;
    conflictingClaimCount: number;
    lowConfidenceClaimCount: number;
    evidenceCount: number;
    lastVerifiedLabel: string;
  };
  warnings: {
    savedWarningCount: number;
    criticalWarningCount: number;
    missingRequiredCount: number;
    unknownCount: number;
    unknownAreas: string[];
  };
}

function isCompletedStatus(status: string) {
  return status === "INSTALLED" || status === "VERIFIED";
}

function isSkippedStatus(status: string) {
  return status === "SKIPPED";
}

function statusLabel(status: string) {
  return status.replaceAll("_", " ").toLowerCase().replace(/(^|\s)\S/g, (match) => match.toUpperCase());
}

function itemBudgetLabel(item: SavedBuildDto["timelineItems"][number]) {
  const actual = item.budget?.actualPartCost;
  const estimated = item.budget?.estimatedPartCost;
  if (typeof actual === "number") return `${formatCurrency(actual)} paid`;
  if (typeof estimated === "number") return `${formatCurrency(estimated)} estimated`;
  if (typeof item.estimatedCostMin === "number" && typeof item.estimatedCostMax === "number") {
    return `${formatCurrency(item.estimatedCostMin)}-${formatCurrency(item.estimatedCostMax)} generic range`;
  }
  return "Cost not entered";
}

function moneyRange(min: number | null | undefined, max: number | null | undefined, emptyLabel: string) {
  if (typeof min !== "number" || typeof max !== "number") return emptyLabel;
  return `${formatCurrency(min)}-${formatCurrency(max)}`;
}

function stageSummaries(build: SavedBuildDto): ReportStageSummary[] {
  const stages = new Map<string, ReportStageSummary>();
  for (const item of build.timelineItems) {
    const stage = stages.get(item.stageName) ?? {
      stageName: item.stageName,
      totalItems: 0,
      completedItems: 0,
      plannedItems: 0,
      skippedItems: 0,
    };
    stage.totalItems += 1;
    if (isCompletedStatus(item.status)) stage.completedItems += 1;
    if (!isSkippedStatus(item.status)) stage.plannedItems += 1;
    if (isSkippedStatus(item.status)) stage.skippedItems += 1;
    stages.set(item.stageName, stage);
  }
  return [...stages.values()];
}

function nextItems(build: SavedBuildDto): ReportNextItem[] {
  return build.timelineItems
    .filter((item) => !isCompletedStatus(item.status) && !isSkippedStatus(item.status))
    .slice(0, 6)
    .map((item) => ({
      id: item.id,
      title: item.title,
      stageName: item.stageName,
      status: statusLabel(item.status),
      installChoice: item.installPlan ? userInstallChoiceLabel(item.installPlan.userInstallChoice) : null,
      difficulty: item.installProfile ? installDifficultyLabel(item.installProfile.difficulty) : null,
      budgetLabel: itemBudgetLabel(item),
    }));
}

function latestVerifiedLabel(build: SavedBuildDto) {
  const latest = build.fitmentClaims
    .map((claim) => claim.lastVerifiedAt)
    .filter((value): value is string => Boolean(value))
    .sort()
    .at(-1);
  return latest ? new Date(latest).toLocaleDateString() : "No verified evidence attached";
}

function unknownAreas(build: SavedBuildDto, garageSummary?: GarageBuildSummary | null) {
  const areas = [
    ...build.buildHealth
      .filter((item) => item.status === "Unknown Data" || item.status === "Needs Review" || item.status === "Missing Required Parts")
      .map((item) => `${item.system}: ${item.status}`),
    ...build.requiredMissingParts
      .filter((item) => item.status === "Unknown" || item.status === "Safety-critical" || item.status === "Missing")
      .map((item) => `${item.label}: ${item.reason}`),
  ];

  const lowConfidenceClaims = build.fitmentClaims.filter((claim) => claim.confidenceLevel === "LOW" || claim.claimType === "UNKNOWN");
  for (const claim of lowConfidenceClaims.slice(0, 4)) {
    areas.push(`Claim needs evidence: ${claim.claimText}`);
  }

  if (garageSummary?.warnings.planningUnknownFitment) {
    areas.push(`${garageSummary.warnings.planningUnknownFitment} generic planning warning(s) still have unknown fitment context.`);
  }

  return [...new Set(areas)].slice(0, 8);
}

export function buildSavedReportSummary(input: {
  build: SavedBuildDto;
  garageSummary?: GarageBuildSummary | null;
  ownedTools?: string[] | null;
  isPublicShare?: boolean;
}): SavedBuildReportSummary {
  const { build, garageSummary } = input;
  const activeItems = build.timelineItems.filter((item) => !isSkippedStatus(item.status));
  const completedItems = activeItems.filter((item) => isCompletedStatus(item.status));
  const installProfiles = build.timelineItems
    .map((item) => item.installProfile)
    .filter((profile): profile is NonNullable<typeof profile> => Boolean(profile));
  const ownedTools = normalizeToolInventory(input.ownedTools ?? []);
  const coverage = installProfiles.length
    ? calculateToolCoverage({
        profiles: installProfiles.map((profile) => ({
          partCategory: profile.partCategory,
          difficulty: profile.difficulty,
          diyScore: profile.diyScore,
          estimatedHoursMin: profile.estimatedHoursMin,
          estimatedHoursMax: profile.estimatedHoursMax,
          requiredTools: profile.requiredTools,
          commonProblems: profile.commonProblems,
          safetyNotes: profile.safetyNotes,
          shopRecommended: profile.shopRecommended,
        })),
        ownedTools,
      })
    : null;

  const evidenceCount = build.fitmentClaims.reduce((sum, claim) => sum + claim.evidence.length + claim.sourceEvidenceCount, 0);
  const approvedClaimCount = build.fitmentClaims.filter((claim) => claim.reviewStatus === "APPROVED").length;
  const unreviewedClaimCount = build.fitmentClaims.filter((claim) => claim.reviewStatus !== "APPROVED").length;
  const conflictingClaimCount = build.fitmentClaims.filter((claim) => claim.conflictStatus === "CONFLICTING_REPORTS" || claim.conflictingEvidenceCount > 0).length;
  const lowConfidenceClaimCount = build.fitmentClaims.filter((claim) => claim.confidenceLevel === "LOW" || claim.claimType === "UNKNOWN").length;

  const estimatedMissingToolsLabel = garageSummary
    ? moneyRange(garageSummary.tools.estimatedMissingToolsMin, garageSummary.tools.estimatedMissingToolsMax, "No missing-tool estimate")
    : coverage?.missingRequiredTools.length || coverage?.missingRecommendedTools.length
      ? "Tool cost not estimated on public report"
      : "No missing tools detected";

  return {
    plan: {
      recipeName: build.recipeTemplate?.name ?? "Start from scratch",
      currentStage: garageSummary?.plan.currentStage ?? stageSummaries(build).find((stage) => stage.completedItems < stage.plannedItems)?.stageName ?? "No stage selected",
      totalItems: build.timelineItems.length,
      completedItems: completedItems.length,
      plannedItems: activeItems.length,
      skippedItems: build.timelineItems.length - activeItems.length,
      stages: stageSummaries(build),
      nextItems: nextItems(build),
    },
    tools: {
      isPublicRedacted: Boolean(input.isPublicShare),
      selectedToolCount: input.isPublicShare ? 0 : ownedTools.length,
      statusLabel: input.isPublicShare
        ? "Owner tool inventory is not included in public share reports"
        : coverage?.nextAction ?? (build.timelineItems.length ? "Add tools to estimate DIY realism." : "Add planned work before checking tools."),
      missingRequiredTools: garageSummary?.tools.missingRequiredTools ?? coverage?.missingRequiredTools ?? [],
      missingRecommendedTools: garageSummary?.tools.missingRecommendedTools ?? coverage?.missingRecommendedTools ?? [],
      estimatedMissingToolsLabel,
      coverage,
      suggestions: coverage?.suggestions ?? [],
    },
    difficulty: {
      easyCount: garageSummary?.plan.installDifficulty.easy ?? installProfiles.filter((profile) => profile.difficulty === "EASY").length,
      moderateCount: garageSummary?.plan.installDifficulty.moderate ?? installProfiles.filter((profile) => profile.difficulty === "MODERATE").length,
      hardOrExpertCount: garageSummary?.plan.installDifficulty.hardOrExpert ?? installProfiles.filter((profile) => profile.difficulty === "HARD" || profile.difficulty === "EXPERT").length,
      shopRecommendedCount: garageSummary?.plan.installDifficulty.shopRecommended ?? installProfiles.filter((profile) => profile.shopRecommended).length,
      highestAdjustedLabel: coverage?.highestAdjustedLabel ?? null,
      itemsWithDifficultyIncrease: coverage?.itemsWithDifficultyIncrease ?? 0,
      reasons: coverage?.reasons ?? [],
      shopRecommendedItems: build.timelineItems
        .filter((item) => item.installProfile?.shopRecommended)
        .map((item) => item.title)
        .slice(0, 6),
    },
    budget: {
      statusLabel: garageSummary?.budget.status === "ESTIMATED"
        ? "User-entered planning estimate"
        : "Budget inputs are incomplete",
      listedPartsLabel: garageSummary
        ? formatCurrency(garageSummary.budget.listedPartsTotal || garageSummary.budget.savedPartsEstimate)
        : formatCurrency(build.parts.reduce((sum, item) => sum + (item.partSnapshot.priceEstimate || 0) * item.quantity, 0)),
      realisticTotalLabel: garageSummary
        ? moneyRange(garageSummary.budget.realisticTotalMin, garageSummary.budget.realisticTotalMax, "Not estimated yet")
        : "Not estimated on shared report",
      extraCostLabel: garageSummary
        ? moneyRange(garageSummary.budget.extraCostMin, garageSummary.budget.extraCostMax, "Extras not estimated yet")
        : "Extras not estimated on shared report",
      missingCostCount: garageSummary?.budget.missingCostCount ?? build.timelineItems.filter((item) => !item.budget?.estimatedPartCost && !item.budget?.actualPartCost).length,
    },
    evidence: {
      claimCount: build.fitmentClaims.length,
      approvedClaimCount,
      unreviewedClaimCount,
      conflictingClaimCount,
      lowConfidenceClaimCount,
      evidenceCount,
      lastVerifiedLabel: latestVerifiedLabel(build),
    },
    warnings: {
      savedWarningCount: build.warnings.length,
      criticalWarningCount: build.warnings.filter((warning) => warning.severity === "Critical").length,
      missingRequiredCount: build.requiredMissingParts.length,
      unknownCount: garageSummary?.warnings.unknownCount ?? unknownAreas(build).length,
      unknownAreas: unknownAreas(build, garageSummary),
    },
  };
}
