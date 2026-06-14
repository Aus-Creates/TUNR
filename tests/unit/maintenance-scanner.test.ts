import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { vehicles } from "@/data/mock/vehicles";
import { prisma } from "@/lib/db/client";
import { createBuild, getBuild } from "@/lib/services/builds.service";
import { createMaintenanceScan } from "@/lib/services/maintenanceScans.service";
import { evaluateMaintenanceReadiness, type MaintenanceScanAnswers } from "@/lib/maintenance/maintenanceScanner";

let ownerId: string;

const baselineAnswers: MaintenanceScanAnswers = {
  hasCheckEngineLight: false,
  hasOverheating: false,
  hasOilLeak: false,
  hasCoolantLeak: false,
  hasRoughIdle: false,
  hasMisfire: false,
  hasBrakeIssue: false,
  hasSuspensionNoise: false,
  hasTransmissionIssue: false,
  tireCondition: "GOOD",
  lastOilChangeStatus: "CURRENT",
  lastBrakeServiceStatus: "CURRENT",
  lastCoolantServiceStatus: "CURRENT",
  hasRustConcern: false,
  hasElectricalIssue: false,
};

function testName(label: string) {
  return `Maintenance ${label} ${Date.now()} ${Math.random().toString(16).slice(2)}`;
}

beforeAll(async () => {
  const user = await prisma.user.upsert({
    where: { email: "vitest-maintenance-owner@buildfit.local" },
    update: { role: "USER" },
    create: { email: "vitest-maintenance-owner@buildfit.local", role: "USER" },
  });
  ownerId = user.id;
});

afterAll(async () => {
  await prisma.build.deleteMany({ where: { name: { startsWith: "Maintenance" } } });
  await prisma.user.deleteMany({ where: { email: "vitest-maintenance-owner@buildfit.local" } });
  await prisma.$disconnect();
});

describe("maintenance scanner readiness logic", () => {
  it("returns Diagnose First for warning lights and drivability issues", () => {
    const result = evaluateMaintenanceReadiness({ ...baselineAnswers, hasCheckEngineLight: true, hasRoughIdle: true });
    expect(result.resultStatus).toBe("DIAGNOSE_FIRST");
    expect(result.summary).toContain("Diagnose First");
    expect(result.keyIssues).toContain("Check engine light reported");
  });

  it("returns Safety First for brakes, bad tires, or suspension concerns", () => {
    const result = evaluateMaintenanceReadiness({ ...baselineAnswers, hasBrakeIssue: true, tireCondition: "BAD" });
    expect(result.resultStatus).toBe("SAFETY_FIRST");
    expect(result.keyIssues).toContain("Brake issue reported");
  });

  it("returns Maintenance First for leaks or overdue service", () => {
    const result = evaluateMaintenanceReadiness({ ...baselineAnswers, hasOilLeak: true, lastCoolantServiceStatus: "OVERDUE" });
    expect(result.resultStatus).toBe("MAINTENANCE_FIRST");
    expect(result.keyIssues).toContain("Oil leak reported");
  });

  it("returns Ready to Mod when no blockers are reported", () => {
    const result = evaluateMaintenanceReadiness(baselineAnswers);
    expect(result.resultStatus).toBe("READY_TO_MOD");
  });

  it("returns Unknown when too many answers are skipped and no blocker is known", () => {
    const result = evaluateMaintenanceReadiness({
      ...baselineAnswers,
      hasCheckEngineLight: null,
      hasOverheating: null,
      hasOilLeak: null,
      hasCoolantLeak: null,
      hasRoughIdle: null,
      hasMisfire: null,
      tireCondition: "UNSURE",
      lastOilChangeStatus: "UNKNOWN",
      lastBrakeServiceStatus: "UNKNOWN",
      lastCoolantServiceStatus: "UNKNOWN",
    });
    expect(result.resultStatus).toBe("UNKNOWN_NOT_ENOUGH_INFO");
  });

  it("saves a scan to a user-owned build and exposes latest scan on reload", async () => {
    const build = await createBuild({
      name: testName("persist"),
      vehicleId: "veh-1967-c10",
      vehicleSnapshot: vehicles[0],
      buildGoal: "Engine swap",
      selectedPartIds: [],
    }, ownerId);

    const scan = await createMaintenanceScan(build.id, { ...baselineAnswers, hasCheckEngineLight: true }, ownerId);
    expect(scan?.resultStatus).toBe("DIAGNOSE_FIRST");

    const reloaded = await getBuild(build.id, ownerId);
    expect(reloaded?.latestMaintenanceScan?.resultStatus).toBe("DIAGNOSE_FIRST");
    expect(reloaded?.maintenanceScans).toHaveLength(1);
  });
});
