import { defaultBudgetSettings, normalizeToolCostOverrides, type BudgetSettingsInput } from "@/lib/budget/budgetReality";
import { prisma } from "@/lib/db/client";
import { parseDbJson } from "@/lib/db/json";
import type { SavedBuildDto } from "@/lib/db/repositories/builds.repository";
import { listBuilds } from "@/lib/services/builds.service";
import {
  getGarageBuildSummary,
  type GarageBuildSummary,
  type GaragePlanningSummaryInput,
  type GarageShareLinkSummary,
  type GarageToolInventorySummaryInput,
} from "@/lib/garage/garageSummary";
import { normalizeToolInventory } from "@/lib/toolAwareDifficulty";
import { getBuild } from "@/lib/services/builds.service";

export interface GarageBuildDto {
  build: SavedBuildDto;
  garageSummary: GarageBuildSummary;
  shareLinks: GarageShareLinkSummary[];
  toolInventory: GarageToolInventorySummaryInput;
}

type DependencyFindingSummary = {
  buildId: string;
  status: string;
  dependencyRule: { requirementLevel: string };
};

type PlanningWarningSummary = {
  buildId: string;
  status: string;
  warningRule: { severity: string; warningType: string };
};

function mapBudgetSettings(record?: {
  includeLabor: boolean;
  includeTools: boolean;
  includeConsumables: boolean;
  conservativeMode: boolean;
  userOwnsTools: boolean;
  hasFriendHelp: boolean;
  worksAtShop: boolean;
  toolCostOverridesJson: string;
  notes: string | null;
} | null): BudgetSettingsInput {
  if (!record) return defaultBudgetSettings;
  return {
    includeLabor: record.includeLabor,
    includeTools: record.includeTools,
    includeConsumables: record.includeConsumables,
    conservativeMode: record.conservativeMode,
    userOwnsTools: record.userOwnsTools,
    hasFriendHelp: record.hasFriendHelp,
    worksAtShop: record.worksAtShop,
    toolCostOverrides: normalizeToolCostOverrides(parseDbJson(record.toolCostOverridesJson, [])),
    notes: record.notes,
  };
}

function mapToolInventory(input: {
  buildId: string;
  ownerId: string;
  buildToolsJson?: string | null;
  buildUpdatedAt?: Date | null;
  userToolsJson?: string | null;
  userUpdatedAt?: Date | null;
}): GarageToolInventorySummaryInput {
  if (input.buildToolsJson) {
    return {
      tools: normalizeToolInventory(parseDbJson<string[]>(input.buildToolsJson, [])),
      source: "BUILD",
      updatedAt: input.buildUpdatedAt?.toISOString() ?? null,
    };
  }
  if (input.userToolsJson) {
    return {
      tools: normalizeToolInventory(parseDbJson<string[]>(input.userToolsJson, [])),
      source: "USER_DEFAULT",
      updatedAt: input.userUpdatedAt?.toISOString() ?? null,
    };
  }
  return {
    tools: [],
    source: "EMPTY",
    updatedAt: null,
  };
}

function mapShareLink(link: {
  id: string;
  shareId: string;
  isEnabled: boolean;
  createdAt: Date;
}): GarageShareLinkSummary {
  return {
    id: link.id,
    shareId: link.shareId,
    isEnabled: link.isEnabled,
    createdAt: link.createdAt.toISOString(),
  };
}

function emptyPlanningSummary(): GaragePlanningSummaryInput {
  return {
    requiredMissing: 0,
    recommended: 0,
    activeWarnings: 0,
    criticalWarnings: 0,
    unknownFitment: 0,
  };
}

async function listDependencyFindingsForBuilds(buildIds: string[]): Promise<DependencyFindingSummary[]> {
  const delegate = prisma.buildDependencyFinding as unknown as
    | { findMany: (args: unknown) => Promise<DependencyFindingSummary[]> }
    | undefined;
  if (!delegate?.findMany || buildIds.length === 0) return [];
  try {
    return await delegate.findMany({
      where: {
        buildId: { in: buildIds },
        triggerBuildItem: { status: { not: "SKIPPED" } },
      },
      include: { dependencyRule: { select: { requirementLevel: true } } },
    });
  } catch {
    return [];
  }
}

async function listPlanningWarningsForBuilds(buildIds: string[]): Promise<PlanningWarningSummary[]> {
  const delegate = prisma.buildPlanningWarning as unknown as
    | { findMany: (args: unknown) => Promise<PlanningWarningSummary[]> }
    | undefined;
  if (!delegate?.findMany || buildIds.length === 0) return [];
  try {
    return await delegate.findMany({
      where: {
        buildId: { in: buildIds },
        triggerBuildItem: { status: { not: "SKIPPED" } },
      },
      include: { warningRule: { select: { severity: true, warningType: true } } },
    });
  } catch {
    return [];
  }
}

