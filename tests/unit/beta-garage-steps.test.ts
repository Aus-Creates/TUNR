import { describe, expect, it } from "vitest";
import {
  betaGarageSteps,
  getAdjacentBetaGarageStep,
  getBetaGarageStepStates,
  getNextBetaGarageAction,
  isBuilderStepId,
} from "@/lib/builder/betaGarageSteps";

describe("beta garage step helpers", () => {
  it("keeps the guided builder steps in the required order", () => {
    expect(betaGarageSteps.map((step) => step.label)).toEqual([
      "Vehicle",
      "Health Check",
      "Plan",
      "Tools",
      "Budget",
      "Report",
    ]);
  });

  it("validates URL step ids without accepting arbitrary strings", () => {
    expect(isBuilderStepId("vehicle")).toBe(true);
    expect(isBuilderStepId("report")).toBe(true);
    expect(isBuilderStepId("marketplace")).toBe(false);
    expect(isBuilderStepId(null)).toBe(false);
  });

  it("marks early steps complete and later steps in progress when a saved build has plan items", () => {
    const states = getBetaGarageStepStates({
      hasVehicle: true,
      hasGoal: true,
      hasSavedBuild: true,
      selectedPartCount: 2,
      timelineItemCount: 4,
      hasMaintenanceScan: true,
      ownedToolCount: 0,
      hasBudgetInputs: false,
      hasShareLink: false,
    });

    expect(states.find((step) => step.id === "vehicle")?.status).toBe("complete");
    expect(states.find((step) => step.id === "health")?.status).toBe("complete");
    expect(states.find((step) => step.id === "plan")?.status).toBe("complete");
    expect(states.find((step) => step.id === "tools")?.status).toBe("in-progress");
    expect(states.find((step) => step.id === "budget")?.status).toBe("in-progress");
    expect(states.find((step) => step.id === "report")?.status).toBe("in-progress");
  });

  it("returns a practical next action for the first missing loop step", () => {
    expect(getNextBetaGarageAction({
      hasVehicle: true,
      hasGoal: true,
      hasSavedBuild: true,
      selectedPartCount: 1,
      hasMaintenanceScan: false,
    })).toContain("Run a health check");

    expect(getNextBetaGarageAction({
      hasVehicle: true,
      hasGoal: true,
      hasSavedBuild: true,
      selectedPartCount: 1,
      hasMaintenanceScan: true,
      ownedToolCount: 0,
    })).toContain("Add the tools");
  });

  it("clamps adjacent navigation at the first and last steps", () => {
    expect(getAdjacentBetaGarageStep("vehicle", "previous")).toBe("vehicle");
    expect(getAdjacentBetaGarageStep("vehicle", "next")).toBe("health");
    expect(getAdjacentBetaGarageStep("report", "next")).toBe("report");
  });
});
