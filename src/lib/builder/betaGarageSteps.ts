export const betaGarageSteps = [
  {
    id: "vehicle",
    label: "Vehicle",
    description: "Select the vehicle, build goal, and source context.",
    emptyState: "Select a vehicle to start planning this build.",
  },
  {
    id: "health",
    label: "Health Check",
    description: "Check whether maintenance, safety, or diagnosis should come first.",
    emptyState: "Run a health check before planning upgrades.",
  },
  {
    id: "plan",
    label: "Plan",
    description: "Choose a path, add work items, and review compatibility risks.",
    emptyState: "Add at least one planned task or part to generate a useful report.",
  },
  {
    id: "tools",
    label: "Tools",
    description: "Add tools you have and review tool-adjusted install difficulty.",
    emptyState: "Add tools you have so TUNR can estimate install difficulty more realistically.",
  },
  {
    id: "budget",
    label: "Budget",
    description: "Enter costs and review realistic project ranges.",
    emptyState: "Save the build and add item costs to estimate the realistic project total.",
  },
  {
    id: "report",
    label: "Report",
    description: "Review warnings, unknowns, confidence, and share/export options.",
    emptyState: "Save the build before reviewing or sharing the report.",
  },
] as const;

export type BuilderStepId = (typeof betaGarageSteps)[number]["id"];
export type BuilderStepStatus = "not-started" | "in-progress" | "complete";

export interface BetaGarageProgressInput {
  hasVehicle: boolean;
  hasGoal: boolean;
  hasSavedBuild: boolean;
  selectedPartCount: number;
  timelineItemCount?: number;
  hasMaintenanceScan?: boolean;
  ownedToolCount?: number;
  hasBudgetInputs?: boolean;
  hasShareLink?: boolean;
}

export interface BetaGarageStepState {
  id: BuilderStepId;
  label: string;
  description: string;
  emptyState: string;
  status: BuilderStepStatus;
}

const stepIds = new Set<BuilderStepId>(betaGarageSteps.map((step) => step.id));

export function isBuilderStepId(value: string | null | undefined): value is BuilderStepId {
  return Boolean(value && stepIds.has(value as BuilderStepId));
}

function planHasItems(input: BetaGarageProgressInput) {
  return input.selectedPartCount > 0 || Boolean(input.timelineItemCount && input.timelineItemCount > 0);
}

export function getBetaGarageStepStates(input: BetaGarageProgressInput): BetaGarageStepState[] {
  const planStarted = planHasItems(input);
  const toolCount = input.ownedToolCount ?? 0;

  const statusByStep: Record<BuilderStepId, BuilderStepStatus> = {
    vehicle: input.hasVehicle && input.hasGoal ? "complete" : input.hasVehicle || input.hasGoal ? "in-progress" : "not-started",
    health: input.hasMaintenanceScan ? "complete" : input.hasSavedBuild ? "in-progress" : "not-started",
    plan: planStarted ? "complete" : input.hasSavedBuild ? "in-progress" : "not-started",
    tools: toolCount > 0 ? "complete" : planStarted ? "in-progress" : "not-started",
    budget: input.hasBudgetInputs ? "complete" : input.hasSavedBuild ? "in-progress" : "not-started",
    report: input.hasShareLink ? "complete" : input.hasSavedBuild ? "in-progress" : "not-started",
  };

  return betaGarageSteps.map((step) => ({
    ...step,
    status: statusByStep[step.id],
  }));
}

export function getNextBetaGarageAction(input: BetaGarageProgressInput) {
  if (!input.hasVehicle || !input.hasGoal) return "Select a vehicle and build goal to start planning.";
  if (!input.hasSavedBuild) return "Save the build to unlock scans, timeline items, budget, and sharing.";
  if (!input.hasMaintenanceScan) return "Run a health check before planning upgrades.";
  if (!planHasItems(input)) return "Choose a recipe or add at least one planned part or task.";
  if (!input.ownedToolCount) return "Add the tools you have to make install difficulty more realistic.";
  if (!input.hasBudgetInputs) return "Enter item costs or review budget assumptions.";
  return "Review the report and share only after checking warnings and unknowns.";
}

export function getAdjacentBetaGarageStep(currentStep: BuilderStepId, direction: "previous" | "next") {
  const index = betaGarageSteps.findIndex((step) => step.id === currentStep);
  const nextIndex = direction === "next" ? Math.min(betaGarageSteps.length - 1, index + 1) : Math.max(0, index - 1);
  return betaGarageSteps[nextIndex].id;
}
