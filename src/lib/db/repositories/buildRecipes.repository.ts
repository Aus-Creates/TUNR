import { prisma } from "@/lib/db/client";
import { parseDbJson } from "@/lib/db/json";
import { inferInstallProfileId, type InstallDifficultyLabel, type UserInstallChoice } from "@/lib/installRealism";
import {
  ensureBuildItemBudgetsForBuild,
  mapBuildItemBudget,
  updateBuildItemBudget,
  type BuildItemBudgetDto,
} from "@/lib/db/repositories/budgets.repository";

export type TimelineItemStatus = "NEEDED" | "PLANNED" | "PURCHASED" | "INSTALLED" | "VERIFIED" | "SKIPPED";
export type RecipeItemType = "TASK" | "PART_CATEGORY" | "SERVICE" | "INSPECTION" | "TESTING" | "COSMETIC";

export interface InstallProfileDto {
  id: string;
  partCategory: string;
  difficulty: InstallDifficultyLabel;
  diyScore: number;
  estimatedHoursMin: number;
  estimatedHoursMax: number;
  requiredTools: string[];
  requiredSkills: string[];
  commonProblems: string[];
  safetyNotes: string[];
  shopRecommended: boolean;
  postInstallServices: string[];
}

export interface BuildItemInstallPlanDto {
  id: string;
  userInstallChoice: UserInstallChoice;
  userNotes: string | null;
  installProfileId: string;
  createdAt: string;
  updatedAt: string;
}

export interface BuildRecipeTemplateDto {
  id: string;
  name: string;
  description: string;
  difficulty: string;
  estimatedBudgetMin: number;
  estimatedBudgetMax: number;
  targetUseCase: string;
  stages: Array<{
    id: string;
    name: string;
    order: number;
    description: string;
    items: Array<{
      id: string;
      title: string;
      itemType: RecipeItemType;
      partCategory: string | null;
      requirementLevel: string;
      notes: string | null;
      estimatedCostMin: number | null;
      estimatedCostMax: number | null;
      order: number;
    }>;
  }>;
}

export interface BuildTimelineItemDto {
  id: string;
  buildId: string;
  recipeItemId: string | null;
  title: string;
  type: RecipeItemType;
  stageName: string;
  partCategory: string | null;
  status: TimelineItemStatus;
  order: number;
  estimatedCostMin: number | null;
  estimatedCostMax: number | null;
  notes: string | null;
  installProfile: InstallProfileDto | null;
  installPlan: BuildItemInstallPlanDto | null;
  budget: BuildItemBudgetDto | null;
  createdAt: string;
  updatedAt: string;
}

type RecipeRecord = NonNullable<Awaited<ReturnType<typeof getBuildRecipeTemplate>>>;
type TimelineRecord = NonNullable<Awaited<ReturnType<typeof getTimelineItemRecord>>>;

export const timelineItemInclude = {
  recipeItem: true,
  installPlan: { include: { installProfile: true } },
  budget: true,
} as const;

async function getTimelineItemRecord(id: string) {
  return prisma.buildTimelineItem.findUnique({ where: { id }, include: timelineItemInclude });
}

export function mapBuildRecipeTemplate(record: RecipeRecord): BuildRecipeTemplateDto {
  return {
    id: record.id,
    name: record.name,
    description: record.description,
    difficulty: record.difficulty,
    estimatedBudgetMin: record.estimatedBudgetMin,
    estimatedBudgetMax: record.estimatedBudgetMax,
    targetUseCase: record.targetUseCase,
    stages: record.stages.map((stage) => ({
      id: stage.id,
      name: stage.name,
      order: stage.order,
      description: stage.description,
      items: stage.items.map((item) => ({
        id: item.id,
        title: item.title,
        itemType: item.itemType,
        partCategory: item.partCategory,
        requirementLevel: item.requirementLevel,
        notes: item.notes,
        estimatedCostMin: item.estimatedCostMin,
        estimatedCostMax: item.estimatedCostMax,
        order: item.order,
      })),
    })),
  };
}

