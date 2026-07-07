import { prisma } from "../src/lib/db/client";
import { ensureDemoUser } from "../src/lib/db/devUser";
import { stringifyJson } from "../src/lib/db/json";
import { hashPassword } from "../src/lib/auth/password";
import { createBuild, updateBuild } from "../src/lib/db/repositories/builds.repository";
import { ensureInstallPlansForBuild, generateTimelineItemsFromRecipe } from "../src/lib/db/repositories/buildRecipes.repository";
import { ensureBuildBudgetSettings, ensureBuildItemBudgetsForBuild } from "../src/lib/db/repositories/budgets.repository";
import { upsertPartRecord } from "../src/lib/db/repositories/parts.repository";
import { upsertVehicleRecord } from "../src/lib/db/repositories/vehicles.repository";
import { buildRecipeTemplates } from "../src/data/buildRecipeTemplates";
import { installProfiles } from "../src/data/installProfiles";
import { dependencyRules, warningRules } from "../src/data/planningRules";
import { buildRecipes } from "../src/data/mock/buildRecipes";
import { manuals } from "../src/data/mock/manuals";
import { parts } from "../src/data/mock/parts";
import { vehicles } from "../src/data/mock/vehicles";
import { evaluateCompatibility } from "../src/lib/compatibilityEngine";
import { seedHondaPilotResearch } from "../src/lib/hondaPilot/seedHondaPilotResearch";
import { evaluateMaintenanceReadiness, type MaintenanceScanAnswers } from "../src/lib/maintenance/maintenanceScanner";
import type { SavedBuildInput } from "../src/lib/db/repositories/builds.repository";
import type { BuildRecipe, Manual } from "../src/types/domain";

async function seedCatalog() {
  await Promise.all(vehicles.map((vehicle) => upsertVehicleRecord(vehicle)));
  await Promise.all(parts.map((part) => upsertPartRecord(part)));
  await Promise.all(
    manuals.map((manual: Manual) =>
      prisma.manualRecord.upsert({
        where: { id: manual.id },
        update: {
          snapshotJson: stringifyJson(manual),
          sourceJson: stringifyJson({ source: "MOCK_DEMO_DATA" }),
        },
        create: {
          id: manual.id,
          snapshotJson: stringifyJson(manual),
          sourceJson: stringifyJson({ source: "MOCK_DEMO_DATA" }),
        },
      }),
    ),
  );
  await Promise.all(
    buildRecipes.map((recipe: BuildRecipe) =>
      prisma.buildRecipeRecord.upsert({
        where: { id: recipe.id },
        update: {
          snapshotJson: stringifyJson(recipe),
          sourceJson: stringifyJson({ source: "MOCK_DEMO_DATA" }),
        },
        create: {
          id: recipe.id,
          snapshotJson: stringifyJson(recipe),
          sourceJson: stringifyJson({ source: "MOCK_DEMO_DATA" }),
        },
      }),
    ),
  );
}

async function seedBuildRecipeTemplates() {
  for (const template of buildRecipeTemplates) {
    const stageCreates = template.stages.map((stage, stageIndex) => ({
      name: stage.name,
      order: stageIndex,
      description: stage.description,
      items: {
        create: stage.items.map((item, itemIndex) => ({
          title: item.title,
          itemType: item.itemType,
          partCategory: item.partCategory ?? null,
          requirementLevel: item.requirementLevel,
          notes: item.notes ?? null,
          estimatedCostMin: item.estimatedCostMin ?? null,
          estimatedCostMax: item.estimatedCostMax ?? null,
          order: itemIndex,
        })),
      },
    }));

    await prisma.buildRecipeTemplate.upsert({
      where: { id: template.id },
      update: {
        name: template.name,
        description: template.description,
        difficulty: template.difficulty,
        estimatedBudgetMin: template.estimatedBudgetMin,
        estimatedBudgetMax: template.estimatedBudgetMax,
        targetUseCase: template.targetUseCase,
        stages: { deleteMany: {}, create: stageCreates },
      },
      create: {
        id: template.id,
        name: template.name,
        description: template.description,
        difficulty: template.difficulty,
        estimatedBudgetMin: template.estimatedBudgetMin,
        estimatedBudgetMax: template.estimatedBudgetMax,
        targetUseCase: template.targetUseCase,
        stages: { create: stageCreates },
      },
    });
  }
}

