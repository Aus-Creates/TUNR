import { dependencyRules, warningRules } from "@/data/planningRules";
import { prisma } from "@/lib/db/client";
import { ensureBuildItemBudgetsForBuild } from "@/lib/db/repositories/budgets.repository";
import { ensureInstallPlansForBuild } from "@/lib/db/repositories/buildRecipes.repository";
import { selectPlanningRules } from "@/lib/planning/dependencyEngine";

export type DependencyFindingStatus = "MISSING" | "ADDED_TO_BUILD" | "SATISFIED" | "DISMISSED";
export type PlanningWarningStatus = "ACTIVE" | "ACKNOWLEDGED" | "DISMISSED" | "RESOLVED";
export type FindingDismissReason = "ALREADY_OWN" | "DOES_NOT_APPLY" | "UNDERSTAND_RISK" | "VERIFY_LATER" | "OTHER";

const findingInclude = {
  dependencyRule: true,
  triggerBuildItem: { select: { id: true, title: true, stageName: true, partCategory: true, status: true } },
} as const;

const warningInclude = {
  warningRule: true,
  triggerBuildItem: { select: { id: true, title: true, stageName: true, partCategory: true, status: true } },
} as const;

async function ensureRuleCatalog() {
  const [dependencyCount, warningCount] = await Promise.all([
    prisma.dependencyRule.count(),
    prisma.warningRule.count(),
  ]);
  if (dependencyCount < dependencyRules.length) {
    for (const rule of dependencyRules) {
      await prisma.dependencyRule.upsert({ where: { id: rule.id }, update: rule, create: rule });
    }
  }
  if (warningCount < warningRules.length) {
    for (const rule of warningRules) {
      await prisma.warningRule.upsert({ where: { id: rule.id }, update: rule, create: rule });
    }
  }
}

async function ensureBuildGoalPlanningItem(buildId: string) {
  const build = await prisma.build.findUnique({ where: { id: buildId }, select: { buildGoal: true } });
  if (!build) return;
  const goal = build.buildGoal.toLowerCase();
  const category = goal.includes("engine swap")
    ? "Engine swap"
    : goal.includes("transmission swap")
      ? "Transmission swap"
      : null;
  if (!category) return;

  const existing = await prisma.buildTimelineItem.findFirst({
    where: {
      buildId,
      OR: [
        { partCategory: category },
        { title: { contains: category } },
      ],
    },
  });
  if (existing) return;

  const first = await prisma.buildTimelineItem.findFirst({ where: { buildId }, orderBy: { order: "asc" } });
  await prisma.buildTimelineItem.create({
    data: {
      buildId,
      title: `${category} system plan`,
      type: "PART_CATEGORY",
      stageName: "Stage 0: Build scope",
      partCategory: category,
      status: "PLANNED",
      order: (first?.order ?? 0) - 10,
      notes: "Generated from the selected build goal. This is a generic planning category, not a vehicle-specific fitment claim.",
    },
  });
  await Promise.all([ensureInstallPlansForBuild(buildId), ensureBuildItemBudgetsForBuild(buildId)]);
}

