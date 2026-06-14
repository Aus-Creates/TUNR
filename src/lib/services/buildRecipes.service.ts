import { z } from "zod";
import {
  createCustomTimelineItem as createCustomTimelineItemRecord,
  listBuildRecipeTemplates as listBuildRecipeTemplateRecords,
  listBuildTimelineItems as listBuildTimelineItemRecords,
  updateTimelineItem as updateTimelineItemRecord,
  updateTimelineItemBudget,
  updateTimelineItemInstallPlan,
} from "@/lib/db/repositories/buildRecipes.repository";
import { prisma } from "@/lib/db/client";
import { getBuild } from "@/lib/services/builds.service";

export const timelineItemStatusSchema = z.enum(["NEEDED", "PLANNED", "PURCHASED", "INSTALLED", "VERIFIED", "SKIPPED"]);
export const recipeItemTypeSchema = z.enum(["TASK", "PART_CATEGORY", "SERVICE", "INSPECTION", "TESTING", "COSMETIC"]);
export const userInstallChoiceSchema = z.enum(["DIY", "GET_HELP", "SHOP", "ALREADY_INSTALLED", "NOT_SURE"]);
export const budgetCostStatusSchema = z.enum(["ESTIMATED", "PURCHASED", "INSTALLED", "SKIPPED"]);

export const createTimelineItemSchema = z.object({
  title: z.string().trim().min(1).max(160),
  type: recipeItemTypeSchema.default("TASK"),
  stageName: z.string().trim().min(1).max(120),
  partCategory: z.string().trim().min(1).max(120).nullable().optional(),
  status: timelineItemStatusSchema.optional(),
  estimatedCostMin: z.number().int().min(0).max(999999).nullable().optional(),
  estimatedCostMax: z.number().int().min(0).max(999999).nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
});

export const updateTimelineItemSchema = z.object({
  status: timelineItemStatusSchema.optional(),
  title: z.string().trim().min(1).max(160).optional(),
  partCategory: z.string().trim().min(1).max(120).nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
  userInstallChoice: userInstallChoiceSchema.optional(),
  userNotes: z.string().max(1000).nullable().optional(),
  estimatedPartCost: z.number().int().min(0).max(10_000_000).nullable().optional(),
  actualPartCost: z.number().int().min(0).max(10_000_000).nullable().optional(),
  costStatus: budgetCostStatusSchema.optional(),
  budgetNotes: z.string().max(1000).nullable().optional(),
});

export async function listBuildRecipeTemplates() {
  return listBuildRecipeTemplateRecords();
}

export async function listBuildTimelineItems(buildId: string, ownerId: string) {
  const build = await getBuild(buildId, ownerId);
  if (!build) return null;
  return listBuildTimelineItemRecords(buildId);
}

export async function createCustomTimelineItem(buildId: string, payload: unknown, ownerId: string) {
  const build = await getBuild(buildId, ownerId);
  if (!build) return null;
  const input = createTimelineItemSchema.parse(payload);
  return createCustomTimelineItemRecord({ buildId, ...input });
}

export async function updateTimelineItem(buildId: string, itemId: string, payload: unknown, ownerId: string) {
  const build = await getBuild(buildId, ownerId);
  if (!build) return null;
  const item = await prisma.buildTimelineItem.findFirst({ where: { id: itemId, buildId } });
  if (!item) return null;
  const input = updateTimelineItemSchema.parse(payload);
  const hasTimelineChanges = input.status !== undefined || input.title !== undefined || input.partCategory !== undefined || input.notes !== undefined;
  const hasInstallPlanChanges = input.userInstallChoice !== undefined || input.userNotes !== undefined;
  const hasBudgetChanges = input.estimatedPartCost !== undefined
    || input.actualPartCost !== undefined
    || input.costStatus !== undefined
    || input.budgetNotes !== undefined;
  let updated = hasTimelineChanges ? await updateTimelineItemRecord(itemId, input) : null;
  if (hasInstallPlanChanges) {
    updated = await updateTimelineItemInstallPlan(buildId, itemId, {
      userInstallChoice: input.userInstallChoice,
      userNotes: input.userNotes,
    });
  }
  if (hasBudgetChanges) {
    updated = await updateTimelineItemBudget(buildId, itemId, {
      estimatedPartCost: input.estimatedPartCost,
      actualPartCost: input.actualPartCost,
      costStatus: input.costStatus,
      budgetNotes: input.budgetNotes,
    });
  }
  return updated ?? updateTimelineItemRecord(itemId, {});
}