async function seedInstallProfiles() {
  for (const profile of installProfiles) {
    await prisma.installProfile.upsert({
      where: { id: profile.id },
      update: {
        partCategory: profile.partCategory,
        difficulty: profile.difficulty,
        diyScore: profile.diyScore,
        estimatedHoursMin: profile.estimatedHoursMin,
        estimatedHoursMax: profile.estimatedHoursMax,
        requiredToolsJson: stringifyJson(profile.requiredTools),
        requiredSkillsJson: stringifyJson(profile.requiredSkills),
        commonProblemsJson: stringifyJson(profile.commonProblems),
        safetyNotesJson: stringifyJson(profile.safetyNotes),
        shopRecommended: profile.shopRecommended,
        postInstallServicesJson: stringifyJson(profile.postInstallServices),
      },
      create: {
        id: profile.id,
        partCategory: profile.partCategory,
        difficulty: profile.difficulty,
        diyScore: profile.diyScore,
        estimatedHoursMin: profile.estimatedHoursMin,
        estimatedHoursMax: profile.estimatedHoursMax,
        requiredToolsJson: stringifyJson(profile.requiredTools),
        requiredSkillsJson: stringifyJson(profile.requiredSkills),
        commonProblemsJson: stringifyJson(profile.commonProblems),
        safetyNotesJson: stringifyJson(profile.safetyNotes),
        shopRecommended: profile.shopRecommended,
        postInstallServicesJson: stringifyJson(profile.postInstallServices),
      },
    });
  }
}

async function seedPlanningRules() {
  for (const rule of dependencyRules) {
    await prisma.dependencyRule.upsert({
      where: { id: rule.id },
      update: rule,
      create: rule,
    });
  }
  for (const rule of warningRules) {
    await prisma.warningRule.upsert({
      where: { id: rule.id },
      update: rule,
      create: rule,
    });
  }
}

async function seedDemoBuild(ownerId: string) {
  const existing = await prisma.build.findFirst({
    where: { ownerId, name: "Demo C10 LS Swap Plan", status: { not: "ARCHIVED" } },
  });

  const vehicle = vehicles.find((candidate) => candidate.id === "veh-1967-c10") ?? vehicles[0];
  const selectedParts = parts.filter((part) => ["part-ls-53", "part-4l80e"].includes(part.id));
  const compatibilityResult = evaluateCompatibility(vehicle, selectedParts);
  const input: SavedBuildInput = {
    ownerId,
    name: "Demo C10 LS Swap Plan",
    description: "Seeded saved build showing LS 5.3L + 4L80E required-parts detection.",
    vehicleId: vehicle.id,
    vehicleSnapshot: vehicle,
    buildGoal: "Engine swap",
    recipeTemplateId: "recipe-daily-driver-refresh",
    status: "DRAFT",
    compatibilityResult,
    parts: selectedParts.map((part) => ({
      partId: part.id,
      partSnapshot: part,
      category: part.category,
      compatibilityStatus: part.compatibilityStatus,
      confidenceScore: part.confidenceScore,
    })),
  };

  if (existing) {
    const claimCount = await prisma.fitmentClaim.count({ where: { buildId: existing.id } });
    if (claimCount === 0) await updateBuild(existing.id, input, "Seed claim/evidence sync");
    await prisma.build.update({ where: { id: existing.id }, data: { recipeTemplateId: "recipe-daily-driver-refresh" } });
    const timelineCount = await prisma.buildTimelineItem.count({ where: { buildId: existing.id } });
    if (timelineCount === 0) await generateTimelineItemsFromRecipe(existing.id, "recipe-daily-driver-refresh");
    await Promise.all([
      ensureInstallPlansForBuild(existing.id),
      ensureBuildItemBudgetsForBuild(existing.id),
      ensureBuildBudgetSettings(existing.id),
    ]);
    await seedDemoMaintenanceScan(existing.id);
    return;
  }

  const created = await createBuild(input);
  await Promise.all([
    ensureInstallPlansForBuild(created.id),
    ensureBuildItemBudgetsForBuild(created.id),
    ensureBuildBudgetSettings(created.id),
  ]);
  await seedDemoMaintenanceScan(created.id);
}

async function seedDemoMaintenanceScan(buildId: string) {
  const existing = await prisma.maintenanceScan.count({ where: { buildId } });
  if (existing > 0) return;

  const answers: MaintenanceScanAnswers = {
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
  };
  const result = evaluateMaintenanceReadiness(answers);
  await prisma.maintenanceScan.create({
    data: {
      buildId,
      ...answers,
      resultStatus: result.resultStatus,
      summary: result.summary,
      keyIssuesJson: stringifyJson(result.keyIssues),
      recommendedNextStepsJson: stringifyJson(result.recommendedNextSteps),
      answeredQuestionCount: result.answeredQuestionCount,
      skippedQuestionCount: result.skippedQuestionCount,
    },
  });
}

async function main() {
  const user = await ensureDemoUser();
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await hashPassword(process.env.DEMO_ADMIN_PASSWORD ?? "tunr-demo-admin"),
      emailVerifiedAt: new Date(),
      role: "ADMIN",
    },
  });
  await seedCatalog();
  await seedBuildRecipeTemplates();
  await seedInstallProfiles();
  await seedPlanningRules();
  const hondaPilotSummary = await seedHondaPilotResearch();
  await seedDemoBuild(user.id);
  console.log("Seeded TUNR demo user, catalog records, planning rules, Honda Pilot research data, and saved build.", hondaPilotSummary);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