export async function ensurePlanningFindingsForBuild(buildId: string) {
  await Promise.all([ensureRuleCatalog(), ensureBuildGoalPlanningItem(buildId)]);
  const [items, latestMaintenanceScan, allDependencyRules, allWarningRules] = await Promise.all([
    prisma.buildTimelineItem.findMany({
      where: { buildId },
      include: { recipeItem: true, installPlan: { include: { installProfile: true } } },
      orderBy: { order: "asc" },
    }),
    prisma.maintenanceScan.findFirst({ where: { buildId }, orderBy: { createdAt: "desc" } }),
    prisma.dependencyRule.findMany(),
    prisma.warningRule.findMany(),
  ]);

  const activeItems = items.filter((item) => item.status !== "SKIPPED");
  const selections = selectPlanningRules(
    activeItems.map((item) => ({
      id: item.id,
      title: item.title,
      type: item.type,
      stageName: item.stageName,
      partCategory: item.partCategory ?? item.recipeItem?.partCategory,
      installProfileCategory: item.installPlan?.installProfile.partCategory,
      status: item.status,
    })),
    latestMaintenanceScan?.resultStatus,
  );

  const dependenciesByCategory = new Map<string, typeof allDependencyRules>();
  const warningsByCategory = new Map<string, typeof allWarningRules>();
  for (const rule of allDependencyRules) {
    dependenciesByCategory.set(rule.triggerCategory, [...(dependenciesByCategory.get(rule.triggerCategory) ?? []), rule]);
  }
  for (const rule of allWarningRules) {
    warningsByCategory.set(rule.triggerCategory, [...(warningsByCategory.get(rule.triggerCategory) ?? []), rule]);
  }

  for (const item of items) {
    const selection = selections.find((candidate) => candidate.itemId === item.id);
    if (!selection?.category) {
      await Promise.all([
        prisma.buildDependencyFinding.deleteMany({
          where: { triggerBuildItemId: item.id, status: "MISSING" },
        }),
        prisma.buildPlanningWarning.updateMany({
          where: { triggerBuildItemId: item.id, status: { in: ["ACTIVE", "ACKNOWLEDGED"] } },
          data: { status: "RESOLVED" },
        }),
      ]);
      continue;
    }

    const dependencyMatches = dependenciesByCategory.get(selection.category) ?? [];
    const warningMatches = [
      ...(warningsByCategory.get(selection.category) ?? []),
      ...allWarningRules.filter((rule) => selection.specialWarningRuleIds.includes(rule.id)),
    ];
    const dependencyIds = [...new Set(dependencyMatches.map((rule) => rule.id))];
    const warningIds = [...new Set(warningMatches.map((rule) => rule.id))];

    await prisma.buildDependencyFinding.deleteMany({
      where: {
        triggerBuildItemId: item.id,
        status: "MISSING",
        dependencyRuleId: { notIn: dependencyIds },
      },
    });
    await prisma.buildPlanningWarning.updateMany({
      where: {
        triggerBuildItemId: item.id,
        status: { in: ["ACTIVE", "ACKNOWLEDGED"] },
        warningRuleId: { notIn: warningIds },
      },
      data: { status: "RESOLVED" },
    });

    for (const ruleId of dependencyIds) {
      await prisma.buildDependencyFinding.upsert({
        where: { triggerBuildItemId_dependencyRuleId: { triggerBuildItemId: item.id, dependencyRuleId: ruleId } },
        update: {},
        create: { buildId, triggerBuildItemId: item.id, dependencyRuleId: ruleId },
      });
    }
    for (const ruleId of warningIds) {
      await prisma.buildPlanningWarning.upsert({
        where: { triggerBuildItemId_warningRuleId: { triggerBuildItemId: item.id, warningRuleId: ruleId } },
        update: {},
        create: { buildId, triggerBuildItemId: item.id, warningRuleId: ruleId },
      });
    }
  }
}

