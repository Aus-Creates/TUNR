import { z } from "zod";
import {
  createBudgetEstimateSnapshot,
  getBuildBudgetReality,
  updateBuildItemBudget,
  updateBuildBudgetSettings,
} from "@/lib/db/repositories/budgets.repository";
import { prisma } from "@/lib/db/client";
import { getBuild } from "@/lib/services/builds.service";

export const toolCostStrategySchema = z.enum(["DEFAULT", "BUY", "RENT", "BORROW", "OWNED", "SHOP_HANDLED"]);

export const toolCostOverrideSchema = z.object({
  tool: z.string().trim().min(1).max(80),
  strategy: toolCostStrategySchema,
  costMin: z.number().int().min(0).max(50_000).nullable().optional(),
  costMax: z.number().int().min(0).max(50_000).nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
}).transform((override) => ({
  ...override,
  costMin: override.costMin ?? null,
  costMax: override.costMax ?? null,
  notes: override.notes ?? null,
}));

export const budgetSettingsSchema = z.object({
  includeLabor: z.boolean().optional(),
  includeTools: z.boolean().optional(),
  includeConsumables: z.boolean().optional(),
  conservativeMode: z.boolean().optional(),
  userOwnsTools: z.boolean().optional(),
  hasFriendHelp: z.boolean().optional(),
  worksAtShop: z.boolean().optional(),
  toolCostOverrides: z.array(toolCostOverrideSchema).max(80).optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
});

export const buildItemBudgetSchema = z.object({
  estimatedPartCost: z.number().int().min(0).max(10_000_000).nullable().optional(),
  actualPartCost: z.number().int().min(0).max(10_000_000).nullable().optional(),
  costStatus: z.enum(["ESTIMATED", "PURCHASED", "INSTALLED", "SKIPPED"]).optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
});

export async function getBudgetReality(buildId: string, ownerId: string) {
  const build = await getBuild(buildId, ownerId);
  if (!build) return null;
  return getBuildBudgetReality(buildId);
}

export async function updateBudgetSettings(buildId: string, payload: unknown, ownerId: string) {
  const build = await getBuild(buildId, ownerId);
  if (!build) return null;
  const input = budgetSettingsSchema.parse(payload);
  await updateBuildBudgetSettings(buildId, input);
  return getBuildBudgetReality(buildId);
}

export async function saveBudgetSnapshot(buildId: string, ownerId: string) {
  const build = await getBuild(buildId, ownerId);
  if (!build) return null;
  return createBudgetEstimateSnapshot(buildId);
}

export async function updateItemBudget(buildId: string, itemId: string, payload: unknown, ownerId: string) {
  const ownedBuild = await prisma.build.findFirst({ where: { id: buildId, ownerId }, select: { id: true } });
  if (!ownedBuild) return null;
  const input = buildItemBudgetSchema.parse(payload);
  return updateBuildItemBudget(buildId, itemId, input);
}
