import {
  calculateBudgetReality,
  defaultBudgetSettings,
  type BudgetCalculationItem,
  type BudgetCalculationResult,
  type BudgetSettingsInput,
} from "@/lib/budget/budgetReality";
import { getBetaGarageStepStates, getNextBetaGarageAction, type BuilderStepStatus } from "@/lib/builder/betaGarageSteps";
import { installDifficultyOverview, type InstallDifficultyLabel, type UserInstallChoice } from "@/lib/installRealism";
import type { MaintenanceReadinessStatus } from "@/lib/maintenance/maintenanceScanner";
import type { BuildHealthItem, BuildWarning, Part, RequiredPartCheck, Vehicle } from "@/types/domain";

export type GarageBudgetStatus = "NOT_ESTIMATED" | "ESTIMATED";
export type GarageToolStatus = "NOT_ADDED" | "NO_PLAN_ITEMS" | "READY" | "MISSING_TOOLS";
export type GarageReportStatus = "NOT_READY" | "READY_PRIVATE" | "SHARED";

export interface GarageShareLinkSummary {
  id: string;
  shareId: string;
  isEnabled: boolean;
  createdAt: string;
}

export interface GarageToolInventorySummaryInput {
  tools: string[];
  source: "BUILD" | "USER_DEFAULT" | "EMPTY";
  updatedAt: string | null;
}

export interface GaragePlanningSummaryInput {
  requiredMissing: number;
  recommended: number;
  activeWarnings: number;
  criticalWarnings: number;
  unknownFitment: number;
}

export interface GarageTimelineItemInput {
  id: string;
  title: string;
  type: string;
  stageName: string;
  status: string;
  partCategory: string | null;
  budget: {
    estimatedPartCost: number | null;
    actualPartCost: number | null;
    costStatus: "ESTIMATED" | "PURCHASED" | "INSTALLED" | "SKIPPED";
    notes: string | null;
  } | null;
  installPlan: {
    userInstallChoice: UserInstallChoice;
  } | null;
  installProfile: {
    partCategory: string;
    difficulty: InstallDifficultyLabel;
    estimatedHoursMin: number;
    estimatedHoursMax: number;
    requiredTools: string[];
    commonProblems: string[];
    safetyNotes: string[];
    shopRecommended: boolean;
    postInstallServices: string[];
  } | null;
}

export interface GarageBuildInput {
  id: string;
  name: string;
  description: string | null;
  vehicle: Vehicle | null;
  buildGoal: string;
  status: string;
  warnings: BuildWarning[];
  requiredMissingParts: RequiredPartCheck[];
  buildHealth: BuildHealthItem[];
  parts: Array<{ partSnapshot: Part; quantity: number }>;
  fitmentClaims: Array<{
    claimType: string;
    confidenceLevel: string;
    reviewStatus: string;
    conflictStatus: string;
    sourceEvidenceCount: number;
    supportingEvidenceCount: number;
    conflictingEvidenceCount: number;
  }>;
  recipeTemplate: { id: string; name: string } | null;
  latestMaintenanceScan: {
    resultStatus: MaintenanceReadinessStatus;
    summary: string;
    createdAt: string;
    keyIssues: string[];
  } | null;
  timelineItems: GarageTimelineItemInput[];
  updatedAt: string;
  versionCount: number;
}

