import { prisma } from "@/lib/db/client";
import { stringifyJson } from "@/lib/db/json";
import type { AdminReviewStatus } from "@/generated/prisma/enums";

export async function listReviewItems(status: AdminReviewStatus | "ALL" = "PENDING") {
  return prisma.adminReviewItem.findMany({
    where: status === "ALL" ? {} : { status },
    include: {
      submittedBy: { select: { email: true, name: true, role: true } },
      reviewer: { select: { email: true, name: true, role: true } },
      uploadBatch: { include: { issues: true, previewRecords: true } },
      uploadedAsset: true,
      fitmentClaim: true,
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function decideReviewItem(id: string, reviewerId: string, status: AdminReviewStatus, adminNotes?: string | null) {
  const item = await prisma.adminReviewItem.findUnique({
    where: { id },
    include: { uploadedAsset: true, uploadBatch: { include: { previewRecords: true } } },
  });
  if (!item) return null;

  const updated = await prisma.adminReviewItem.update({
    where: { id },
    data: {
      status,
      reviewerId,
      adminNotes: adminNotes ?? null,
      decidedAt: new Date(),
    },
  });

  if (item.uploadedAssetId) {
    await prisma.uploadedAsset.update({
      where: { id: item.uploadedAssetId },
      data: {
        status: status === "APPROVED" ? "APPROVED" : status === "CONFLICTING" || status === "NEEDS_MORE_INFO" ? "PENDING_REVIEW" : "REJECTED",
        reviewedById: reviewerId,
        reviewedAt: new Date(),
        trustedForFitment: false,
      },
    });
  }

  if (item.fitmentClaimId) {
    await prisma.fitmentClaim.update({
      where: { id: item.fitmentClaimId },
      data: {
        reviewStatus: status === "APPROVED" ? "APPROVED" : status === "CONFLICTING" ? "CONFLICTING" : status === "NEEDS_MORE_INFO" ? "NEEDS_MORE_INFO" : "REJECTED",
        conflictStatus: status === "CONFLICTING" ? "CONFLICTING_REPORTS" : status === "APPROVED" ? "NONE" : "NEEDS_REVIEW",
        reviewerId,
        lastVerifiedAt: status === "APPROVED" ? new Date() : undefined,
        notes: adminNotes ?? undefined,
      },
    });
  }

  if (status === "APPROVED") {
    await prisma.evidenceSource.create({
      data: {
        submittedById: item.submittedById,
        reviewedById: reviewerId,
        buildId: item.buildId,
        vehicleId: item.vehicleId,
        partId: item.partId,
        fitmentClaimId: item.fitmentClaimId,
        title: item.fitmentClaimId ? `Reviewed claim evidence: ${item.title}` : item.title,
        sourceType: item.uploadBatch ? "MANUFACTURER_UPLOAD" : "ADMIN_CREATED",
        confidenceLevel: "MEDIUM",
        whatItProves: item.fitmentClaimId ? "An admin reviewed this claim and marked its evidence metadata as acceptable for beta reporting." : "An uploaded file or evidence record passed validation and admin review for metadata/source credibility.",
        whatItDoesNotProve: "Approval does not guarantee engineering fitment, install safety, legal compliance, or clearance on every trim.",
        evidenceCount: item.uploadBatch?.previewRecords.length || 1,
        lastVerifiedAt: new Date(),
        conflictStatus: "NONE",
        status: "APPROVED",
        assetId: item.uploadedAssetId,
        adminNotes: adminNotes ?? null,
      },
    });
  }

  await prisma.auditLog.create({
    data: {
      actorId: reviewerId,
      action: status === "APPROVED" ? "REVIEW_APPROVED" : status === "CONFLICTING" ? "REVIEW_CONFLICTING" : "REVIEW_REJECTED",
      subjectType: item.subjectType,
      subjectId: item.subjectId,
      metadataJson: stringifyJson({ adminNotes, reviewItemId: id }),
    },
  });

  return updated;
}
