import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { vehicles } from "@/data/mock/vehicles";
import { calculateBudgetReality, defaultBudgetSettings, type BudgetCalculationItem } from "@/lib/budget/budgetReality";
import { prisma } from "@/lib/db/client";
import { stringifyJson } from "@/lib/db/json";
import { createBuild } from "@/lib/services/builds.service";
import { getBudgetReality, saveBudgetSnapshot, updateBudgetSettings, updateItemBudget } from "@/lib/services/budgets.service";
import { updateTimelineItem } from "@/lib/services/buildRecipes.service";

let ownerId: string;
const recipeId = "recipe-vitest-budget";

const brakeItem: BudgetCalculationItem = {
  id: "brake-item",
  title: "Brake pads and rotors",
  type: "PART_CATEGORY",
  stageName: "Stage 1: Brakes",
  status: "PLANNED",
  partCategory: "Brakes",
  budget: {
    estimatedPartCost: 1000,
    actualPartCost: null,
    costStatus: "ESTIMATED",
    notes: null,
  },
  installPlan: { userInstallChoice: "SHOP" },
  installProfile: {
    partCategory: "Brake pads/rotors",
    difficulty: "MODERATE",
    estimatedHoursMin: 2,
    estimatedHoursMax: 5,
    shopRecommended: false,
    postInstallServices: ["brake bed-in", "test drive carefully"],
  },
};

beforeAll(async () => {
  const user = await prisma.user.upsert({
    where: { email: "vitest-budget-owner@buildfit.local" },
    update: { role: "USER" },
    create: { email: "vitest-budget-owner@buildfit.local", role: "USER" },
  });
  ownerId = user.id;
  await prisma.installProfile.upsert({
    where: { id: "install-brake-pads-rotors" },
    update: {
      partCategory: "Brake pads/rotors",
      difficulty: "MODERATE",
      diyScore: 6,
      estimatedHoursMin: 2,
      estimatedHoursMax: 5,
      requiredToolsJson: stringifyJson(["jack stands", "torque wrench"]),
      requiredSkillsJson: stringifyJson(["safe lifting"]),
      commonProblemsJson: stringifyJson(["seized hardware"]),
      safetyNotesJson: stringifyJson(["Brakes are safety-critical."]),
      shopRecommended: false,
      postInstallServicesJson: stringifyJson(["brake bed-in", "test drive carefully"]),
    },
    create: {
      id: "install-brake-pads-rotors",
      partCategory: "Brake pads/rotors",
      difficulty: "MODERATE",
      diyScore: 6,
      estimatedHoursMin: 2,
      estimatedHoursMax: 5,
      requiredToolsJson: stringifyJson(["jack stands", "torque wrench"]),
      requiredSkillsJson: stringifyJson(["safe lifting"]),
      commonProblemsJson: stringifyJson(["seized hardware"]),
      safetyNotesJson: stringifyJson(["Brakes are safety-critical."]),
      shopRecommended: false,
      postInstallServicesJson: stringifyJson(["brake bed-in", "test drive carefully"]),
    },
  });
  await prisma.buildRecipeTemplate.upsert({
    where: { id: recipeId },
    update: {
      name: "Vitest Budget Recipe",
      description: "Budget test recipe.",
      difficulty: "Beginner",
      estimatedBudgetMin: 100,
      estimatedBudgetMax: 1000,
      targetUseCase: "Testing",
      stages: {
        deleteMany: {},
        create: [{
          name: "Stage 1: Brakes",
          order: 0,
          description: "Brake work.",
          items: {
            create: [{
              title: "Brake pads and rotors",
              itemType: "PART_CATEGORY",
              partCategory: "Brakes",
              requirementLevel: "REQUIRED",
              estimatedCostMin: 200,
              estimatedCostMax: 800,
              order: 0,
            }],
          },
        }],
      },
    },
    create: {
      id: recipeId,
      name: "Vitest Budget Recipe",
      description: "Budget test recipe.",
      difficulty: "Beginner",
      estimatedBudgetMin: 100,
      estimatedBudgetMax: 1000,
      targetUseCase: "Testing",
      stages: {
        create: [{
          name: "Stage 1: Brakes",
          order: 0,
          description: "Brake work.",
          items: {
            create: [{
              title: "Brake pads and rotors",
              itemType: "PART_CATEGORY",
              partCategory: "Brakes",
              requirementLevel: "REQUIRED",
              estimatedCostMin: 200,
              estimatedCostMax: 800,
              order: 0,
            }],
          },
        }],
      },
    },
  });
});

afterAll(async () => {
  await prisma.build.deleteMany({ where: { name: { startsWith: "BudgetReality" } } });
  await prisma.buildRecipeTemplate.deleteMany({ where: { id: recipeId } });
  await prisma.user.deleteMany({ where: { email: "vitest-budget-owner@buildfit.local" } });
  await prisma.$disconnect();
});

describe("Budget Reality Checker", () => {
  it("adds generic support, labor, services, and mistake buffers", () => {
    const result = calculateBudgetReality([brakeItem], "Budget build", defaultBudgetSettings);
    expect(result.listedPartsTotal).toBe(1000);
    expect(result.supportPartsMin).toBeGreaterThanOrEqual(150);
    expect(result.laborMax).toBeGreaterThan(0);
    expect(result.realisticTotalMax).toBeGreaterThan(result.listedPartsTotal);
  });

  it("reduces labor for DIY and respects labor exclusion", () => {
    const diy = calculateBudgetReality(
      [{ ...brakeItem, installPlan: { userInstallChoice: "DIY" } }],
      "Budget build",
      defaultBudgetSettings,
    );
    const noLabor = calculateBudgetReality(
      [brakeItem],
      "Budget build",
      { ...defaultBudgetSettings, includeLabor: false },
    );
    expect(diy.laborMax).toBe(0);
    expect(noLabor.laborMax).toBe(0);
  });

  it("persists item costs, assumptions, and explicit snapshots", async () => {
    const build = await createBuild({
      name: `BudgetReality ${Date.now()}`,
      vehicleId: "veh-1967-c10",
      vehicleSnapshot: vehicles[0],
      buildGoal: "Budget build",
      recipeTemplateId: recipeId,
      selectedPartIds: [],
    }, ownerId);
    const item = build.timelineItems[0]!;

    await updateTimelineItem(build.id, item.id, {
      userInstallChoice: "SHOP",
    }, ownerId);
    const updatedBudget = await updateItemBudget(build.id, item.id, {
      estimatedPartCost: 650,
      actualPartCost: 590,
      costStatus: "PURCHASED",
      notes: "User-entered test purchase.",
    }, ownerId);
    expect(updatedBudget?.actualPartCost).toBe(590);

    const recalculated = await updateBudgetSettings(build.id, { conservativeMode: true, userOwnsTools: true }, ownerId);
    expect(recalculated?.settings.conservativeMode).toBe(true);
    expect(recalculated?.calculation.listedPartsTotal).toBe(590);
    expect(recalculated?.calculation.toolsMax).toBe(0);

    const snapshot = await saveBudgetSnapshot(build.id, ownerId);
    expect(snapshot?.listedPartsTotal).toBe(590);

    const reloaded = await getBudgetReality(build.id, ownerId);
    expect(reloaded?.snapshots).toHaveLength(1);
    expect(reloaded?.calculation.realisticTotalMax).toBeGreaterThan(590);
  });
});
