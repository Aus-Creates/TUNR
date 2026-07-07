import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { vehicles } from "@/data/mock/vehicles";
import { calculateBudgetReality, defaultBudgetSettings, type BudgetCalculationItem } from "@/lib/budget/budgetReality";
import { prisma } from "@/lib/db/client";
import { stringifyJson } from "@/lib/db/json";
import { createBuild } from "@/lib/services/builds.service";
import { getBudgetReality, saveBudgetSnapshot, updateBudgetSettings, updateItemBudget } from "@/lib/services/budgets.service";
import { updateTimelineItem } from "@/lib/services/buildRecipes.service";
import { saveToolInventoryForBuild } from "@/lib/services/toolInventories.service";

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
    requiredTools: ["jack stands", "socket set", "torque wrench"],
    commonProblems: ["seized hardware"],
    safetyNotes: ["Brakes are safety-critical."],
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

  it("uses entered tool inventory to reduce missing-tool buffers", () => {
    const missingTools = calculateBudgetReality(
      [{ ...brakeItem, installPlan: { userInstallChoice: "DIY" } }],
      "Budget build",
      defaultBudgetSettings,
      [],
    );
    const hasTools = calculateBudgetReality(
      [{ ...brakeItem, installPlan: { userInstallChoice: "DIY" } }],
      "Budget build",
      defaultBudgetSettings,
      ["jack stands", "socket set", "torque wrench"],
    );

    expect(missingTools.toolsMax).toBeGreaterThan(0);
    expect(hasTools.toolsMax).toBe(0);
    expect(hasTools.toolInventory.missingRequiredTools).toHaveLength(0);
  });

  it("applies custom buy estimates for missing tool assumptions", () => {
    const item = { ...brakeItem, installPlan: { userInstallChoice: "DIY" as const } };
    const defaultEstimate = calculateBudgetReality([item], "Budget build", defaultBudgetSettings, []);
    const customBuy = calculateBudgetReality(
      [item],
      "Budget build",
      {
        ...defaultBudgetSettings,
        toolCostOverrides: [{
          tool: "torque wrench",
          strategy: "BUY",
          costMin: 10,
          costMax: 20,
          notes: "Used local deal.",
        }],
      },
      [],
    );

    const torqueAssumption = customBuy.toolInventory.assumptions.find((assumption) => assumption.tool === "torque wrench");
    expect(torqueAssumption).toMatchObject({
      strategy: "BUY",
      min: 10,
      max: 20,
      source: "USER_OVERRIDE",
    });
    expect(customBuy.toolsMax).toBeLessThan(defaultEstimate.toolsMax);
  });

  it("uses rental defaults and zero-cost coverage assumptions for missing tools", () => {
    const item = { ...brakeItem, installPlan: { userInstallChoice: "DIY" as const } };
    const rentTorque = calculateBudgetReality(
      [item],
      "Budget build",
      {
        ...defaultBudgetSettings,
        toolCostOverrides: [{
          tool: "torque wrench",
          strategy: "RENT",
          costMin: null,
          costMax: null,
          notes: null,
        }],
      },
      [],
    );
    const ownedTorque = calculateBudgetReality(
      [item],
      "Budget build",
      {
        ...defaultBudgetSettings,
        toolCostOverrides: [{
          tool: "torque wrench",
          strategy: "OWNED",
          costMin: null,
          costMax: null,
          notes: null,
        }],
      },
      [],
    );

    const rentalAssumption = rentTorque.toolInventory.assumptions.find((assumption) => assumption.tool === "torque wrench");
    const ownedAssumption = ownedTorque.toolInventory.assumptions.find((assumption) => assumption.tool === "torque wrench");
    expect(rentalAssumption).toMatchObject({ strategy: "RENT", source: "USER_OVERRIDE" });
    expect(rentalAssumption?.max).toBeLessThan(180);
    expect(ownedAssumption).toMatchObject({ strategy: "OWNED", min: 0, max: 0, source: "USER_OVERRIDE" });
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

  it("persists tool cost assumptions in build budget settings", async () => {
    const build = await createBuild({
      name: `BudgetReality ${Date.now()} tool overrides`,
      vehicleId: "veh-1967-c10",
      vehicleSnapshot: vehicles[0],
      buildGoal: "Budget build",
      recipeTemplateId: recipeId,
      selectedPartIds: [],
    }, ownerId);
    const item = build.timelineItems[0]!;
    await updateTimelineItem(build.id, item.id, { userInstallChoice: "DIY" }, ownerId);

    const updated = await updateBudgetSettings(build.id, {
      toolCostOverrides: [{
        tool: "torque wrench",
        strategy: "BORROW",
        costMin: 0,
        costMax: 0,
        notes: "Borrow from neighbor.",
      }],
    }, ownerId);

    expect(updated?.settings.toolCostOverrides[0]).toMatchObject({
      tool: "torque wrench",
      strategy: "BORROW",
      costMin: 0,
      costMax: 0,
      notes: "Borrow from neighbor.",
    });
    const reloaded = await getBudgetReality(build.id, ownerId);
    expect(reloaded?.calculation.toolInventory.assumptions.find((assumption) => assumption.tool === "torque wrench")).toMatchObject({
      strategy: "BORROW",
      min: 0,
      max: 0,
      source: "USER_OVERRIDE",
    });
  });

  it("persists build tool inventory and feeds Budget Reality missing-tool estimates", async () => {
    const build = await createBuild({
      name: `BudgetReality ${Date.now()} tools`,
      vehicleId: "veh-1967-c10",
      vehicleSnapshot: vehicles[0],
      buildGoal: "Budget build",
      recipeTemplateId: recipeId,
      selectedPartIds: [],
    }, ownerId);
    const item = build.timelineItems[0]!;
    await updateTimelineItem(build.id, item.id, { userInstallChoice: "DIY" }, ownerId);
    await updateItemBudget(build.id, item.id, {
      estimatedPartCost: 400,
      costStatus: "ESTIMATED",
    }, ownerId);

    const withoutTools = await getBudgetReality(build.id, ownerId);
    expect(withoutTools?.calculation.toolsMax).toBeGreaterThan(0);

    const inventory = await saveToolInventoryForBuild(build.id, ownerId, {
      tools: ["jack stands", "socket set", "torque wrench"],
      saveAsDefault: true,
    });
    expect(inventory?.source).toBe("BUILD");

    const withTools = await getBudgetReality(build.id, ownerId);
    expect(withTools?.toolInventory?.tools).toContain("torque wrench");
    expect(withTools?.calculation.toolsMax).toBe(0);
    expect(withTools?.calculation.toolInventory.missingRequiredTools).toHaveLength(0);
  });
});
