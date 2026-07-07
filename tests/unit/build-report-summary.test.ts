import { describe, expect, it } from "vitest";
import { parts } from "@/data/mock/parts";
import { vehicles } from "@/data/mock/vehicles";
import type { SavedBuildDto } from "@/lib/db/repositories/builds.repository";
import { buildSavedReportSummary } from "@/lib/reports/buildReportSummary";

function savedBuildFixture(): SavedBuildDto {
  return {
    id: "report-build-1",
    ownerId: "owner-1",
    name: "Report Test Build",
    description: null,
    vehicleId: vehicles[0].id,
    vehicle: vehicles[0],
    buildGoal: "Budget build",
    recipeTemplate: { id: "recipe-daily", name: "Daily Driver Refresh", description: "", difficulty: "Easy", estimatedBudgetMin: 500, estimatedBudgetMax: 1500, targetUseCase: "street", stages: [] },
    status: "ACTIVE",
    overallConfidenceScore: 72,
    riskLevel: "Medium",
    compatibilityStatus: "NEEDS_SUPPORTING_PARTS",
    buildHealth: [{ system: "Safety", status: "Unknown Data", score: 40, notes: "Needs inspection." }],
    warnings: [{
      id: "warning-1",
      severity: "Warning",
      system: "Safety",
      message: "Brake clearance needs verification.",
      source: "UNKNOWN",
    }],
    requiredMissingParts: [{
      id: "required-1",
      label: "Torque verification",
      status: "Unknown",
      reason: "No evidence attached.",
    }],
    sourceSummary: [],
    parts: [{ id: "saved-part-1", partId: parts[0].id, partSnapshot: parts[0], category: parts[0].category, quantity: 1, installStatus: "PLANNED", compatibilityStatus: parts[0].compatibilityStatus, confidenceScore: parts[0].confidenceScore, notes: null }],
    fitmentClaims: [{
      id: "claim-1",
      claimText: "Brake clearance needs stronger evidence.",
      claimType: "UNKNOWN",
      confidenceLevel: "LOW",
      reviewStatus: "PENDING_REVIEW",
      conflictStatus: "NEEDS_REVIEW",
      sourceEvidenceCount: 0,
      supportingEvidenceCount: 0,
      conflictingEvidenceCount: 0,
      whatItProves: "A planning concern exists.",
      whatItDoesNotProve: "It does not prove fitment.",
      partId: null,
      buildPartId: null,
      lastVerifiedAt: null,
      evidence: [],
    }],
    maintenanceScans: [],
    latestMaintenanceScan: null,
    timelineItems: [{
      id: "timeline-1",
      buildId: "report-build-1",
      recipeItemId: null,
      title: "Brake pads and rotors",
      type: "PART_CATEGORY",
      stageName: "Stage 0: Safety",
      partCategory: "Brakes",
      status: "PLANNED",
      order: 10,
      estimatedCostMin: 250,
      estimatedCostMax: 500,
      notes: null,
      installProfile: {
        id: "install-brake-pads-rotors",
        partCategory: "Brake pads/rotors",
        difficulty: "MODERATE",
        diyScore: 5,
        estimatedHoursMin: 2,
        estimatedHoursMax: 5,
        requiredTools: ["jack stands", "socket set", "torque wrench"],
        requiredSkills: ["safe lifting", "torque specs"],
        commonProblems: ["seized hardware"],
        safetyNotes: ["Brakes are safety-critical."],
        shopRecommended: false,
        postInstallServices: ["test drive carefully"],
      },
      installPlan: {
        id: "plan-1",
        userInstallChoice: "DIY",
        userNotes: null,
        installProfileId: "install-brake-pads-rotors",
        createdAt: "2026-07-01T12:00:00.000Z",
        updatedAt: "2026-07-01T12:00:00.000Z",
      },
      budget: {
        id: "budget-1",
        estimatedPartCost: 400,
        actualPartCost: null,
        costStatus: "ESTIMATED",
        notes: null,
        createdAt: "2026-07-01T12:00:00.000Z",
        updatedAt: "2026-07-01T12:00:00.000Z",
      },
      createdAt: "2026-07-01T12:00:00.000Z",
      updatedAt: "2026-07-01T12:00:00.000Z",
    }],
    versionCount: 1,
    createdAt: "2026-07-01T12:00:00.000Z",
    updatedAt: "2026-07-01T12:00:00.000Z",
    lastOpenedAt: null,
  };
}

describe("saved build report summary", () => {
  it("summarizes planned work, missing tools, and unknown evidence boundaries", () => {
    const summary = buildSavedReportSummary({
      build: savedBuildFixture(),
      ownedTools: ["socket set", "jack stands"],
    });

    expect(summary.plan.totalItems).toBe(1);
    expect(summary.plan.nextItems[0].title).toBe("Brake pads and rotors");
    expect(summary.tools.missingRequiredTools).toContain("torque wrench");
    expect(summary.difficulty.itemsWithDifficultyIncrease).toBeGreaterThan(0);
    expect(summary.evidence.lowConfidenceClaimCount).toBe(1);
    expect(summary.warnings.unknownAreas.some((area) => area.includes("Torque verification"))).toBe(true);
  });

  it("redacts owner tool inventory for public shared report summaries", () => {
    const summary = buildSavedReportSummary({
      build: savedBuildFixture(),
      ownedTools: ["socket set", "jack stands", "torque wrench"],
      isPublicShare: true,
    });

    expect(summary.tools.isPublicRedacted).toBe(true);
    expect(summary.tools.selectedToolCount).toBe(0);
    expect(summary.tools.statusLabel).toContain("not included");
  });
});
