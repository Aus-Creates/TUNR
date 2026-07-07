import { prisma } from "@/lib/db/client";
import { parseDbJson, stringifyJson } from "@/lib/db/json";
import {
  ensureInstallPlansForBuild,
  generateTimelineItemsFromRecipe,
  mapBuildRecipeTemplate,
  mapBuildTimelineItem,
  timelineItemInclude,
  type BuildRecipeTemplateDto,
  type BuildTimelineItemDto,
} from "@/lib/db/repositories/buildRecipes.repository";
import { ensureBuildItemBudgetsForBuild } from "@/lib/db/repositories/budgets.repository";
import { mapMaintenanceScan, type MaintenanceScanDto } from "@/lib/db/repositories/maintenanceScans.repository";
import type {
  BuildHealthItem,
  BuildWarning,
  CompatibilityResult,
  Part,
  RequiredPartCheck,
  Vehicle,
  VerificationSummaryItem,
} from "@/types/domain";

export interface SavedBuildPartInput {
  partId?: string | null;
  partSnapshot: Part;
  category: string;
  quantity?: number;
  installStatus?: "PLANNED" | "ORDERED" | "INSTALLED" | "ISSUE" | "REMOVED";
  compatibilityStatus: string;
  confidenceScore: number;
  notes?: string | null;
}

export interface SavedBuildInput {
  ownerId: string;
  name: string;
  description?: string | null;
  vehicleId?: string | null;
  vehicleSnapshot: Vehicle | null;
  buildGoal: string;
  recipeTemplateId?: string | null;
  status?: "DRAFT" | "ACTIVE" | "NEEDS_REVIEW" | "HAS_WARNINGS" | "READY" | "ARCHIVED" | "COMPLETED";
  compatibilityResult: CompatibilityResult;
  sourceSummary?: VerificationSummaryItem[];
  parts: SavedBuildPartInput[];
}

export interface SavedBuildDto {
  id: string;
  ownerId: string | null;
  name: string;
  description: string | null;
  vehicleId: string | null;
  vehicle: Vehicle | null;
  buildGoal: string;
  recipeTemplate: BuildRecipeTemplateDto | null;
  status: string;
  overallConfidenceScore: number;
  riskLevel: string;
  compatibilityStatus: string;
  buildHealth: BuildHealthItem[];
  warnings: BuildWarning[];
  requiredMissingParts: RequiredPartCheck[];
  sourceSummary: VerificationSummaryItem[];
  parts: Array<{
    id: string;
    partId: string | null;
    partSnapshot: Part;
    category: string;
    quantity: number;
    installStatus: string;
    compatibilityStatus: string;
    confidenceScore: number;
    notes: string | null;
  }>;
  fitmentClaims: Array<{
    id: string;
    claimText: string;
    claimType: string;
    confidenceLevel: string;
    reviewStatus: string;
    conflictStatus: string;
    sourceEvidenceCount: number;
    supportingEvidenceCount: number;
    conflictingEvidenceCount: number;
    whatItProves: string;
    whatItDoesNotProve: string;
    partId: string | null;
    buildPartId: string | null;
    lastVerifiedAt: string | null;
    evidence: Array<{
      id: string;
      title: string;
      sourceType: string;
      status: string;
      whatItProves: string;
      whatItDoesNotProve: string;
    }>;
  }>;
  maintenanceScans: MaintenanceScanDto[];
  latestMaintenanceScan: MaintenanceScanDto | null;
  timelineItems: BuildTimelineItemDto[];
  versionCount: number;
  createdAt: string;
  updatedAt: string;
  lastOpenedAt: string | null;
}

type SavedBuildRecord = NonNullable<Awaited<ReturnType<typeof getBuildRecord>>>;

function partCreateInput(part: SavedBuildPartInput) {
  return {
    partId: part.partId ?? part.partSnapshot.id,
    partSnapshotJson: stringifyJson(part.partSnapshot),
    category: part.category,
    quantity: part.quantity ?? 1,
    installStatus: part.installStatus ?? "PLANNED",
    compatibilityStatus: part.compatibilityStatus,
    confidenceScore: part.confidenceScore,
    notes: part.notes ?? null,
  };
}

