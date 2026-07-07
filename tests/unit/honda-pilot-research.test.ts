import { beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db/client";
import { getHondaPilotResearchOverview, getHondaPilotYearReference } from "@/lib/hondaPilot/researchRepository";
import { seedHondaPilotResearch } from "@/lib/hondaPilot/seedHondaPilotResearch";

beforeAll(async () => {
  await seedHondaPilotResearch();
});

describe("Honda Pilot research seed", () => {
  it("stores 2000-2002 as non-existent Honda Pilot years", async () => {
    for (const year of [2000, 2001, 2002]) {
      const reference = await getHondaPilotYearReference(year);
      expect(reference?.exists).toBe(false);
      expect(reference?.noModelReason).toContain("No Honda Pilot model sold");
    }
  });

  it("stores 2003 as the first valid Honda Pilot model year", async () => {
    const reference = await getHondaPilotYearReference(2003);
    expect(reference?.exists).toBe(true);
    expect(reference?.generationId).toBe("pilot-gen1-2003-2008");
    expect(reference?.engineOptions?.[0]).toContain("3.5L");
  });

  it("preserves the required generation boundaries", async () => {
    const overview = await getHondaPilotResearchOverview();
    expect(overview.generations.map((generation) => `${generation.generation}:${generation.startYear}-${generation.endYear}`)).toEqual([
      "1:2003-2008",
      "2:2009-2015",
      "3:2016-2022",
      "4:2023-2026",
    ]);
  });

  it("loads at least one high-confidence fitment claim with evidence and exclusions", async () => {
    const overview = await getHondaPilotResearchOverview();
    const highConfidenceClaim = overview.fitmentClaims.find((claim) => claim.confidenceLevel === "HIGH");
    expect(highConfidenceClaim).toBeTruthy();
    expect(highConfidenceClaim?.evidenceSourceUrl).toMatch(/^https:\/\//);
    expect(highConfidenceClaim?.evidenceType).toBeTruthy();
    expect(highConfidenceClaim?.exclusions?.toLowerCase()).toContain("verify");
  });

  it("stores recall-aware warnings as VIN-check prompts, not direct recall claims", async () => {
    const overview = await getHondaPilotResearchOverview();
    const recallWarning = overview.knownIssues.find((issue) => issue.requiresVinCheck);
    expect(recallWarning).toBeTruthy();
    expect(recallWarning?.warningText.toLowerCase()).toContain("check vin");
    expect(recallWarning?.warningText.toLowerCase()).not.toContain("your vehicle is recalled");
  });

  it("keeps torque specs nullable until legally/publicly sourced", async () => {
    const rows = await prisma.$queryRaw<Array<{ specValue: string | null; unit: string | null; licenseStatus: string }>>`
      SELECT "specValue", "unit", "licenseStatus" FROM "TorqueSpecReference" WHERE "id" LIKE 'rg-pilot-%-torque-unavailable' LIMIT 5
    `;
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => row.specValue === null && row.unit === null)).toBe(true);
    expect(rows.every((row) => row.licenseStatus === "LICENSED_OR_PUBLIC_SOURCE_REQUIRED")).toBe(true);
  });
});