export interface GarageBuildSummary {
  identity: {
    vehicleLabel: string;
    stateLabel: string;
    isArchived: boolean;
    updatedAt: string;
  };
  progress: {
    currentStepId: string;
    currentStepLabel: string;
    currentStepStatus: BuilderStepStatus;
    completedSteps: number;
    totalSteps: number;
    nextAction: string;
  };
  health: {
    latestStatus: MaintenanceReadinessStatus | null;
    latestSummary: string | null;
    keyIssueCount: number;
    scannedAt: string | null;
  };
  plan: {
    recipeName: string;
    isRecipeBased: boolean;
    currentStage: string;
    totalItems: number;
    plannedItems: number;
    completedItems: number;
    skippedItems: number;
    selectedPartCount: number;
    installDifficulty: ReturnType<typeof installDifficultyOverview>;
  };
  warnings: {
    savedWarningCount: number;
    criticalWarningCount: number;
    missingRequiredCount: number;
    unknownCount: number;
    unreviewedClaimCount: number;
    conflictingClaimCount: number;
    planningRequiredMissing: number | null;
    planningActiveWarnings: number | null;
    planningCriticalWarnings: number | null;
    planningUnknownFitment: number | null;
  };
  tools: {
    status: GarageToolStatus;
    selectedToolCount: number;
    source: GarageToolInventorySummaryInput["source"];
    missingRequiredCount: number;
    missingRecommendedCount: number;
    missingRequiredTools: string[];
    missingRecommendedTools: string[];
    estimatedMissingToolsMin: number;
    estimatedMissingToolsMax: number;
  };
  budget: {
    status: GarageBudgetStatus;
    enteredCostItemCount: number;
    listedPartsTotal: number;
    savedPartsEstimate: number;
    realisticTotalMin: number | null;
    realisticTotalMax: number | null;
    extraCostMin: number | null;
    extraCostMax: number | null;
    missingCostCount: number;
    missingToolCostMin: number;
    missingToolCostMax: number;
  };
  report: {
    status: GarageReportStatus;
    isReady: boolean;
    hasActiveShareLink: boolean;
    activeShareId: string | null;
    shareLinks: GarageShareLinkSummary[];
    href: string;
    label: string;
  };
}

function vehicleLabel(vehicle: Vehicle | null) {
  if (!vehicle) return "Vehicle snapshot missing";
  return `${vehicle.year} ${vehicle.make} ${vehicle.model}${vehicle.trim ? ` ${vehicle.trim}` : ""}`;
}

function isCompletedTimelineStatus(status: string) {
  return status === "INSTALLED" || status === "VERIFIED";
}

function isActiveTimelineStatus(status: string) {
  return status !== "SKIPPED";
}

function hasBudgetInput(item: GarageTimelineItemInput) {
  return item.budget?.estimatedPartCost !== null && item.budget?.estimatedPartCost !== undefined
    || item.budget?.actualPartCost !== null && item.budget?.actualPartCost !== undefined;
}

function mapBudgetItem(item: GarageTimelineItemInput): BudgetCalculationItem {
  return {
    id: item.id,
    title: item.title,
    type: item.type,
    stageName: item.stageName,
    status: item.status,
    partCategory: item.partCategory,
    budget: item.budget,
    installPlan: item.installPlan,
    installProfile: item.installProfile,
  };
}

function safeSettings(settings?: BudgetSettingsInput | null) {
  return settings ? { ...defaultBudgetSettings, ...settings } : defaultBudgetSettings;
}

function currentTimelineStage(items: GarageTimelineItemInput[]) {
  const active = items.find((item) => !isCompletedTimelineStatus(item.status) && item.status !== "SKIPPED");
  return active?.stageName ?? items.find((item) => item.status !== "SKIPPED")?.stageName ?? "No stage selected";
}

function unknownFromBuildHealth(buildHealth: BuildHealthItem[]) {
  return buildHealth.filter((item) => item.status === "Unknown Data").length;
}

function unknownFromRequiredParts(requiredMissingParts: RequiredPartCheck[]) {
  return requiredMissingParts.filter((item) => item.status === "Unknown" || item.status === "Safety-critical").length;
}

