import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { vehicles } from "@/data/mock/vehicles";
import { prisma } from "@/lib/db/client";
import { stringifyJson } from "@/lib/db/json";
import { createBuild, getBuild } from "@/lib/services/builds.service";
import { createCustomTimelineItem, listBuildRecipeTemplates, updateTimelineItem } from "@/lib/services/buildRecipes.service";

let ownerId: string;
const recipeId = "recipe-vitest-starter";

function testName(label: string) {
  return `RecipeMode ${label} ${Date.now()} ${Math.random().toString(16).slice(2)}`;
}

beforeAll(async () => {
  const user = await prisma.user.upsert({
    where: { email: "vitest-recipe-owner@buildfit.local" },
    update: { role: "USER" },
    create: { email: "vitest-recipe-owner@buildfit.local", role: "USER" },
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
      requiredToolsJson: stringifyJson(["jack stands", "socket set", "torque wrench"]),
      requiredSkillsJson: stringifyJson(["safe lifting", "brake basics"]),
      commonProblemsJson: stringifyJson(["seized slide pins", "noise from poor bedding"]),
      safetyNotesJson: stringifyJson(["Brakes are safety-critical. Get help if unsure."]),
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
      requiredToolsJson: stringifyJson(["jack stands", "socket set", "torque wrench"]),
      requiredSkillsJson: stringifyJson(["safe lifting", "brake basics"]),
      commonProblemsJson: stringifyJson(["seized slide pins", "noise from poor bedding"]),
      safetyNotesJson: stringifyJson(["Brakes are safety-critical. Get help if unsure."]),
      shopRecommended: false,
      postInstallServicesJson: stringifyJson(["brake bed-in", "test drive carefully"]),
    },
  });
  await prisma.buildRecipeTemplate.upsert({
    where: { id: recipeId },
    update: {
      name: "Vitest Starter Recipe",
      description: "Generic test recipe.",
      difficulty: "Beginner",
      estimatedBudgetMin: 100,
      estimatedBudgetMax: 500,
      targetUseCase: "Testing",
      stages: {
        deleteMany: {},
        create: [
          {
            name: "Stage 0: Safety",
            order: 0,
            description: "Safety first.",
            items: {
              create: [
                {
                  title: "Brake category review",
                  itemType: "PART_CATEGORY",
                  partCategory: "Brakes",
                  requirementLevel: "REQUIRED",
                  estimatedCostMin: 100,
                  estimatedCostMax: 300,
                  order: 0,
                },
                {
                  title: "Tire condition check",
                  itemType: "INSPECTION",
                  partCategory: "Tires",
                  requirementLevel: "REQUIRED",
                  estimatedCostMin: 0,
                  estimatedCostMax: 40,
                  order: 1,
                },
              ],
            },
          },
        ],
      },
    },
    create: {
      id: recipeId,
      name: "Vitest Starter Recipe",
      description: "Generic test recipe.",
      difficulty: "Beginner",
      estimatedBudgetMin: 100,
      estimatedBudgetMax: 500,
      targetUseCase: "Testing",
      stages: {
        create: [
          {
            name: "Stage 0: Safety",
            order: 0,
            description: "Safety first.",
            items: {
              create: [
                {
                  title: "Brake category review",
                  itemType: "PART_CATEGORY",
                  partCategory: "Brakes",
                  requirementLevel: "REQUIRED",
                  estimatedCostMin: 100,
                  estimatedCostMax: 300,
                  order: 0,
                },
                {
                  title: "Tire condition check",
                  itemType: "INSPECTION",
                  partCategory: "Tires",
                  requirementLevel: "REQUIRED",
                  estimatedCostMin: 0,
                  estimatedCostMax: 40,
                  order: 1,
                },
              ],
            },
          },
        ],
      },
    },
  });
});

afterAll(async () => {
  await prisma.build.deleteMany({ where: { name: { startsWith: "RecipeMode" } } });
  await prisma.buildRecipeTemplate.deleteMany({ where: { id: recipeId } });
  await prisma.user.deleteMany({ where: { email: "vitest-recipe-owner@buildfit.local" } });
  await prisma.$disconnect();
});

describe("Build Recipe Mode", () => {
  it("lists generic build recipe templates", async () => {
    const recipes = await listBuildRecipeTemplates();
    const recipe = recipes.find((candidate) => candidate.id === recipeId);
    expect(recipe?.stages[0]?.items[0]?.title).toBe("Brake category review");
    expect(recipe?.stages[0]?.items[0]?.partCategory).toBe("Brakes");
  });

  it("creates editable timeline items when a build starts from a recipe", async () => {
    const build = await createBuild({
      name: testName("create"),
      vehicleId: "veh-1967-c10",
      vehicleSnapshot: vehicles[0],
      buildGoal: "Budget build",
      recipeTemplateId: recipeId,
      selectedPartIds: [],
    }, ownerId);

    expect(build.recipeTemplate?.id).toBe(recipeId);
    expect(build.timelineItems).toHaveLength(2);
    expect(build.timelineItems[0]?.title).toBe("Brake category review");
    expect(build.timelineItems[0]?.status).toBe("NEEDED");
    expect(build.timelineItems[0]?.installProfile?.id).toBe("install-brake-pads-rotors");
    expect(build.timelineItems[0]?.installPlan?.userInstallChoice).toBe("NOT_SURE");
  });

  it("updates timeline item status and supports custom items", async () => {
    const build = await createBuild({
      name: testName("edit"),
      vehicleId: "veh-1967-c10",
      vehicleSnapshot: vehicles[0],
      buildGoal: "Budget build",
      recipeTemplateId: recipeId,
      selectedPartIds: [],
    }, ownerId);

    const firstItem = build.timelineItems[0]!;
    const updated = await updateTimelineItem(build.id, firstItem.id, { status: "PLANNED" }, ownerId);
    expect(updated?.status).toBe("PLANNED");

    const installPlan = await updateTimelineItem(build.id, firstItem.id, { userInstallChoice: "SHOP" }, ownerId);
    expect(installPlan?.installPlan?.userInstallChoice).toBe("SHOP");

    const custom = await createCustomTimelineItem(build.id, {
      title: "Custom shakedown drive",
      type: "TESTING",
      stageName: "Stage 1: Testing",
      status: "NEEDED",
    }, ownerId);
    expect(custom?.title).toBe("Custom shakedown drive");

    const reloaded = await getBuild(build.id, ownerId);
    expect(reloaded?.timelineItems.some((item) => item.title === "Custom shakedown drive")).toBe(true);
    expect(reloaded?.timelineItems.some((item) => item.status === "PLANNED")).toBe(true);
    expect(reloaded?.timelineItems.find((item) => item.id === firstItem.id)?.installPlan?.userInstallChoice).toBe("SHOP");
  });
});