function buildData(input: SavedBuildInput) {
  const warnings = [...input.compatibilityResult.conflicts, ...input.compatibilityResult.warnings];
  const status = input.status ?? inferBuildStatus(input.compatibilityResult);
  return {
    ownerId: input.ownerId,
    name: input.name,
    description: input.description ?? null,
    vehicleId: input.vehicleId ?? input.vehicleSnapshot?.id ?? null,
    vehicleSnapshotJson: stringifyJson(input.vehicleSnapshot),
    buildGoal: input.buildGoal,
    recipeTemplateId: input.recipeTemplateId ?? null,
    status,
    overallConfidenceScore: input.compatibilityResult.overallConfidenceScore,
    riskLevel: input.compatibilityResult.riskLevel,
    compatibilityStatus: input.compatibilityResult.compatibilityStatus,
    buildHealthJson: stringifyJson(input.compatibilityResult.buildHealthBySystem),
    warningsJson: stringifyJson(warnings),
    requiredMissingPartsJson: stringifyJson(input.compatibilityResult.requiredMissingParts),
    sourceSummaryJson: stringifyJson(input.sourceSummary ?? input.compatibilityResult.verificationSummary),
  };
}

function inferBuildStatus(result: CompatibilityResult) {
  if (result.conflicts.length) return "HAS_WARNINGS" as const;
  if (result.requiredMissingParts.length || result.riskLevel === "High" || result.riskLevel === "Critical") return "NEEDS_REVIEW" as const;
  if (result.overallConfidenceScore >= 82 && result.warnings.length === 0) return "READY" as const;
  return "HAS_WARNINGS" as const;
}

async function getBuildRecord(id: string) {
  return prisma.build.findUnique({
    where: { id },
    include: {
      parts: { orderBy: { createdAt: "asc" } },
      versions: { orderBy: { versionNumber: "desc" } },
      recipeTemplate: {
        include: {
          stages: {
            orderBy: { order: "asc" },
            include: { items: { orderBy: { order: "asc" } } },
          },
        },
      },
      fitmentClaims: { include: { evidenceSources: true }, orderBy: { createdAt: "asc" } },
      maintenanceScans: { orderBy: { createdAt: "desc" } },
      timelineItems: { include: timelineItemInclude, orderBy: { order: "asc" } },
      budgetSettings: true,
    },
  });
}

export function mapSavedBuild(record: SavedBuildRecord): SavedBuildDto {
  return {
    id: record.id,
    ownerId: record.ownerId,
    name: record.name,
    description: record.description,
    vehicleId: record.vehicleId,
    vehicle: parseDbJson<Vehicle | null>(record.vehicleSnapshotJson, null),
    buildGoal: record.buildGoal,
    recipeTemplate: record.recipeTemplate ? mapBuildRecipeTemplate(record.recipeTemplate) : null,
    status: record.status,
    overallConfidenceScore: record.overallConfidenceScore,
    riskLevel: record.riskLevel,
    compatibilityStatus: record.compatibilityStatus,
    buildHealth: parseDbJson<BuildHealthItem[]>(record.buildHealthJson, []),
    warnings: parseDbJson<BuildWarning[]>(record.warningsJson, []),
    requiredMissingParts: parseDbJson<RequiredPartCheck[]>(record.requiredMissingPartsJson, []),
    sourceSummary: parseDbJson<VerificationSummaryItem[]>(record.sourceSummaryJson, []),
    parts: record.parts.map((part) => ({
      id: part.id,
      partId: part.partId,
      partSnapshot: parseDbJson<Part>(part.partSnapshotJson, {} as Part),
      category: part.category,
      quantity: part.quantity,
      installStatus: part.installStatus,
      compatibilityStatus: part.compatibilityStatus,
      confidenceScore: part.confidenceScore,
      notes: part.notes,
    })),
    fitmentClaims: record.fitmentClaims.map((claim) => ({
      id: claim.id,
      claimText: claim.claimText,
      claimType: claim.claimType,
      confidenceLevel: claim.confidenceLevel,
      reviewStatus: claim.reviewStatus,
      conflictStatus: claim.conflictStatus,
      sourceEvidenceCount: claim.sourceEvidenceCount,
      supportingEvidenceCount: claim.supportingEvidenceCount,
      conflictingEvidenceCount: claim.conflictingEvidenceCount,
      whatItProves: claim.whatItProves,
      whatItDoesNotProve: claim.whatItDoesNotProve,
      partId: claim.partId,
      buildPartId: claim.buildPartId,
      lastVerifiedAt: claim.lastVerifiedAt?.toISOString() ?? null,
      evidence: claim.evidenceSources.map((evidence) => ({
        id: evidence.id,
        title: evidence.title,
        sourceType: evidence.sourceType,
        status: evidence.status,
        whatItProves: evidence.whatItProves,
        whatItDoesNotProve: evidence.whatItDoesNotProve,
        })),
    })),
    maintenanceScans: record.maintenanceScans.map(mapMaintenanceScan),
    latestMaintenanceScan: record.maintenanceScans[0] ? mapMaintenanceScan(record.maintenanceScans[0]) : null,
    timelineItems: record.timelineItems.map(mapBuildTimelineItem),
    versionCount: record.versions.length,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    lastOpenedAt: record.lastOpenedAt?.toISOString() ?? null,
  };
}