function mapDependencyFinding(record: Awaited<ReturnType<typeof getDependencyFindingRecord>>) {
  if (!record) return null;
  return {
    id: record.id,
    buildId: record.buildId,
    triggerBuildItemId: record.triggerBuildItemId,
    triggerItemTitle: record.triggerBuildItem.title,
    triggerStageName: record.triggerBuildItem.stageName,
    status: record.status,
    userDismissReason: record.userDismissReason,
    notes: record.notes,
    addedTimelineItemId: record.addedTimelineItemId,
    rule: {
      id: record.dependencyRule.id,
      triggerCategory: record.dependencyRule.triggerCategory,
      dependencyTitle: record.dependencyRule.dependencyTitle,
      dependencyCategory: record.dependencyRule.dependencyCategory,
      dependencyType: record.dependencyRule.dependencyType,
      requirementLevel: record.dependencyRule.requirementLevel,
      conditionText: record.dependencyRule.conditionText,
      reason: record.dependencyRule.reason,
      confidence: record.dependencyRule.confidence,
    },
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function mapPlanningWarning(record: Awaited<ReturnType<typeof getPlanningWarningRecord>>) {
  if (!record) return null;
  return {
    id: record.id,
    buildId: record.buildId,
    triggerBuildItemId: record.triggerBuildItemId,
    triggerItemTitle: record.triggerBuildItem.title,
    triggerStageName: record.triggerBuildItem.stageName,
    status: record.status,
    userDismissReason: record.userDismissReason,
    notes: record.notes,
    rule: {
      id: record.warningRule.id,
      triggerCategory: record.warningRule.triggerCategory,
      warningType: record.warningRule.warningType,
      severity: record.warningRule.severity,
      title: record.warningRule.title,
      message: record.warningRule.message,
      whatToCheck: record.warningRule.whatToCheck,
      confidence: record.warningRule.confidence,
    },
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

async function getDependencyFindingRecord(id: string) {
  return prisma.buildDependencyFinding.findUnique({ where: { id }, include: findingInclude });
}

async function getPlanningWarningRecord(id: string) {
  return prisma.buildPlanningWarning.findUnique({ where: { id }, include: warningInclude });
}

export async function getBuildPlanningFindings(buildId: string) {
  await ensurePlanningFindingsForBuild(buildId);
  const [dependencies, warnings] = await Promise.all([
    prisma.buildDependencyFinding.findMany({
      where: { buildId, triggerBuildItem: { status: { not: "SKIPPED" } } },
      include: findingInclude,
      orderBy: [{ triggerBuildItem: { order: "asc" } }, { createdAt: "asc" }],
    }),
    prisma.buildPlanningWarning.findMany({
      where: { buildId, triggerBuildItem: { status: { not: "SKIPPED" } } },
      include: warningInclude,
      orderBy: [{ triggerBuildItem: { order: "asc" } }, { createdAt: "asc" }],
    }),
  ]);

  const mappedDependencies = dependencies.map((record) => mapDependencyFinding(record)!);
  const mappedWarnings = warnings.map((record) => mapPlanningWarning(record)!);
  const itemIds = [...new Set([
    ...mappedDependencies.map((finding) => finding.triggerBuildItemId),
    ...mappedWarnings.map((finding) => finding.triggerBuildItemId),
  ])];

  return {
    summary: {
      requiredMissing: mappedDependencies.filter((finding) => finding.status === "MISSING" && finding.rule.requirementLevel === "REQUIRED").length,
      recommended: mappedDependencies.filter((finding) => finding.status === "MISSING" && finding.rule.requirementLevel === "RECOMMENDED").length,
      activeWarnings: mappedWarnings.filter((finding) => finding.status === "ACTIVE").length,
      criticalWarnings: mappedWarnings.filter((finding) => finding.status === "ACTIVE" && finding.rule.severity === "CRITICAL").length,
      unknownFitment: mappedWarnings.filter((finding) => !["DISMISSED", "RESOLVED"].includes(finding.status) && finding.rule.warningType === "FITMENT_UNKNOWN").length,
    },
    items: itemIds.map((itemId) => ({
      itemId,
      category: mappedDependencies.find((finding) => finding.triggerBuildItemId === itemId)?.rule.triggerCategory
        ?? mappedWarnings.find((finding) => finding.triggerBuildItemId === itemId && !finding.rule.triggerCategory.startsWith("__"))?.rule.triggerCategory
        ?? null,
      dependencies: mappedDependencies.filter((finding) => finding.triggerBuildItemId === itemId),
      warnings: mappedWarnings.filter((finding) => finding.triggerBuildItemId === itemId && finding.status !== "RESOLVED"),
    })),
  };
}

export async function updateDependencyFinding(
  buildId: string,
  id: string,
  input: { status: DependencyFindingStatus; userDismissReason?: FindingDismissReason | null; notes?: string | null },
) {
  const existing = await prisma.buildDependencyFinding.findFirst({ where: { id, buildId } });
  if (!existing) return null;
  await prisma.buildDependencyFinding.update({
    where: { id },
    data: {
      status: input.status,
      userDismissReason: input.userDismissReason ?? null,
      notes: input.notes ?? null,
    },
  });
  return mapDependencyFinding(await getDependencyFindingRecord(id));
}

export async function addDependencyToBuild(buildId: string, id: string) {
  const finding = await prisma.buildDependencyFinding.findFirst({
    where: { id, buildId },
    include: findingInclude,
  });
  if (!finding) return null;

  if (finding.addedTimelineItemId) {
    const existing = await prisma.buildTimelineItem.findUnique({ where: { id: finding.addedTimelineItemId } });
    if (existing) return { finding: mapDependencyFinding(finding), timelineItemId: existing.id };
  }

  const latest = await prisma.buildTimelineItem.findFirst({ where: { buildId }, orderBy: { order: "desc" } });
  const type = finding.dependencyRule.dependencyType === "SERVICE"
    ? "SERVICE"
    : finding.dependencyRule.dependencyType === "TOOL"
      ? "TASK"
      : "PART_CATEGORY";
  const timelineItem = await prisma.buildTimelineItem.create({
    data: {
      buildId,
      title: finding.dependencyRule.dependencyTitle,
      type,
      stageName: finding.triggerBuildItem.stageName,
      partCategory: finding.dependencyRule.dependencyCategory,
      status: "NEEDED",
      order: (latest?.order ?? 0) + 10,
      notes: `Added from ${finding.triggerBuildItem.title}: ${finding.dependencyRule.reason}`,
    },
  });
  await prisma.buildDependencyFinding.update({
    where: { id },
    data: {
      status: "ADDED_TO_BUILD",
      addedTimelineItemId: timelineItem.id,
      userDismissReason: null,
    },
  });
  await Promise.all([ensureInstallPlansForBuild(buildId), ensureBuildItemBudgetsForBuild(buildId)]);
  return {
    finding: mapDependencyFinding(await getDependencyFindingRecord(id)),
    timelineItemId: timelineItem.id,
  };
}

export async function updatePlanningWarning(
  buildId: string,
  id: string,
  input: { status: PlanningWarningStatus; userDismissReason?: FindingDismissReason | null; notes?: string | null },
) {
  const existing = await prisma.buildPlanningWarning.findFirst({ where: { id, buildId } });
  if (!existing) return null;
  await prisma.buildPlanningWarning.update({
    where: { id },
    data: {
      status: input.status,
      userDismissReason: input.userDismissReason ?? null,
      notes: input.notes ?? null,
    },
  });
  return mapPlanningWarning(await getPlanningWarningRecord(id));
}