export async function listGarageBuilds(ownerId: string): Promise<GarageBuildDto[]> {
  const builds = await listBuilds(ownerId);
  const buildIds = builds.map((build) => build.id);
  if (buildIds.length === 0) return [];

  const [
    budgetSettings,
    buildToolInventories,
    userToolInventory,
    shareLinks,
    dependencyFindings,
    planningWarnings,
  ] = await Promise.all([
    prisma.buildBudgetSettings.findMany({ where: { buildId: { in: buildIds } } }),
    prisma.buildToolInventory.findMany({ where: { buildId: { in: buildIds }, ownerId } }),
    prisma.userToolInventory.findUnique({ where: { ownerId } }),
    prisma.buildShareLink.findMany({
      where: { buildId: { in: buildIds }, ownerId },
      orderBy: { createdAt: "desc" },
      select: { id: true, buildId: true, shareId: true, isEnabled: true, createdAt: true },
    }),
    listDependencyFindingsForBuilds(buildIds),
    listPlanningWarningsForBuilds(buildIds),
  ]);

  const budgetByBuildId = new Map(budgetSettings.map((settings) => [settings.buildId, mapBudgetSettings(settings)]));
  const buildToolsByBuildId = new Map(buildToolInventories.map((inventory) => [inventory.buildId, inventory]));
  const linksByBuildId = new Map<string, GarageShareLinkSummary[]>();
  const planningByBuildId = new Map<string, GaragePlanningSummaryInput>();

  for (const link of shareLinks) {
    linksByBuildId.set(link.buildId, [...(linksByBuildId.get(link.buildId) ?? []), mapShareLink(link)]);
  }

  for (const buildId of buildIds) planningByBuildId.set(buildId, emptyPlanningSummary());
  for (const finding of dependencyFindings) {
    if (finding.status !== "MISSING") continue;
    const summary = planningByBuildId.get(finding.buildId) ?? emptyPlanningSummary();
    if (finding.dependencyRule.requirementLevel === "REQUIRED") summary.requiredMissing += 1;
    if (finding.dependencyRule.requirementLevel === "RECOMMENDED") summary.recommended += 1;
    planningByBuildId.set(finding.buildId, summary);
  }
  for (const warning of planningWarnings) {
    if (warning.status !== "ACTIVE") continue;
    const summary = planningByBuildId.get(warning.buildId) ?? emptyPlanningSummary();
    summary.activeWarnings += 1;
    if (warning.warningRule.severity === "CRITICAL") summary.criticalWarnings += 1;
    if (warning.warningRule.warningType === "FITMENT_UNKNOWN") summary.unknownFitment += 1;
    planningByBuildId.set(warning.buildId, summary);
  }

  return builds.map((build) => {
    const buildTools = buildToolsByBuildId.get(build.id);
    const toolInventory = mapToolInventory({
      buildId: build.id,
      ownerId,
      buildToolsJson: buildTools?.toolsJson ?? null,
      buildUpdatedAt: buildTools?.updatedAt ?? null,
      userToolsJson: userToolInventory?.toolsJson ?? null,
      userUpdatedAt: userToolInventory?.updatedAt ?? null,
    });
    const settings = budgetByBuildId.get(build.id) ?? defaultBudgetSettings;
    const summary = getGarageBuildSummary({
      build,
      budgetSettings: settings,
      toolInventory,
      shareLinks: linksByBuildId.get(build.id) ?? [],
      planningSummary: planningByBuildId.get(build.id) ?? null,
    });
    return {
      build,
      garageSummary: summary,
      shareLinks: linksByBuildId.get(build.id) ?? [],
      toolInventory,
    };
  });
}

export async function getGarageBuild(buildId: string, ownerId: string): Promise<GarageBuildDto | null> {
  const build = await getBuild(buildId, ownerId);
  if (!build) return null;

  const [
    budgetSettings,
    buildToolInventory,
    userToolInventory,
    shareLinks,
    dependencyFindings,
    planningWarnings,
  ] = await Promise.all([
    prisma.buildBudgetSettings.findUnique({ where: { buildId } }),
    prisma.buildToolInventory.findUnique({ where: { buildId } }),
    prisma.userToolInventory.findUnique({ where: { ownerId } }),
    prisma.buildShareLink.findMany({
      where: { buildId, ownerId },
      orderBy: { createdAt: "desc" },
      select: { id: true, shareId: true, isEnabled: true, createdAt: true },
    }),
    listDependencyFindingsForBuilds([buildId]),
    listPlanningWarningsForBuilds([buildId]),
  ]);

  const planningSummary = emptyPlanningSummary();
  for (const finding of dependencyFindings) {
    if (finding.status !== "MISSING") continue;
    if (finding.dependencyRule.requirementLevel === "REQUIRED") planningSummary.requiredMissing += 1;
    if (finding.dependencyRule.requirementLevel === "RECOMMENDED") planningSummary.recommended += 1;
  }
  for (const warning of planningWarnings) {
    if (warning.status !== "ACTIVE") continue;
    planningSummary.activeWarnings += 1;
    if (warning.warningRule.severity === "CRITICAL") planningSummary.criticalWarnings += 1;
    if (warning.warningRule.warningType === "FITMENT_UNKNOWN") planningSummary.unknownFitment += 1;
  }

  const toolInventory = mapToolInventory({
    buildId,
    ownerId,
    buildToolsJson: buildToolInventory?.toolsJson ?? null,
    buildUpdatedAt: buildToolInventory?.updatedAt ?? null,
    userToolsJson: userToolInventory?.toolsJson ?? null,
    userUpdatedAt: userToolInventory?.updatedAt ?? null,
  });
  const linkSummaries = shareLinks.map(mapShareLink);
  const garageSummary = getGarageBuildSummary({
    build,
    budgetSettings: mapBudgetSettings(budgetSettings),
    toolInventory,
    shareLinks: linkSummaries,
    planningSummary,
  });

  return {
    build,
    garageSummary,
    shareLinks: linkSummaries,
    toolInventory,
  };
}