function summarizeTools(
  calculation: BudgetCalculationResult,
  hasPlanItems: boolean,
  toolInventory?: GarageToolInventorySummaryInput | null,
): GarageBuildSummary["tools"] {
  const source = toolInventory?.source ?? "EMPTY";
  const selectedToolCount = toolInventory?.tools.length ?? 0;
  const missingRequiredTools = calculation.toolInventory.missingRequiredTools;
  const missingRecommendedTools = calculation.toolInventory.missingRecommendedTools;
  const status: GarageToolStatus = !hasPlanItems
    ? "NO_PLAN_ITEMS"
    : source === "EMPTY" && selectedToolCount === 0
      ? "NOT_ADDED"
      : missingRequiredTools.length + missingRecommendedTools.length > 0
        ? "MISSING_TOOLS"
        : "READY";

  return {
    status,
    selectedToolCount,
    source,
    missingRequiredCount: missingRequiredTools.length,
    missingRecommendedCount: missingRecommendedTools.length,
    missingRequiredTools,
    missingRecommendedTools,
    estimatedMissingToolsMin: calculation.toolsMin,
    estimatedMissingToolsMax: calculation.toolsMax,
  };
}

function summarizeBudget(
  build: GarageBuildInput,
  calculation: BudgetCalculationResult,
): GarageBuildSummary["budget"] {
  const enteredCostItemCount = build.timelineItems.filter(hasBudgetInput).length;
  const savedPartsEstimate = build.parts.reduce((sum, item) => sum + (item.partSnapshot.priceEstimate || 0) * item.quantity, 0);
  const hasBudget = enteredCostItemCount > 0;

  return {
    status: hasBudget ? "ESTIMATED" : "NOT_ESTIMATED",
    enteredCostItemCount,
    listedPartsTotal: calculation.listedPartsTotal,
    savedPartsEstimate,
    realisticTotalMin: hasBudget ? calculation.realisticTotalMin : null,
    realisticTotalMax: hasBudget ? calculation.realisticTotalMax : null,
    extraCostMin: hasBudget ? calculation.extraCostMin : null,
    extraCostMax: hasBudget ? calculation.extraCostMax : null,
    missingCostCount: calculation.missingCosts.length,
    missingToolCostMin: calculation.toolsMin,
    missingToolCostMax: calculation.toolsMax,
  };
}

function summarizeReport(
  build: GarageBuildInput,
  activeShareLink: GarageShareLinkSummary | null,
  shareLinks: GarageShareLinkSummary[],
): GarageBuildSummary["report"] {
  const hasReportContent = Boolean(build.vehicle)
    && (build.parts.length > 0 || build.timelineItems.length > 0 || build.warnings.length > 0 || build.fitmentClaims.length > 0);
  const status: GarageReportStatus = activeShareLink ? "SHARED" : hasReportContent ? "READY_PRIVATE" : "NOT_READY";

  return {
    status,
    isReady: hasReportContent,
    hasActiveShareLink: Boolean(activeShareLink),
    activeShareId: activeShareLink?.shareId ?? null,
    shareLinks,
    href: activeShareLink ? `/share/build/${activeShareLink.shareId}` : hasReportContent ? `/report?buildId=${build.id}` : `/builder?buildId=${build.id}&step=report`,
    label: activeShareLink ? "Open shared report" : hasReportContent ? "View private report" : "Report not ready",
  };
}