export async function listBuilds(ownerId?: string | null, includeArchived = false) {
  const buildIds = await prisma.build.findMany({
    where: {
      ...(ownerId ? { ownerId } : {}),
      ...(includeArchived ? {} : { status: { not: "ARCHIVED" } }),
    },
    select: { id: true },
  });
  await Promise.all(buildIds.flatMap((build) => [ensureInstallPlansForBuild(build.id), ensureBuildItemBudgetsForBuild(build.id)]));

  const records = await prisma.build.findMany({
    where: {
      ...(ownerId ? { ownerId } : {}),
      ...(includeArchived ? {} : { status: { not: "ARCHIVED" } }),
    },
    include: {
      parts: { orderBy: { createdAt: "asc" } },
      versions: { orderBy: { versionNumber: "desc" } },
      recipeTemplate: {
        include: {
          stages: {
            orderBy: { order: "asc" },
            include: { items: { orderBy: { order: "asc" } } },
          },
        },
      },
      fitmentClaims: { include: { evidenceSources: true }, orderBy: { createdAt: "asc" } },
      maintenanceScans: { orderBy: { createdAt: "desc" } },
      timelineItems: { include: timelineItemInclude, orderBy: { order: "asc" } },
      budgetSettings: true,
    },
    orderBy: { updatedAt: "desc" },
  });
  return records.map(mapSavedBuild);
}

export async function getBuild(id: string, markOpened = true) {
  if (markOpened) {
    await prisma.build
      .update({ where: { id }, data: { lastOpenedAt: new Date() } })
      .catch(() => undefined);
  }
  await Promise.all([ensureInstallPlansForBuild(id), ensureBuildItemBudgetsForBuild(id)]);
  const record = await getBuildRecord(id);
  return record ? mapSavedBuild(record) : null;
}

export async function createBuild(input: SavedBuildInput) {
  const record = await prisma.build.create({
    data: {
      ...buildData(input),
      parts: { create: input.parts.map(partCreateInput) },
      compatibilityRuns: {
        create: {
          inputJson: stringifyJson({
            vehicleId: input.vehicleId,
            buildGoal: input.buildGoal,
            partIds: input.parts.map((part) => part.partId ?? part.partSnapshot.id),
          }),
          resultJson: stringifyJson(input.compatibilityResult),
          confidenceScore: input.compatibilityResult.overallConfidenceScore,
          riskLevel: input.compatibilityResult.riskLevel,
        },
      },
    },
    include: {
      parts: { orderBy: { createdAt: "asc" } },
      versions: { orderBy: { versionNumber: "desc" } },
      recipeTemplate: {
        include: {
          stages: {
            orderBy: { order: "asc" },
            include: { items: { orderBy: { order: "asc" } } },
          },
        },
      },
      fitmentClaims: { include: { evidenceSources: true }, orderBy: { createdAt: "asc" } },
      maintenanceScans: { orderBy: { createdAt: "desc" } },
      timelineItems: { include: timelineItemInclude, orderBy: { order: "asc" } },
      budgetSettings: true,
    },
  });
  if (input.recipeTemplateId) await generateTimelineItemsFromRecipe(record.id, input.recipeTemplateId);
  await Promise.all([ensureInstallPlansForBuild(record.id), ensureBuildItemBudgetsForBuild(record.id)]);
  await syncFitmentClaims(record.id, input);
  await createBuildVersion(record.id, "Initial saved build");
  const hydrated = await getBuildRecord(record.id);
  return hydrated ? mapSavedBuild(hydrated) : mapSavedBuild(record);
}

