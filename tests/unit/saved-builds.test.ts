import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db/client";
import { createBuild, duplicateBuild, getBuild, updateBuild } from "@/lib/services/builds.service";
import { parts } from "@/data/mock/parts";
import { vehicles } from "@/data/mock/vehicles";
import type { Part } from "@/types/domain";

let ownerId: string;

function testName(label: string) {
  return `Vitest ${label} ${Date.now()} ${Math.random().toString(16).slice(2)}`;
}

beforeAll(async () => {
  const user = await prisma.user.upsert({
    where: { email: "vitest-build-owner@buildfit.local" },
    update: { role: "USER" },
    create: { email: "vitest-build-owner@buildfit.local", role: "USER" },
  });
  ownerId = user.id;
});

afterAll(async () => {
  await prisma.build.deleteMany({ where: { name: { startsWith: "Vitest" } } });
  await prisma.build.deleteMany({ where: { name: { startsWith: "Copy of Vitest" } } });
  await prisma.user.deleteMany({ where: { email: "vitest-build-owner@buildfit.local" } });
  await prisma.$disconnect();
});

describe("saved builds persistence", () => {
  it("creates a saved build", async () => {
    const build = await createBuild({
      name: testName("create"),
      vehicleId: "veh-1967-c10",
      vehicleSnapshot: vehicles[0],
      buildGoal: "Engine swap",
      selectedPartIds: ["part-ls-53", "part-4l80e"],
    }, ownerId);

    expect(build.id).toBeTruthy();
    expect(build.parts).toHaveLength(2);
    expect(build.overallConfidenceScore).toBeGreaterThan(0);
  });

  it("updates a saved build", async () => {
    const build = await createBuild({
      name: testName("update"),
      vehicleId: "veh-1967-c10",
      vehicleSnapshot: vehicles[0],
      buildGoal: "Engine swap",
      selectedPartIds: ["part-ls-53"],
    }, ownerId);

    const updated = await updateBuild(build.id, {
      name: `${build.name} updated`,
      vehicleId: "veh-1967-c10",
      vehicleSnapshot: vehicles[0],
      buildGoal: "Engine swap",
      selectedPartIds: ["part-ls-53", "part-4l80e"],
    }, ownerId);

    expect(updated?.name).toContain("updated");
    expect(updated?.parts).toHaveLength(2);
  });

  it("duplicates a saved build", async () => {
    const build = await createBuild({
      name: testName("duplicate"),
      vehicleId: "veh-1967-c10",
      vehicleSnapshot: vehicles[0],
      buildGoal: "Engine swap",
      selectedPartIds: ["part-ls-53"],
    }, ownerId);

    const copy = await duplicateBuild(build.id, ownerId);
    expect(copy?.id).not.toEqual(build.id);
    expect(copy?.name).toContain("Copy of");
    expect(copy?.parts[0]?.partSnapshot.id).toEqual("part-ls-53");
  });

  it("preserves saved part snapshot when a catalog part is missing", async () => {
    const deletedPart: Part = { ...parts[0], id: "missing-catalog-part", name: "Snapshot Only Part" };
    const build = await createBuild({
      name: testName("snapshot"),
      vehicleId: "veh-1967-c10",
      vehicleSnapshot: vehicles[0],
      buildGoal: "Engine swap",
      parts: [{ partId: deletedPart.id, partSnapshot: deletedPart }],
    }, ownerId);

    const reloaded = await getBuild(build.id, ownerId);
    expect(reloaded?.parts[0]?.partId).toEqual("missing-catalog-part");
    expect(reloaded?.parts[0]?.partSnapshot.name).toEqual("Snapshot Only Part");
  });
});