export function mapBuildTimelineItem(record: TimelineRecord): BuildTimelineItemDto {
  const installProfile = record.installPlan?.installProfile;
  return {
    id: record.id,
    buildId: record.buildId,
    recipeItemId: record.recipeItemId,
    title: record.title,
    type: record.type,
    stageName: record.stageName,
    partCategory: record.partCategory ?? record.recipeItem?.partCategory ?? null,
    status: record.status,
    order: record.order,
    estimatedCostMin: record.estimatedCostMin,
    estimatedCostMax: record.estimatedCostMax,
    notes: record.notes,
    installProfile: installProfile
      ? {
          id: installProfile.id,
          partCategory: installProfile.partCategory,
          difficulty: installProfile.difficulty,
          diyScore: installProfile.diyScore,
          estimatedHoursMin: installProfile.estimatedHoursMin,
          estimatedHoursMax: installProfile.estimatedHoursMax,
          requiredTools: parseDbJson<string[]>(installProfile.requiredToolsJson, []),
          requiredSkills: parseDbJson<string[]>(installProfile.requiredSkillsJson, []),
          commonProblems: parseDbJson<string[]>(installProfile.commonProblemsJson, []),
          safetyNotes: parseDbJson<string[]>(installProfile.safetyNotesJson, []),
          shopRecommended: installProfile.shopRecommended,
          postInstallServices: parseDbJson<string[]>(installProfile.postInstallServicesJson, []),
        }
      : null,
    installPlan: record.installPlan
      ? {
          id: record.installPlan.id,
          userInstallChoice: record.installPlan.userInstallChoice,
          userNotes: record.installPlan.userNotes,
          installProfileId: record.installPlan.installProfileId,
          createdAt: record.installPlan.createdAt.toISOString(),
          updatedAt: record.installPlan.updatedAt.toISOString(),
        }
      : null,
    budget: record.budget ? mapBuildItemBudget(record.budget) : null,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export async function listBuildRecipeTemplates() {
  const records = await prisma.buildRecipeTemplate.findMany({
    include: {
      stages: {
        orderBy: { order: "asc" },
        include: { items: { orderBy: { order: "asc" } } },
      },
    },
    orderBy: { name: "asc" },
  });
  return records.map(mapBuildRecipeTemplate);
}

export async function getBuildRecipeTemplate(id: string) {
  return prisma.buildRecipeTemplate.findUnique({
    where: { id },
    include: {
      stages: {
        orderBy: { order: "asc" },
        include: { items: { orderBy: { order: "asc" } } },
      },
    },
  });
}

export async function listBuildTimelineItems(buildId: string) {
  await Promise.all([ensureInstallPlansForBuild(buildId), ensureBuildItemBudgetsForBuild(buildId)]);
  const records = await prisma.buildTimelineItem.findMany({
    where: { buildId },
    include: timelineItemInclude,
    orderBy: { order: "asc" },
  });
  return records.map(mapBuildTimelineItem);
}

async function ensureInstallPlanForTimelineItem(input: { buildId: string; timelineItemId: string; title: string; type: RecipeItemType; stageName: string; partCategory?: string | null }) {
  const profileId = inferInstallProfileId(input);
  if (!profileId) {
    await prisma.buildItemInstallPlan.deleteMany({ where: { buildTimelineItemId: input.timelineItemId } });
    return;
  }
  const profile = await prisma.installProfile.findUnique({ where: { id: profileId } });
  if (!profile) return;
  await prisma.buildItemInstallPlan.upsert({
    where: { buildTimelineItemId: input.timelineItemId },
    update: { installProfileId: profile.id },
    create: {
      buildId: input.buildId,
      buildTimelineItemId: input.timelineItemId,
      installProfileId: profile.id,
      userInstallChoice: "NOT_SURE",
    },
  });
}

export async function ensureInstallPlansForBuild(buildId: string) {
  const records = await prisma.buildTimelineItem.findMany({
    where: { buildId },
    include: { recipeItem: true },
  });
  for (const item of records) {
    await ensureInstallPlanForTimelineItem({
      buildId,
      timelineItemId: item.id,
      title: item.title,
      type: item.type,
      stageName: item.stageName,
      partCategory: item.partCategory ?? item.recipeItem?.partCategory ?? null,
    });
  }
}

export async function generateTimelineItemsFromRecipe(buildId: string, recipeTemplateId: string, replaceExisting = false) {
  const [recipe, existingCount] = await Promise.all([
    getBuildRecipeTemplate(recipeTemplateId),
    prisma.buildTimelineItem.count({ where: { buildId } }),
  ]);
  if (!recipe) return [];
  if (existingCount > 0 && !replaceExisting) return listBuildTimelineItems(buildId);
  if (replaceExisting) await prisma.buildTimelineItem.deleteMany({ where: { buildId } });

  const items = recipe.stages.flatMap((stage) =>
    stage.items.map((item) => ({
      buildId,
      recipeItemId: item.id,
      title: item.title,
      type: item.itemType,
      stageName: stage.name,
      partCategory: item.partCategory,
      status: "NEEDED" as const,
      order: stage.order * 100 + item.order,
      estimatedCostMin: item.estimatedCostMin,
      estimatedCostMax: item.estimatedCostMax,
      notes: item.notes,
    })),
  );

  for (const item of items) {
    const created = await prisma.buildTimelineItem.create({ data: item });
    await ensureInstallPlanForTimelineItem({
      buildId,
      timelineItemId: created.id,
      title: created.title,
      type: created.type,
      stageName: created.stageName,
      partCategory: recipe.stages.flatMap((stage) => stage.items).find((recipeItem) => recipeItem.id === created.recipeItemId)?.partCategory ?? null,
    });
  }
  await ensureBuildItemBudgetsForBuild(buildId);
  return listBuildTimelineItems(buildId);
}

export async function createCustomTimelineItem(input: {
  buildId: string;
  title: string;
  type: RecipeItemType;
  stageName: string;
  partCategory?: string | null;
  status?: TimelineItemStatus;
  estimatedCostMin?: number | null;
  estimatedCostMax?: number | null;
  notes?: string | null;
}) {
  const latest = await prisma.buildTimelineItem.findFirst({ where: { buildId: input.buildId }, orderBy: { order: "desc" } });
  const record = await prisma.buildTimelineItem.create({
    data: {
      buildId: input.buildId,
      title: input.title,
      type: input.type,
      stageName: input.stageName,
      partCategory: input.partCategory ?? null,
      status: input.status ?? "NEEDED",
      order: (latest?.order ?? 0) + 10,
      estimatedCostMin: input.estimatedCostMin ?? null,
      estimatedCostMax: input.estimatedCostMax ?? null,
      notes: input.notes ?? null,
    },
  });
  await ensureInstallPlanForTimelineItem({
    buildId: input.buildId,
    timelineItemId: record.id,
    title: record.title,
    type: record.type,
    stageName: record.stageName,
    partCategory: record.partCategory,
  });
  await ensureBuildItemBudgetsForBuild(input.buildId);
  const hydrated = await getTimelineItemRecord(record.id);
  return hydrated ? mapBuildTimelineItem(hydrated) : listBuildTimelineItems(input.buildId).then((items) => items.find((item) => item.id === record.id)!);
}

export async function updateTimelineItem(id: string, input: { status?: TimelineItemStatus; title?: string; partCategory?: string | null; notes?: string | null }) {
  const record = await prisma.buildTimelineItem.update({
    where: { id },
    data: {
      ...(input.status ? { status: input.status } : {}),
      ...(input.title ? { title: input.title } : {}),
      ...(input.partCategory !== undefined ? { partCategory: input.partCategory } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
    },
    include: timelineItemInclude,
  });
  return mapBuildTimelineItem(record);
}

export async function updateTimelineItemBudget(
  buildId: string,
  timelineItemId: string,
  input: {
    estimatedPartCost?: number | null;
    actualPartCost?: number | null;
    costStatus?: "ESTIMATED" | "PURCHASED" | "INSTALLED" | "SKIPPED";
    budgetNotes?: string | null;
  },
) {
  const budget = await updateBuildItemBudget(buildId, timelineItemId, {
    estimatedPartCost: input.estimatedPartCost,
    actualPartCost: input.actualPartCost,
    costStatus: input.costStatus,
    notes: input.budgetNotes,
  });
  if (!budget) return null;
  const hydrated = await getTimelineItemRecord(timelineItemId);
  return hydrated ? mapBuildTimelineItem(hydrated) : null;
}

export async function updateTimelineItemInstallPlan(buildId: string, timelineItemId: string, input: { userInstallChoice?: UserInstallChoice; userNotes?: string | null }) {
  const item = await prisma.buildTimelineItem.findFirst({ where: { id: timelineItemId, buildId }, include: { recipeItem: true } });
  if (!item) return null;
  await ensureInstallPlanForTimelineItem({
    buildId,
    timelineItemId,
    title: item.title,
    type: item.type,
    stageName: item.stageName,
    partCategory: item.partCategory ?? item.recipeItem?.partCategory ?? null,
  });
  const existing = await prisma.buildItemInstallPlan.findUnique({ where: { buildTimelineItemId: timelineItemId } });
  if (!existing) return null;
  await prisma.buildItemInstallPlan.update({
    where: { id: existing.id },
    data: {
      ...(input.userInstallChoice ? { userInstallChoice: input.userInstallChoice } : {}),
      ...(input.userNotes !== undefined ? { userNotes: input.userNotes } : {}),
    },
  });
  const hydrated = await getTimelineItemRecord(timelineItemId);
  return hydrated ? mapBuildTimelineItem(hydrated) : null;
}