export async function updateBuild(id: string, input: SavedBuildInput, changeSummary = "Manual save") {
  const previousTimelineCount = await prisma.buildTimelineItem.count({ where: { buildId: id } });
  await prisma.build.update({
    where: { id },
    data: {
      ...buildData(input),
      parts: { deleteMany: {}, create: input.parts.map(partCreateInput) },
      compatibilityRuns: {
        create: {
          inputJson: stringifyJson({
            vehicleId: input.vehicleId,
            buildGoal: input.buildGoal,
            partIds: input.parts.map((part) => part.partId ?? part.partSnapshot.id),
          }),
          resultJson: stringifyJson(input.compatibilityResult),
          confidenceScore: input.compatibilityResult.overallConfidenceScore,
          riskLevel: input.compatibilityResult.riskLevel,
        },
      },
    },
  });
  if (input.recipeTemplateId && previousTimelineCount === 0) await generateTimelineItemsFromRecipe(id, input.recipeTemplateId);
  await syncFitmentClaims(id, input);
  await createBuildVersion(id, changeSummary);
  return getBuild(id, false);
}

export async function archiveBuild(id: string) {
  await prisma.build.update({ where: { id }, data: { status: "ARCHIVED" } });
  return { ok: true };
}

export async function duplicateBuild(id: string, ownerId?: string | null) {
  const source = await getBuildRecord(id);
  if (!source) return null;
  const copy = await prisma.build.create({
    data: {
      ownerId: ownerId ?? source.ownerId,
      name: `Copy of ${source.name}`,
      description: source.description,
      vehicleId: source.vehicleId,
      vehicleSnapshotJson: source.vehicleSnapshotJson,
      buildGoal: source.buildGoal,
      recipeTemplateId: source.recipeTemplateId,
      status: "DRAFT",
      overallConfidenceScore: source.overallConfidenceScore,
      riskLevel: source.riskLevel,
      compatibilityStatus: source.compatibilityStatus,
      buildHealthJson: source.buildHealthJson,
      warningsJson: source.warningsJson,
      requiredMissingPartsJson: source.requiredMissingPartsJson,
      sourceSummaryJson: source.sourceSummaryJson,
      parts: {
        create: source.parts.map((part) => ({
          partId: part.partId,
          partSnapshotJson: part.partSnapshotJson,
          category: part.category,
          quantity: part.quantity,
          installStatus: part.installStatus,
          compatibilityStatus: part.compatibilityStatus,
          confidenceScore: part.confidenceScore,
          notes: part.notes,
        })),
      },
      timelineItems: {
        create: source.timelineItems.map((item) => ({
          recipeItemId: item.recipeItemId,
          title: item.title,
          type: item.type,
          stageName: item.stageName,
          partCategory: item.partCategory,
          status: item.status,
          order: item.order,
          estimatedCostMin: item.estimatedCostMin,
          estimatedCostMax: item.estimatedCostMax,
          notes: item.notes,
        })),
      },
    },
    include: {
      parts: { orderBy: { createdAt: "asc" } },
      versions: { orderBy: { versionNumber: "desc" } },
      recipeTemplate: {
        include: {
          stages: {
            orderBy: { order: "asc" },
            include: { items: { orderBy: { order: "asc" } } },
          },
        },
      },
      fitmentClaims: { include: { evidenceSources: true }, orderBy: { createdAt: "asc" } },
      maintenanceScans: { orderBy: { createdAt: "desc" } },
      timelineItems: { include: timelineItemInclude, orderBy: { order: "asc" } },
      budgetSettings: true,
    },
  });
  await copyFitmentClaims(source.id, copy.id);
  await Promise.all([ensureInstallPlansForBuild(copy.id), ensureBuildItemBudgetsForBuild(copy.id)]);
  if (source.budgetSettings) {
    await prisma.buildBudgetSettings.upsert({
      where: { buildId: copy.id },
      update: {},
      create: {
        buildId: copy.id,
        includeLabor: source.budgetSettings.includeLabor,
        includeTools: source.budgetSettings.includeTools,
        includeConsumables: source.budgetSettings.includeConsumables,
        conservativeMode: source.budgetSettings.conservativeMode,
        userOwnsTools: source.budgetSettings.userOwnsTools,
        hasFriendHelp: source.budgetSettings.hasFriendHelp,
        worksAtShop: source.budgetSettings.worksAtShop,
        toolCostOverridesJson: source.budgetSettings.toolCostOverridesJson,
        notes: source.budgetSettings.notes,
      },
    });
  }
  const copiedTimelineItems = await prisma.buildTimelineItem.findMany({
    where: { buildId: copy.id },
    orderBy: { order: "asc" },
  });
  for (const [index, sourceItem] of source.timelineItems.entries()) {
    const copiedItem = copiedTimelineItems[index];
    if (!copiedItem) continue;
    if (sourceItem.budget) {
      await prisma.buildItemBudget.update({
        where: { buildTimelineItemId: copiedItem.id },
        data: {
          estimatedPartCost: sourceItem.budget.estimatedPartCost,
          actualPartCost: sourceItem.budget.actualPartCost,
          costStatus: sourceItem.budget.costStatus,
          notes: sourceItem.budget.notes,
        },
      });
    }
    if (sourceItem.installPlan) {
      await prisma.buildItemInstallPlan.updateMany({
        where: { buildTimelineItemId: copiedItem.id },
        data: {
          userInstallChoice: sourceItem.installPlan.userInstallChoice,
          userNotes: sourceItem.installPlan.userNotes,
        },
      });
    }
  }
  await createBuildVersion(copy.id, `Duplicated from ${source.name}`);
  const hydrated = await getBuildRecord(copy.id);
  return hydrated ? mapSavedBuild(hydrated) : mapSavedBuild(copy);
}

