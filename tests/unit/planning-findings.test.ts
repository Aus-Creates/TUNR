import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { vehicles } from "@/data/mock/vehicles";
import { prisma } from "@/lib/db/client";
import { inferPlanningCategory, selectPlanningRules } from "@/lib/planning/dependencyEngine";
import { getBudgetReality } from "@/lib/services/budgets.service";
import { createBuild, getBuild } from "@/lib/services/builds.service";
import { createCustomTimelineItem } from "@/lib/services/buildRecipes.service";
import { createMaintenanceScan } from "@/lib/services/maintenanceScans.service";
import {
  addDependencyToBuild,
  getBuildPlanningFindings,
  updatePlanningWarning,
} from "@/lib/services/planningFindings.service";

let ownerId: string;
let buildId: string;
let turboItemId: string;
const buildName = `PlanningFindings ${Date.now()}`;

beforeAll(async () => {
  const user = await prisma.user.upsert({
    where: { email: "vitest-planning-owner@tunr.local" },
    update: { role: "USER" },
    create: { email: "vitest-planning-owner@tunr.local", role: "USER" },
  });
  ownerId = user.id;

  const build = await createBuild({
    name: buildName,
    vehicleId: vehicles[0].id,
    vehicleSnapshot: vehicles[0],
    buildGoal: "Engine swap",
    selectedPartIds: [],
  }, ownerId);
  buildId = build.id;

  const item = await createCustomTimelineItem(buildId, {
    title: "Plan a turbo kit",
    type: "PART_CATEGORY",
    stageName: "Stage 3: Power",
    partCategory: "Turbo kit",
    status: "PLANNED",
  }, ownerId);
  turboItemId = item!.id;

  await createMaintenanceScan(buildId, {
    hasCheckEngineLight: true,
    hasOverheating: false,
    hasOilLeak: false,
    hasCoolantLeak: false,
    hasRoughIdle: true,
    hasMisfire: false,
    hasBrakeIssue: false,
    hasSuspensionNoise: false,
    hasTransmissionIssue: false,
    tireCondition: "GOOD",
    lastOilChangeStatus: "CURRENT",
    lastBrakeServiceStatus: "CURRENT",
    lastCoolantServiceStatus: "CURRENT",
    hasRustConcern: false,
    hasElectricalIssue: false,
  }, ownerId);
});

afterAll(async () => {
  await prisma.build.deleteMany({ where: { name: buildName } });
  await prisma.user.deleteMany({ where: { email: "vitest-planning-owner@tunr.local" } });
  await prisma.$disconnect();
});

describe("Dependency Engine and Before You Buy warnings", () => {
  it("infers supported generic categories and adds special warning rules", () => {
    expect(inferPlanningCategory({
      id: "coilover",
      title: "Adjustable coilover package",
      type: "PART_CATEGORY",
      stageName: "Suspension",
    })).toBe("Coilovers");
    expect(inferPlanningCategory({
      id: "tire-check",
      title: "Tire condition check",
      type: "INSPECTION",
      stageName: "Safety",
      partCategory: "Tires",
    })).toBeNull();

    const selections = selectPlanningRules([{
      id: "turbo",
      title: "Turbo kit",
      type: "PART_CATEGORY",
      stageName: "Power",
      partCategory: "Turbo kit",
    }], "DIAGNOSE_FIRST");
    expect(selections[0]?.specialWarningRuleIds).toContain("warning-generic-fitment-unknown");
    expect(selections[0]?.specialWarningRuleIds).toContain("warning-maintenance-diagnose-performance");
  });

  it("generates persistent dependencies, unknown-fitment guidance, and maintenance escalation", async () => {
    const findings = await getBuildPlanningFindings(buildId, ownerId);
    const item = findings?.items.find((candidate) => candidate.itemId === turboItemId);

    expect(item?.category).toBe("Turbo kit");
    expect(item?.dependencies.some((finding) => finding.rule.dependencyTitle === "Professional engine calibration")).toBe(true);
    expect(item?.warnings.some((finding) => finding.rule.warningType === "FITMENT_UNKNOWN")).toBe(true);
    expect(item?.warnings.some((finding) => finding.rule.id === "warning-maintenance-diagnose-performance" && finding.rule.severity === "CRITICAL")).toBe(true);
    expect(findings?.items.some((candidate) =>
      candidate.category === "Engine swap"
      && candidate.warnings.some((finding) => finding.rule.id === "warning-maintenance-diagnose-performance"),
    )).toBe(true);
    expect(findings?.summary.requiredMissing).toBeGreaterThan(0);
    expect(findings?.summary.criticalWarnings).toBeGreaterThan(0);
  });

  it("adds a dependency as a real timeline item and remembers warning acknowledgement", async () => {
    const findings = await getBuildPlanningFindings(buildId, ownerId);
    const item = findings!.items.find((candidate) => candidate.itemId === turboItemId)!;
    const tuneDependency = item.dependencies.find((finding) => finding.rule.dependencyTitle === "Professional engine calibration")!;
    const criticalWarning = item.warnings.find((finding) => finding.rule.id === "warning-maintenance-diagnose-performance")!;

    const added = await addDependencyToBuild(buildId, tuneDependency.id, ownerId);
    expect(added?.timelineItemId).toBeTruthy();

    const updatedWarning = await updatePlanningWarning(buildId, criticalWarning.id, {
      status: "ACKNOWLEDGED",
    }, ownerId);
    expect(updatedWarning?.status).toBe("ACKNOWLEDGED");

    const build = await getBuild(buildId, ownerId);
    expect(build?.timelineItems.some((timelineItem) => timelineItem.title === "Professional engine calibration")).toBe(true);

    const reloaded = await getBuildPlanningFindings(buildId, ownerId);
    const reloadedItem = reloaded?.items.find((candidate) => candidate.itemId === turboItemId);
    expect(reloadedItem?.dependencies.find((finding) => finding.id === tuneDependency.id)?.status).toBe("ADDED_TO_BUILD");
    expect(reloadedItem?.warnings.find((finding) => finding.id === criticalWarning.id)?.status).toBe("ACKNOWLEDGED");
  });

  it("exposes unresolved dependencies to the Budget Reality Checker without inventing prices", async () => {
    const budget = await getBudgetReality(buildId, ownerId);
    expect(budget?.calculation.missingCosts.some((entry) => entry.includes("dependency not priced"))).toBe(true);
  });
});
