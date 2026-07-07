import { describe, expect, it } from "vitest";
import {
  calculateToolCoverage,
  estimateToolAwareDifficulty,
  getMissingRecommendedTools,
  getMissingRequiredTools,
  normalizeToolName,
  type ToolAwareInstallProfile,
} from "@/lib/toolAwareDifficulty";

function profile(overrides: Partial<ToolAwareInstallProfile>): ToolAwareInstallProfile {
  return {
    partCategory: "Brake pads/rotors",
    difficulty: "MODERATE",
    diyScore: 6,
    estimatedHoursMin: 2,
    estimatedHoursMax: 5,
    requiredTools: ["jack stands", "socket set", "torque wrench"],
    commonProblems: ["seized slide pins", "noise from poor bedding"],
    safetyNotes: ["Brakes are safety-critical. Get help if unsure."],
    shopRecommended: false,
    ...overrides,
  };
}

describe("tool-aware install difficulty", () => {
  it("normalizes common user-entered tool names", () => {
    expect(normalizeToolName("OBD2 scanner")).toBe("obd scanner");
    expect(normalizeToolName("metric sockets")).toBe("metric socket set");
    expect(normalizeToolName("SAE sockets")).toBe("sae socket set");
    expect(normalizeToolName("floor jack")).toBe("jack");
    expect(normalizeToolName("Brake caliper compressor")).toBe("brake caliper tool");
  });

  it("keeps difficulty stable when all required tools are present", () => {
    const result = estimateToolAwareDifficulty({
      profile: profile({}),
      ownedTools: ["jack stands", "socket set", "torque wrench"],
    });

    expect(result.adjustedLevel).toBe("MODERATE");
    expect(result.missingTools).toHaveLength(0);
    expect(getMissingRequiredTools(result)).toHaveLength(0);
  });

  it("raises difficulty when safety-critical brake tools are missing", () => {
    const result = estimateToolAwareDifficulty({
      profile: profile({}),
      ownedTools: ["socket set"],
    });

    expect(result.adjustedLevel).toBe("PROFESSIONAL_RECOMMENDED");
    expect(result.missingTools.map((tool) => tool.missingTool)).toContain("jack stands");
    expect(result.missingTools.map((tool) => tool.missingTool)).toContain("torque wrench");
    expect(result.suggestions.some((suggestion) => suggestion.tool === "torque wrench")).toBe(true);
  });

  it("separates conditional missing tools as recommended planning items", () => {
    const result = estimateToolAwareDifficulty({
      profile: profile({
        partCategory: "Coilovers",
        difficulty: "HARD",
        requiredTools: ["jack stands", "socket set", "torque wrench", "spring tools depending on setup"],
        commonProblems: ["seized bolts", "alignment needed"],
      }),
      ownedTools: ["jack stands", "socket set", "torque wrench"],
    });

    expect(getMissingRequiredTools(result)).not.toContain("spring compressor");
    expect(getMissingRecommendedTools(result)).toContain("spring compressor");
  });

  it("matches custom user tools after normalization", () => {
    const result = estimateToolAwareDifficulty({
      profile: profile({
        requiredTools: ["brake caliper tool", "torque wrench"],
      }),
      ownedTools: ["Brake Caliper Compressor", "torque wrench"],
    });

    expect(result.missingTools).toHaveLength(0);
    expect(result.matchedTools.map((tool) => tool.matchedTool)).toContain("brake caliper tool");
  });

  it("treats a lift as satisfying jack stands or lift and clarifies difficulty", () => {
    const result = estimateToolAwareDifficulty({
      profile: profile({
        partCategory: "Cat-back exhaust",
        difficulty: "MODERATE",
        requiredTools: ["jack stands or lift", "socket set", "penetrating oil", "torque wrench"],
        commonProblems: ["rusted fasteners", "rattles"],
      }),
      ownedTools: ["lift", "socket set", "torque wrench", "penetrating oil", "impact wrench"],
    });

    expect(result.missingTools.some((tool) => tool.missingTool.includes("jack stands"))).toBe(false);
    expect(result.helpfulTools).toContain("lift");
    expect(result.reasons).toContain("Lift available improves access but does not remove the need for torque verification.");
    expect(result.adjustedLevel).toBe("MODERATE");
  });

  it("pushes spring work toward advanced when the specialty tool is missing", () => {
    const result = estimateToolAwareDifficulty({
      profile: profile({
        partCategory: "Lowering springs",
        difficulty: "HARD",
        diyScore: 4,
        requiredTools: ["jack stands", "socket set", "torque wrench", "spring compressor when required"],
        commonProblems: ["unsafe spring compression", "uneven ride height"],
        safetyNotes: ["Compressed springs can cause serious injury."],
        shopRecommended: true,
      }),
      ownedTools: ["jack stands", "socket set", "torque wrench"],
    });

    expect(["ADVANCED", "PROFESSIONAL_RECOMMENDED"]).toContain(result.adjustedLevel);
    expect(result.missingTools.map((tool) => tool.missingTool)).toContain("spring compressor");
    expect(result.suggestions.some((suggestion) => suggestion.tool === "spring compressor")).toBe(true);
  });

  it("handles an install item with no tool list", () => {
    const result = estimateToolAwareDifficulty({
      profile: profile({
        difficulty: "EASY",
        requiredTools: [],
        commonProblems: [],
      }),
      ownedTools: ["socket set"],
    });

    expect(result.adjustedLevel).toBe("EASY");
    expect(result.missingTools).toHaveLength(0);
  });

  it("handles an empty inventory without crashing", () => {
    const result = estimateToolAwareDifficulty({
      profile: profile({}),
      ownedTools: [],
    });

    expect(result.missingTools.length).toBeGreaterThan(0);
    expect(result.adjustedLevel).toBe("PROFESSIONAL_RECOMMENDED");
  });

  it("lets helpful diagnostic tools slightly improve engine-related planning", () => {
    const withoutScanner = estimateToolAwareDifficulty({
      profile: profile({
        partCategory: "Intake",
        difficulty: "EASY",
        requiredTools: ["basic socket set", "screwdrivers", "pliers"],
        commonProblems: ["loose clamps", "engine light after install"],
      }),
      ownedTools: ["socket set", "screwdrivers", "pliers"],
    });
    const withScanner = estimateToolAwareDifficulty({
      profile: profile({
        partCategory: "Intake",
        difficulty: "EASY",
        requiredTools: ["basic socket set", "screwdrivers", "pliers"],
        commonProblems: ["loose clamps", "engine light after install"],
      }),
      ownedTools: ["socket set", "screwdrivers", "pliers", "OBD scanner"],
    });

    expect(withScanner.score).toBeLessThanOrEqual(withoutScanner.score);
    expect(withScanner.helpfulTools).toContain("OBD scanner");
  });

  it("summarizes missing tools across planned work", () => {
    const summary = calculateToolCoverage({
      profiles: [
        profile({}),
        profile({
          partCategory: "Turbo kit",
          difficulty: "EXPERT",
          requiredTools: ["full mechanic tool set", "fabrication tools may be needed", "wideband/diagnostic tools"],
          commonProblems: ["boost leaks", "tuning mismatch"],
          shopRecommended: true,
        }),
      ],
      ownedTools: ["socket set"],
    });

    expect(summary.totalRequirements).toBeGreaterThan(0);
    expect(summary.coveredRequirements).toBeGreaterThan(0);
    expect(summary.missingRequiredTools).toContain("jack stands");
    expect(summary.missingRecommendedTools).toContain("fabrication tools");
    expect(summary.professionalRecommendedCount).toBeGreaterThan(0);
    expect(summary.nextAction).toMatch(/safety-critical|specialty|shop/i);
  });
});