function confidenceLevel(score: number) {
  if (score >= 92) return "VERIFIED" as const;
  if (score >= 80) return "HIGH" as const;
  if (score >= 60) return "MEDIUM" as const;
  return "LOW" as const;
}

function warningClaimType(severity: string) {
  return severity === "Critical" ? ("WARNING" as const) : ("UNKNOWN" as const);
}

async function syncFitmentClaims(buildId: string, input: SavedBuildInput) {
  const build = await prisma.build.findUnique({ where: { id: buildId }, include: { parts: true } });
  if (!build) return;

  await prisma.adminReviewItem.deleteMany({ where: { buildId, subjectType: "FITMENT_CLAIM", status: "PENDING" } });
  await prisma.fitmentClaim.deleteMany({ where: { buildId } });

  const partBySnapshotId = new Map(build.parts.map((part) => [parseDbJson<Part>(part.partSnapshotJson, {} as Part).id, part]));
  const claims = [
    ...input.compatibilityResult.requiredPartChecks
      .filter((item) => item.status !== "Already in build")
      .map((item) => ({
        buildId,
        buildPartId: item.sourcePartId ? partBySnapshotId.get(item.sourcePartId)?.id ?? null : null,
        vehicleId: input.vehicleId ?? input.vehicleSnapshot?.id ?? null,
        partId: item.sourcePartId ?? null,
        claimText: `${item.label} is ${item.status.toLowerCase()} for this build. ${item.reason}`,
        claimType: item.status === "Unknown" ? ("UNKNOWN" as const) : ("REQUIRES_SUPPORTING_PART" as const),
        confidenceLevel: item.safetyCritical ? ("MEDIUM" as const) : confidenceLevel(input.compatibilityResult.overallConfidenceScore),
        sourceEvidenceCount: 0,
        supportingEvidenceCount: 0,
        conflictingEvidenceCount: 0,
        conflictStatus: "NEEDS_REVIEW" as const,
        reviewStatus: "PENDING_REVIEW" as const,
        whatItProves: "The rule engine detected a supporting part or verification item that should be reviewed before purchase or installation.",
        whatItDoesNotProve: "This does not prove the support part is sufficient, correctly dimensioned, legal, or safe for every trim or previous modification.",
        notes: item.safetyCritical ? "Safety-critical item. Professional verification required." : "Generated from saved build compatibility evaluation.",
      })),
    ...[...input.compatibilityResult.conflicts, ...input.compatibilityResult.warnings].map((item) => ({
      buildId,
      buildPartId: null,
      vehicleId: input.vehicleId ?? input.vehicleSnapshot?.id ?? null,
      partId: null,
      claimText: item.message,
      claimType: warningClaimType(item.severity),
      confidenceLevel: item.source === "UNKNOWN" ? ("LOW" as const) : confidenceLevel(input.compatibilityResult.overallConfidenceScore),
      sourceEvidenceCount: item.source === "UNKNOWN" ? 0 : 1,
      supportingEvidenceCount: item.source === "UNKNOWN" ? 0 : 1,
      conflictingEvidenceCount: item.severity === "Critical" ? 1 : 0,
      conflictStatus: item.severity === "Critical" ? ("CONFLICTING_REPORTS" as const) : ("NEEDS_REVIEW" as const),
      reviewStatus: "PENDING_REVIEW" as const,
      whatItProves: "The saved compatibility evaluation found a warning, unknown, or conflict that belongs in the risk report.",
      whatItDoesNotProve: "This is planning intelligence only. It is not final fitment proof, engineering certification, or installation approval.",
      notes: `${item.system} / ${item.severity} / source ${item.source}`,
    })),
  ];

  for (const claimData of claims) {
    const claim = await prisma.fitmentClaim.create({ data: claimData });
    await prisma.adminReviewItem.create({
      data: {
        subjectType: "FITMENT_CLAIM",
        subjectId: claim.id,
        status: "PENDING",
        title: `Claim review: ${claim.claimText.slice(0, 92)}`,
        summary: `${claim.claimType} / ${claim.confidenceLevel}. Admin approval may add reviewed evidence metadata, but does not guarantee fitment.`,
        submittedById: input.ownerId,
        buildId,
        vehicleId: claim.vehicleId,
        partId: claim.partId,
        fitmentClaimId: claim.id,
      },
    });
  }
}

