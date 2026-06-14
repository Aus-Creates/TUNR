import { existsSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mock3dModels } from "@/data/mock3dModels";
import { viewerFocusPresets, viewerZones } from "@/data/viewerConfig";
import { prisma } from "@/lib/db/client";
import { createBuild, getBuild } from "@/lib/services/builds.service";
import { createBuildShareLink, disableBuildShareLink, getSharedBuild } from "@/lib/services/shareLinks.service";
import { decideReviewItem } from "@/lib/services/adminReview.service";
import { parts } from "@/data/mock/parts";
import { vehicles } from "@/data/mock/vehicles";

let ownerId: string;
let otherOwnerId: string;
let adminId: string;

function betaName(label: string) {
  return `BetaLoop ${label} ${Date.now()} ${Math.random().toString(16).slice(2)}`;
}

beforeAll(async () => {
  const [owner, otherOwner, admin] = await Promise.all([
    prisma.user.upsert({
      where: { email: "vitest-beta-owner@buildfit.local" },
      update: { role: "USER" },
      create: { email: "vitest-beta-owner@buildfit.local", role: "USER" },
    }),
    prisma.user.upsert({
      where: { email: "vitest-beta-other@buildfit.local" },
      update: { role: "USER" },
      create: { email: "vitest-beta-other@buildfit.local", role: "USER" },
    }),
    prisma.user.upsert({
      where: { email: "vitest-beta-admin@buildfit.local" },
      update: { role: "ADMIN" },
      create: { email: "vitest-beta-admin@buildfit.local", role: "ADMIN" },
    }),
  ]);
  ownerId = owner.id;
  otherOwnerId = otherOwner.id;
  adminId = admin.id;
});

afterAll(async () => {
  await prisma.adminReviewItem.deleteMany({ where: { OR: [{ submittedById: ownerId }, { reviewerId: adminId }] } });
  await prisma.evidenceSource.deleteMany({ where: { OR: [{ submittedById: ownerId }, { reviewedById: adminId }] } });
  await prisma.build.deleteMany({ where: { name: { startsWith: "BetaLoop" } } });
  await prisma.user.deleteMany({ where: { email: { in: ["vitest-beta-owner@buildfit.local", "vitest-beta-other@buildfit.local", "vitest-beta-admin@buildfit.local"] } } });
  await prisma.$disconnect();
});

describe("closed beta user loop", () => {
  it("persists a saved build with claim-backed warnings and required parts", async () => {
    const build = await createBuild({
      name: betaName("claims"),
      vehicleId: "veh-1967-c10",
      vehicleSnapshot: vehicles[0],
      buildGoal: "Engine swap",
      selectedPartIds: ["part-ls-53", "part-4l80e"],
    }, ownerId);

    const reloaded = await getBuild(build.id, ownerId);
    expect(reloaded?.parts.length).toBe(2);
    expect(reloaded?.warnings.length).toBeGreaterThan(0);
    expect(reloaded?.fitmentClaims.length).toBeGreaterThan(0);
    expect(reloaded?.fitmentClaims.some((claim) => claim.claimType === "REQUIRES_SUPPORTING_PART")).toBe(true);
    expect(reloaded?.fitmentClaims.every((claim) => claim.whatItDoesNotProve.includes("not"))).toBe(true);
  });

  it("prevents one user from loading another user's build through the service boundary", async () => {
    const build = await createBuild({
      name: betaName("ownership"),
      vehicleId: "veh-1967-c10",
      vehicleSnapshot: vehicles[0],
      buildGoal: "Engine swap",
      selectedPartIds: ["part-ls-53"],
    }, ownerId);

    await expect(getBuild(build.id, otherOwnerId)).resolves.toBeNull();
  });

  it("creates and disables a read-only share link without edit permission", async () => {
    const build = await createBuild({
      name: betaName("share"),
      vehicleId: "veh-1967-c10",
      vehicleSnapshot: vehicles[0],
      buildGoal: "Engine swap",
      selectedPartIds: ["part-ls-53"],
    }, ownerId);

    const link = await createBuildShareLink(build.id, ownerId);
    expect(link?.shareId).toBeTruthy();
    const shared = await getSharedBuild(link!.shareId);
    expect(shared?.build.id).toBe(build.id);
    await disableBuildShareLink(build.id, ownerId, link!.shareId);
    await expect(getSharedBuild(link!.shareId)).resolves.toBeNull();
  });

  it("lets admin review connect evidence metadata to a fitment claim", async () => {
    const build = await createBuild({
      name: betaName("admin review"),
      vehicleId: "veh-1967-c10",
      vehicleSnapshot: vehicles[0],
      buildGoal: "Engine swap",
      parts: [{ partId: parts[0].id, partSnapshot: parts[0] }],
    }, ownerId);

    const reviewItem = await prisma.adminReviewItem.findFirstOrThrow({
      where: { buildId: build.id, subjectType: "FITMENT_CLAIM", status: "PENDING" },
    });
    await decideReviewItem(reviewItem.id, adminId, "APPROVED", "Reviewed for beta claim metadata only.");
    const claim = await prisma.fitmentClaim.findUniqueOrThrow({ where: { id: reviewItem.fitmentClaimId! }, include: { evidenceSources: true } });
    expect(claim.reviewStatus).toBe("APPROVED");
    expect(claim.evidenceSources.length).toBeGreaterThan(0);
    expect(claim.evidenceSources[0].whatItDoesNotProve).toContain("does not guarantee engineering fitment");
  });

  it("keeps mock 3D placeholders out of the trust/evidence system", () => {
    expect(mock3dModels.length).toBeGreaterThan(0);
    for (const model of mock3dModels) {
      expect(model.isPlaceholder).toBe(true);
      expect(model.trustedForFitment).toBe(false);
      expect(model.trustedForDimensions).toBe(false);
      expect(model.evidenceWeight).toBe("none");
      expect(model.downloadable).toBe(false);
      expect(model.visualDisclaimer).toContain("not verified");
      expect(model.fileSizeBytes).toBeGreaterThan(0);
      expect(model.sourceId).toBeTruthy();
      expect(model.focusPresetId).toBeTruthy();
      expect(model.explodedOffset).toHaveLength(3);
      expect(model.whatItDoesNotProve).toContain("does not prove");
      expect(existsSync(path.join(process.cwd(), "public", model.filePath.replace(/^\//, "")))).toBe(true);
    }
  });

  it("keeps viewer focus and zone metadata explicit about unverified mock evidence", () => {
    expect(viewerFocusPresets.map((preset) => preset.id)).toEqual(["full", "engine", "transmission", "cooling", "brakes"]);
    expect(viewerZones.length).toBeGreaterThan(0);
    expect(viewerZones.every((zone) => zone.evidenceCount === 0)).toBe(true);
    expect(viewerZones.every((zone) => zone.confidenceLevel === "Low")).toBe(true);
    expect(viewerZones.some((zone) => zone.tone === "verified")).toBe(false);
    expect(viewerZones.every((zone) => zone.whatItDoesNotProve.includes("does not prove"))).toBe(true);
  });
});