export function getGarageBuildSummary(input: {
  build: GarageBuildInput;
  budgetSettings?: BudgetSettingsInput | null;
  toolInventory?: GarageToolInventorySummaryInput | null;
  shareLinks?: GarageShareLinkSummary[];
  planningSummary?: GaragePlanningSummaryInput | null;
}): GarageBuildSummary {
  const { build } = input;
  const activeItems = build.timelineItems.filter((item) => isActiveTimelineStatus(item.status));
  const completedItems = activeItems.filter((item) => isCompletedTimelineStatus(item.status));
  const ownedTools = input.toolInventory?.tools ?? [];
  const calculation = calculateBudgetReality(
    build.timelineItems.map(mapBudgetItem),
    build.buildGoal,
    safeSettings(input.budgetSettings),
    ownedTools,
  );
  const enteredCostItemCount = build.timelineItems.filter(hasBudgetInput).length;
  const activeShareLink = input.shareLinks?.find((link) => link.isEnabled) ?? null;
  const stepStates = getBetaGarageStepStates({
    hasVehicle: Boolean(build.vehicle),
    hasGoal: Boolean(build.buildGoal),
    hasSavedBuild: true,
    selectedPartCount: build.parts.length,
    timelineItemCount: build.timelineItems.length,
    hasMaintenanceScan: Boolean(build.latestMaintenanceScan),
    ownedToolCount: ownedTools.length,
    hasBudgetInputs: enteredCostItemCount > 0,
    hasShareLink: Boolean(activeShareLink),
  });
  const currentStep = stepStates.find((step) => step.status === "in-progress")
    ?? stepStates.find((step) => step.status === "not-started")
    ?? stepStates[stepStates.length - 1];
  const unreviewedClaims = build.fitmentClaims.filter((claim) => claim.reviewStatus !== "APPROVED");
  const conflictingClaims = build.fitmentClaims.filter((claim) => claim.conflictStatus === "CONFLICTING_REPORTS" || claim.conflictingEvidenceCount > 0);
  const lowConfidenceOrUnknownClaims = build.fitmentClaims.filter((claim) => claim.confidenceLevel === "LOW" || claim.claimType === "UNKNOWN");

  return {
    identity: {
      vehicleLabel: vehicleLabel(build.vehicle),
      stateLabel: build.status.replaceAll("_", " "),
      isArchived: build.status === "ARCHIVED",
      updatedAt: build.updatedAt,
    },
    progress: {
      currentStepId: currentStep.id,
      currentStepLabel: currentStep.label,
      currentStepStatus: currentStep.status,
      completedSteps: stepStates.filter((step) => step.status === "complete").length,
      totalSteps: stepStates.length,
      nextAction: getNextBetaGarageAction({
        hasVehicle: Boolean(build.vehicle),
        hasGoal: Boolean(build.buildGoal),
        hasSavedBuild: true,
        selectedPartCount: build.parts.length,
        timelineItemCount: build.timelineItems.length,
        hasMaintenanceScan: Boolean(build.latestMaintenanceScan),
        ownedToolCount: ownedTools.length,
        hasBudgetInputs: enteredCostItemCount > 0,
        hasShareLink: Boolean(activeShareLink),
      }),
    },
    health: {
      latestStatus: build.latestMaintenanceScan?.resultStatus ?? null,
      latestSummary: build.latestMaintenanceScan?.summary ?? null,
      keyIssueCount: build.latestMaintenanceScan?.keyIssues.length ?? 0,
      scannedAt: build.latestMaintenanceScan?.createdAt ?? null,
    },
    plan: {
      recipeName: build.recipeTemplate?.name ?? "Start from scratch",
      isRecipeBased: Boolean(build.recipeTemplate),
      currentStage: currentTimelineStage(build.timelineItems),
      totalItems: build.timelineItems.length,
      plannedItems: activeItems.length,
      completedItems: completedItems.length,
      skippedItems: build.timelineItems.length - activeItems.length,
      selectedPartCount: build.parts.length,
      installDifficulty: installDifficultyOverview(build.timelineItems),
    },
    warnings: {
      savedWarningCount: build.warnings.length,
      criticalWarningCount: build.warnings.filter((warning) => warning.severity === "Critical").length,
      missingRequiredCount: build.requiredMissingParts.length,
      unknownCount: unknownFromBuildHealth(build.buildHealth) + unknownFromRequiredParts(build.requiredMissingParts) + lowConfidenceOrUnknownClaims.length,
      unreviewedClaimCount: unreviewedClaims.length,
      conflictingClaimCount: conflictingClaims.length,
      planningRequiredMissing: input.planningSummary?.requiredMissing ?? null,
      planningActiveWarnings: input.planningSummary?.activeWarnings ?? null,
      planningCriticalWarnings: input.planningSummary?.criticalWarnings ?? null,
      planningUnknownFitment: input.planningSummary?.unknownFitment ?? null,
    },
    tools: summarizeTools(calculation, build.timelineItems.length > 0, input.toolInventory),
    budget: summarizeBudget(build, calculation),
    report: summarizeReport(build, activeShareLink, input.shareLinks ?? []),
  };
}