async function copyFitmentClaims(sourceBuildId: string, targetBuildId: string) {
  const sourceClaims = await prisma.fitmentClaim.findMany({ where: { buildId: sourceBuildId } });
  for (const claim of sourceClaims) {
    const copy = await prisma.fitmentClaim.create({
      data: {
        buildId: targetBuildId,
        buildPartId: null,
        vehicleId: claim.vehicleId,
        partId: claim.partId,
        claimText: claim.claimText,
        claimType: claim.claimType,
        confidenceLevel: claim.confidenceLevel,
        sourceEvidenceCount: claim.sourceEvidenceCount,
        supportingEvidenceCount: claim.supportingEvidenceCount,
        conflictingEvidenceCount: claim.conflictingEvidenceCount,
        lastVerifiedAt: claim.lastVerifiedAt,
        reviewerId: claim.reviewerId,
        reviewStatus: claim.reviewStatus,
        conflictStatus: claim.conflictStatus,
        whatItProves: claim.whatItProves,
        whatItDoesNotProve: claim.whatItDoesNotProve,
        notes: claim.notes,
      },
    });
    await prisma.adminReviewItem.create({
      data: {
        subjectType: "FITMENT_CLAIM",
        subjectId: copy.id,
        status: "PENDING",
        title: `Claim review: ${copy.claimText.slice(0, 92)}`,
        summary: "Copied build claim requires separate review in the duplicated build.",
        buildId: targetBuildId,
        vehicleId: copy.vehicleId,
        partId: copy.partId,
        fitmentClaimId: copy.id,
      },
    });
  }
}

export async function createBuildVersion(id: string, changeSummary?: string | null) {
  const record = await getBuildRecord(id);
  if (!record) return null;
  const latest = record.versions[0]?.versionNumber ?? 0;
  const snapshot = mapSavedBuild(record);
  return prisma.buildVersion.create({
    data: {
      buildId: id,
      versionNumber: latest + 1,
      snapshotJson: stringifyJson(snapshot),
      changeSummary: changeSummary ?? null,
    },
  });
}
