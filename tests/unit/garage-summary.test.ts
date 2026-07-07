import { describe, expect, it } from "vitest";
import { parts } from "@/data/mock/parts";
import { vehicles } from "@/data/mock/vehicles";
import { defaultBudgetSettings } from "@/lib/budget/budgetReality";
import { getGarageBuildSummary, type GarageBuildInput, type GarageTimelineItemInput } from "@/lib/garage/garageSummary";

const baseBuild: GarageBuildInput = {
  id: "garage-build-1",
  name: "Garage Test Build",
  description: null,
  vehicle: vehicles[0],
  buildGoal: "Budget build",
  status: "ACTIVE",
  warnings: [],
  requiredMissingParts: [],
  buildHealth: [],
  parts: [],
  fitmentClaims: [],
  recipeTemplate: null,
  latestMaintenanceScan: null,
  timelineItems: [],
  updatedAt: new Date("2026-07-01T12:00:00Z").toISOString(),
  versionCount: 1,
};

const brakeTimelineItem: GarageTimelineItemInput = {
  id: "brake-item",
  title: "Brake pads and rotors",
  type: "PART_CATEGORY",
  stageName: "Stage 0: Safety",
  status: "PLANNED",
  partCategory: "Brakes",
  budget: null,
  installPlan: { userInstallChoice: "DIY" },
  installProfile: {
    partCategory: "Brake pads/rotors",
    difficulty: "MODERATE",
    estimatedHoursMin: 2,
    estimatedHoursMax: 5,
    requiredTools: ["jack stands", "socket set", "torque wrench"],
    commonProblems: ["seized hardware"],
    safetyNotes: ["Brakes are safety-critical."],
    shopRecommended: false,
    postInstallServices: ["brake bed-in", "test drive carefully"],
  },
};

describe("Garage Home summary", () => {
  it("marks a saved build with no plan as early-stage and not report-ready", () => {
    const summary = getGarageBuildSummary({ build: baseBuild });

    expect(summary.progress.currentStepLabel).toBe("Health Check");
    expect(summary.plan.totalItems).toBe(0);
    expect(summary.tools.status).toBe("NO_PLAN_ITEMS");
    expect(summary.budget.status).toBe("NOT_ESTIMATED");
    expect(summary.report.status).toBe("NOT_READY");
  });

  it("summarizes generic plan items, no-tools state, and missing budget input", () => {
    const summary = getGarageBuildSummary({
      build: {
        ...baseBuild,
        recipeTemplate: { id: "recipe-daily", name: "Daily Driver Refresh" },
        timelineItems: [brakeTimelineItem],
      },
    });

    expect(summary.plan.recipeName).toBe("Daily Driver Refresh");
    expect(summary.plan.plannedItems).toBe(1);
    expect(summary.tools.status).toBe("NOT_ADDED");
    expect(summary.tools.missingRequiredCount).toBeGreaterThan(0);
    expect(summary.budget.status).toBe("NOT_ESTIMATED");
    expect(summary.budget.missingCostCount).toBeGreaterThan(0);
  });

  it("detects missing tools when a partial tool inventory exists", () => {
    const summary = getGarageBuildSummary({
      build: { ...baseBuild, timelineItems: [brakeTimelineItem] },
      toolInventory: {
        source: "BUILD",
        tools: ["socket set"],
        updatedAt: new Date("2026-07-01T12:00:00Z").toISOString(),
      },
    });

    expect(summary.tools.status).toBe("MISSING_TOOLS");
    expect(summary.tools.selectedToolCount).toBe(1);
    expect(summary.tools.missingRequiredTools).toContain("torque wrench");
  });

  it("shows budget reality when users enter item costs", () => {
    const summary = getGarageBuildSummary({
      build: {
        ...baseBuild,
        timelineItems: [{
          ...brakeTimelineItem,
          budget: {
            estimatedPartCost: 500,
            actualPartCost: null,
            costStatus: "ESTIMATED",
            notes: null,
          },
        }],
      },
      budgetSettings: defaultBudgetSettings,
      toolInventory: {
        source: "BUILD",
        tools: ["jack stands", "socket set", "torque wrench"],
        updatedAt: null,
      },
    });

    expect(summary.budget.status).toBe("ESTIMATED");
    expect(summary.budget.listedPartsTotal).toBe(500);
    expect(summary.budget.realisticTotalMax).toBeGreaterThan(500);
    expect(summary.tools.status).toBe("READY");
  });

  it("surfaces active share links as shared reports", () => {
    const summary = getGarageBuildSummary({
      build: {
        ...baseBuild,
        parts: [{ partSnapshot: parts[0], quantity: 1 }],
      },
      shareLinks: [{
        id: "share-1",
        shareId: "public-share-id",
        isEnabled: true,
        createdAt: new Date("2026-07-02T12:00:00Z").toISOString(),
      }],
    });

    expect(summary.report.status).toBe("SHARED");
    expect(summary.report.href).toBe("/share/build/public-share-id");
    expect(summary.report.hasActiveShareLink).toBe(true);
  });

  it("points ready private reports at the central saved report route", () => {
    const summary = getGarageBuildSummary({
      build: {
        ...baseBuild,
        parts: [{ partSnapshot: parts[0], quantity: 1 }],
      },
    });

    expect(summary.report.status).toBe("READY_PRIVATE");
    expect(summary.report.href).toBe(`/report?buildId=${baseBuild.id}`);
    expect(summary.report.label).toBe("View private report");
  });

  it("counts warnings, unknowns, unreviewed claims, and archived state honestly", () => {
    const summary = getGarageBuildSummary({
      build: {
        ...baseBuild,
        status: "ARCHIVED",
        warnings: [{
          id: "warning-1",
          severity: "Critical",
          system: "Safety",
          message: "Safety-critical issue needs review.",
          source: "UNKNOWN",
        }],
        requiredMissingParts: [{
          id: "unknown-required",
          label: "Brake clearance",
          status: "Unknown",
          reason: "No evidence attached.",
        }],
        buildHealth: [{ system: "Safety", status: "Unknown Data", score: 40, notes: "Needs inspection." }],
        fitmentClaims: [{
          claimType: "UNKNOWN",
          confidenceLevel: "LOW",
          reviewStatus: "PENDING_REVIEW",
          conflictStatus: "CONFLICTING_REPORTS",
          sourceEvidenceCount: 0,
          supportingEvidenceCount: 0,
          conflictingEvidenceCount: 1,
        }],
      },
      planningSummary: {
        requiredMissing: 2,
        recommended: 1,
        activeWarnings: 3,
        criticalWarnings: 1,
        unknownFitment: 2,
      },
    });

    expect(summary.identity.isArchived).toBe(true);
    expect(summary.warnings.criticalWarningCount).toBe(1);
    expect(summary.warnings.unknownCount).toBeGreaterThanOrEqual(3);
    expect(summary.warnings.unreviewedClaimCount).toBe(1);
    expect(summary.warnings.conflictingClaimCount).toBe(1);
    expect(summary.warnings.planningUnknownFitment).toBe(2);
  });
});
