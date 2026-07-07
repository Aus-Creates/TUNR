import { prisma } from "@/lib/db/client";
import { parseDbJson, stringifyJson } from "@/lib/db/json";
import { getEffectiveToolInventory, type ToolInventoryDto } from "@/lib/db/repositories/toolInventories.repository";
import {
  calculateBudgetReality,
  defaultBudgetSettings,
  normalizeToolCostOverrides,
  type BudgetCalculationResult,
  type BudgetCostStatus,
  type BudgetSettingsInput,
} from "@/lib/budget/budgetReality";

export interface BuildItemBudgetDto {
  id: string;
  estimatedPartCost: number | null;
  actualPartCost: number | null;
  costStatus: BudgetCostStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BuildBudgetSettingsDto extends BudgetSettingsInput {
  id: string;
  buildId: string;
  createdAt: string;
  updatedAt: string;
}

export interface BudgetEstimateDto extends BudgetCalculationResult {
  id: string;
  buildId: string;
  settings: BudgetSettingsInput;
  createdAt: string;
}

export function mapBuildItemBudget(record: {
  id: string;
  estimatedPartCost: number | null;
  actualPartCost: number | null;
  costStatus: BudgetCostStatus;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}): BuildItemBudgetDto {
  return {
    id: record.id,
    estimatedPartCost: record.estimatedPartCost,
    actualPartCost: record.actualPartCost,
    costStatus: record.costStatus,
    notes: record.notes,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function mapSettings(record: {
  id: string;
  buildId: string;
  includeLabor: boolean;
  includeTools: boolean;
  includeConsumables: boolean;
  conservativeMode: boolean;
  userOwnsTools: boolean;
  hasFriendHelp: boolean;
  worksAtShop: boolean;
  toolCostOverridesJson: string;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}): BuildBudgetSettingsDto {
  return {
    id: record.id,
    buildId: record.buildId,
    includeLabor: record.includeLabor,
    includeTools: record.includeTools,
    includeConsumables: record.includeConsumables,
    conservativeMode: record.conservativeMode,
    userOwnsTools: record.userOwnsTools,
    hasFriendHelp: record.hasFriendHelp,
    worksAtShop: record.worksAtShop,
    toolCostOverrides: normalizeToolCostOverrides(parseDbJson(record.toolCostOverridesJson, [])),
    notes: record.notes,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function settingsCreateData(buildId: string, input: Partial<BudgetSettingsInput> = {}) {
  const settings = { ...defaultBudgetSettings, ...input };
  return {
    buildId,
    includeLabor: settings.includeLabor,
    includeTools: settings.includeTools,
    includeConsumables: settings.includeConsumables,
    conservativeMode: settings.conservativeMode,
    userOwnsTools: settings.userOwnsTools,
    hasFriendHelp: settings.hasFriendHelp,
    worksAtShop: settings.worksAtShop,
    toolCostOverridesJson: stringifyJson(normalizeToolCostOverrides(settings.toolCostOverrides)),
    notes: settings.notes,
  };
}

export async function ensureBuildBudgetSettings(buildId: string) {
  return prisma.buildBudgetSettings.upsert({
    where: { buildId },
    update: {},
    create: settingsCreateData(buildId),
  });
}

export async function ensureBuildItemBudgetsForBuild(buildId: string) {
  const items = await prisma.buildTimelineItem.findMany({ where: { buildId }, select: { id: true } });
  await Promise.all(
    items.map((item) =>
      prisma.buildItemBudget.upsert({
        where: { buildTimelineItemId: item.id },
        update: {},
        create: {
          buildId,
          buildTimelineItemId: item.id,
          costStatus: "ESTIMATED",
        },
      }),
    ),
  );
}

export async function updateBuildItemBudget(
  buildId: string,
  buildTimelineItemId: string,
  input: {
    estimatedPartCost?: number | null;
    actualPartCost?: number | null;
    costStatus?: BudgetCostStatus;
    notes?: string | null;
  },
) {
  const item = await prisma.buildTimelineItem.findFirst({ where: { id: buildTimelineItemId, buildId } });
  if (!item) return null;
  const record = await prisma.buildItemBudget.upsert({
    where: { buildTimelineItemId },
    update: {
      ...(input.estimatedPartCost !== undefined ? { estimatedPartCost: input.estimatedPartCost } : {}),
      ...(input.actualPartCost !== undefined ? { actualPartCost: input.actualPartCost } : {}),
      ...(input.costStatus ? { costStatus: input.costStatus } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
    },
    create: {
      buildId,
      buildTimelineItemId,
      estimatedPartCost: input.estimatedPartCost ?? null,
      actualPartCost: input.actualPartCost ?? null,
      costStatus: input.costStatus ?? "ESTIMATED",
      notes: input.notes ?? null,
    },
  });
  return mapBuildItemBudget(record);
}

export async function updateBuildBudgetSettings(buildId: string, input: Partial<BudgetSettingsInput>) {
  const record = await prisma.buildBudgetSettings.upsert({
    where: { buildId },
    update: {
      ...(input.includeLabor !== undefined ? { includeLabor: input.includeLabor } : {}),
      ...(input.includeTools !== undefined ? { includeTools: input.includeTools } : {}),
      ...(input.includeConsumables !== undefined ? { includeConsumables: input.includeConsumables } : {}),
      ...(input.conservativeMode !== undefined ? { conservativeMode: input.conservativeMode } : {}),
      ...(input.userOwnsTools !== undefined ? { userOwnsTools: input.userOwnsTools } : {}),
      ...(input.hasFriendHelp !== undefined ? { hasFriendHelp: input.hasFriendHelp } : {}),
      ...(input.worksAtShop !== undefined ? { worksAtShop: input.worksAtShop } : {}),
      ...(input.toolCostOverrides !== undefined ? { toolCostOverridesJson: stringifyJson(normalizeToolCostOverrides(input.toolCostOverrides)) } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
    },
    create: settingsCreateData(buildId, input),
  });
  return mapSettings(record);
}

async function calculateCurrentBudget(buildId: string) {
  await Promise.all([ensureBuildBudgetSettings(buildId), ensureBuildItemBudgetsForBuild(buildId)]);
  const build = await prisma.build.findUnique({
    where: { id: buildId },
    include: {
      budgetSettings: true,
      timelineItems: {
        orderBy: { order: "asc" },
        include: {
          recipeItem: true,
          budget: true,
          installPlan: { include: { installProfile: true } },
        },
      },
    },
  });
  if (!build?.budgetSettings) return null;

  const settings = mapSettings(build.budgetSettings);
  const toolInventory = await getEffectiveToolInventory(buildId, build.ownerId);
  const calculation = calculateBudgetReality(
    build.timelineItems.map((item) => ({
      id: item.id,
      title: item.title,
      type: item.type,
      stageName: item.stageName,
      status: item.status,
      partCategory: item.partCategory ?? item.recipeItem?.partCategory ?? null,
      budget: item.budget
        ? {
            estimatedPartCost: item.budget.estimatedPartCost,
            actualPartCost: item.budget.actualPartCost,
            costStatus: item.budget.costStatus,
            notes: item.budget.notes,
          }
        : null,
      installPlan: item.installPlan ? { userInstallChoice: item.installPlan.userInstallChoice } : null,
      installProfile: item.installPlan?.installProfile
        ? {
            partCategory: item.installPlan.installProfile.partCategory,
            difficulty: item.installPlan.installProfile.difficulty,
            estimatedHoursMin: item.installPlan.installProfile.estimatedHoursMin,
            estimatedHoursMax: item.installPlan.installProfile.estimatedHoursMax,
            requiredTools: parseDbJson<string[]>(item.installPlan.installProfile.requiredToolsJson, []),
            commonProblems: parseDbJson<string[]>(item.installPlan.installProfile.commonProblemsJson, []),
            safetyNotes: parseDbJson<string[]>(item.installPlan.installProfile.safetyNotesJson, []),
            shopRecommended: item.installPlan.installProfile.shopRecommended,
            postInstallServices: parseDbJson<string[]>(item.installPlan.installProfile.postInstallServicesJson, []),
          }
        : null,
    })),
    build.buildGoal,
    settings,
    toolInventory?.tools ?? [],
  );
  const unresolvedDependencies = await prisma.buildDependencyFinding.findMany({
    where: {
      buildId,
      status: "MISSING",
      triggerBuildItem: { status: { not: "SKIPPED" } },
      dependencyRule: { requirementLevel: { in: ["REQUIRED", "RECOMMENDED"] } },
    },
    include: { dependencyRule: true, triggerBuildItem: true },
  });
  if (unresolvedDependencies.length > 0) {
    calculation.missingCosts = [
      ...calculation.missingCosts,
      ...unresolvedDependencies.map((finding) =>
        `${finding.dependencyRule.requirementLevel.toLowerCase()} dependency not priced: ${finding.dependencyRule.dependencyTitle} for ${finding.triggerBuildItem.title}.`,
      ),
    ];
  }
  return { settings, calculation, toolInventory };
}

function mapEstimate(record: {
  id: string;
  buildId: string;
  listedPartsTotal: number;
  maintenanceFirstTotal: number;
  supportPartsMin: number;
  supportPartsMax: number;
  toolsMin: number;
  toolsMax: number;
  consumablesMin: number;
  consumablesMax: number;
  laborMin: number;
  laborMax: number;
  serviceMin: number;
  serviceMax: number;
  bufferMin: number;
  bufferMax: number;
  realisticTotalMin: number;
  realisticTotalMax: number;
  biggestCostDriversJson: string;
  missingCostsJson: string;
  breakdownJson: string;
  settingsSnapshotJson: string;
  createdAt: Date;
}): BudgetEstimateDto {
  const extraCostMin = record.supportPartsMin + record.toolsMin + record.consumablesMin + record.laborMin + record.serviceMin + record.bufferMin;
  const extraCostMax = record.supportPartsMax + record.toolsMax + record.consumablesMax + record.laborMax + record.serviceMax + record.bufferMax;
  const settingsSnapshot = {
    ...defaultBudgetSettings,
    ...parseDbJson<Partial<BudgetSettingsInput> & {
      toolInventory?: ToolInventoryDto | null;
      toolCostAssumptions?: BudgetCalculationResult["toolInventory"]["assumptions"];
    }>(record.settingsSnapshotJson, defaultBudgetSettings),
  };
  return {
    id: record.id,
    buildId: record.buildId,
    listedPartsTotal: record.listedPartsTotal,
    maintenanceFirstTotal: record.maintenanceFirstTotal,
    supportPartsMin: record.supportPartsMin,
    supportPartsMax: record.supportPartsMax,
    toolsMin: record.toolsMin,
    toolsMax: record.toolsMax,
    consumablesMin: record.consumablesMin,
    consumablesMax: record.consumablesMax,
    laborMin: record.laborMin,
    laborMax: record.laborMax,
    serviceMin: record.serviceMin,
    serviceMax: record.serviceMax,
    bufferMin: record.bufferMin,
    bufferMax: record.bufferMax,
    extraCostMin,
    extraCostMax,
    realisticTotalMin: record.realisticTotalMin,
    realisticTotalMax: record.realisticTotalMax,
    biggestCostDrivers: parseDbJson(record.biggestCostDriversJson, []),
    missingCosts: parseDbJson(record.missingCostsJson, []),
    toolInventory: {
      selectedTools: settingsSnapshot.toolInventory?.tools ?? [],
      missingRequiredTools: [],
      missingRecommendedTools: [],
      assumptions: settingsSnapshot.toolCostAssumptions ?? [],
    },
    breakdown: parseDbJson(record.breakdownJson, { byStage: [], byCategory: [], byStatus: [], byInstallChoice: [], items: [] }),
    settings: settingsSnapshot,
    createdAt: record.createdAt.toISOString(),
  };
}

export async function getBuildBudgetReality(buildId: string) {
  const current = await calculateCurrentBudget(buildId);
  if (!current) return null;
  const snapshots = await prisma.budgetEstimate.findMany({
    where: { buildId },
    orderBy: { createdAt: "desc" },
    take: 12,
  });
  return {
    settings: current.settings,
    calculation: current.calculation,
    toolInventory: current.toolInventory,
    snapshots: snapshots.map(mapEstimate),
  };
}

export async function createBudgetEstimateSnapshot(buildId: string) {
  const current = await calculateCurrentBudget(buildId);
  if (!current) return null;
  const result = current.calculation;
  const record = await prisma.budgetEstimate.create({
    data: {
      buildId,
      listedPartsTotal: result.listedPartsTotal,
      maintenanceFirstTotal: result.maintenanceFirstTotal,
      supportPartsMin: result.supportPartsMin,
      supportPartsMax: result.supportPartsMax,
      toolsMin: result.toolsMin,
      toolsMax: result.toolsMax,
      consumablesMin: result.consumablesMin,
      consumablesMax: result.consumablesMax,
      laborMin: result.laborMin,
      laborMax: result.laborMax,
      serviceMin: result.serviceMin,
      serviceMax: result.serviceMax,
      bufferMin: result.bufferMin,
      bufferMax: result.bufferMax,
      realisticTotalMin: result.realisticTotalMin,
      realisticTotalMax: result.realisticTotalMax,
      biggestCostDriversJson: stringifyJson(result.biggestCostDrivers),
      missingCostsJson: stringifyJson(result.missingCosts),
      breakdownJson: stringifyJson(result.breakdown),
      settingsSnapshotJson: stringifyJson({
        ...current.settings,
        toolInventory: current.toolInventory,
        toolCostAssumptions: result.toolInventory.assumptions,
      }),
    },
  });
  return mapEstimate(record);
}
