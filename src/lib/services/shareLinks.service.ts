import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/db/client";
import { stringifyJson } from "@/lib/db/json";
import { ensureInstallPlansForBuild, timelineItemInclude } from "@/lib/db/repositories/buildRecipes.repository";
import { ensureBuildItemBudgetsForBuild } from "@/lib/db/repositories/budgets.repository";
import { getBuild } from "@/lib/services/builds.service";

function makeShareId() {
  return randomBytes(18).toString("base64url");
}

export async function getBuildShareLinks(buildId: string, ownerId: string) {
  const build = await getBuild(buildId, ownerId);
  if (!build) return null;
  return prisma.buildShareLink.findMany({ where: { buildId, ownerId }, orderBy: { createdAt: "desc" } });
}

export async function createBuildShareLink(buildId: string, ownerId: string) {
  const build = await getBuild(buildId, ownerId);
  if (!build) return null;
  await prisma.buildShareLink.updateMany({ where: { buildId, ownerId, isEnabled: true }, data: { isEnabled: false } });
  const link = await prisma.buildShareLink.create({
    data: { buildId, ownerId, shareId: makeShareId() },
  });
  await prisma.auditLog.create({
    data: {
      actorId: ownerId,
      action: "SHARE_CREATED",
      subjectType: "Build",
      subjectId: buildId,
      metadataJson: stringifyJson({ shareId: link.shareId }),
    },
  });
  return link;
}

export async function disableBuildShareLink(buildId: string, ownerId: string, shareId?: string | null) {
  const build = await getBuild(buildId, ownerId);
  if (!build) return null;
  await prisma.buildShareLink.updateMany({
    where: { buildId, ownerId, ...(shareId ? { shareId } : {}) },
    data: { isEnabled: false },
  });
  await prisma.auditLog.create({
    data: {
      actorId: ownerId,
      action: "SHARE_DISABLED",
      subjectType: "Build",
      subjectId: buildId,
      metadataJson: stringifyJson({ shareId: shareId ?? "all" }),
    },
  });
  return getBuildShareLinks(buildId, ownerId);
}

export async function regenerateBuildShareLink(buildId: string, ownerId: string) {
  await disableBuildShareLink(buildId, ownerId);
  const link = await createBuildShareLink(buildId, ownerId);
  if (link) {
    await prisma.auditLog.create({
      data: {
        actorId: ownerId,
        action: "SHARE_REGENERATED",
        subjectType: "Build",
        subjectId: buildId,
        metadataJson: stringifyJson({ shareId: link.shareId }),
      },
    });
  }
  return link;
}

export async function getSharedBuild(shareId: string) {
  const link = await prisma.buildShareLink.findUnique({ where: { shareId } });
  if (!link || !link.isEnabled || (link.expiresAt && link.expiresAt <= new Date())) return null;
  await Promise.all([ensureInstallPlansForBuild(link.buildId), ensureBuildItemBudgetsForBuild(link.buildId)]);

  const hydratedLink = await prisma.buildShareLink.findUnique({
    where: { shareId },
    include: {
      build: {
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
      },
    },
  });
  if (!hydratedLink) return null;
  await prisma.buildShareLink.update({ where: { id: link.id }, data: { lastAccessedAt: new Date() } }).catch(() => undefined);
  return hydratedLink;
}
