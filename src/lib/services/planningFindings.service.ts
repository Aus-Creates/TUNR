import { z } from "zod";
import {
  addDependencyToBuild as addDependencyToBuildRecord,
  getBuildPlanningFindings as getBuildPlanningFindingsRecord,
  updateDependencyFinding as updateDependencyFindingRecord,
  updatePlanningWarning as updatePlanningWarningRecord,
} from "@/lib/db/repositories/planningFindings.repository";
import { getBuild } from "@/lib/services/builds.service";

const dismissReasonSchema = z.enum(["ALREADY_OWN", "DOES_NOT_APPLY", "UNDERSTAND_RISK", "VERIFY_LATER", "OTHER"]);

const dependencyUpdateSchema = z.object({
  status: z.enum(["MISSING", "ADDED_TO_BUILD", "SATISFIED", "DISMISSED"]),
  userDismissReason: dismissReasonSchema.nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
}).superRefine((input, context) => {
  if (input.status === "DISMISSED" && !input.userDismissReason) {
    context.addIssue({ code: "custom", path: ["userDismissReason"], message: "Choose a reason before dismissing this dependency." });
  }
});

const warningUpdateSchema = z.object({
  status: z.enum(["ACTIVE", "ACKNOWLEDGED", "DISMISSED", "RESOLVED"]),
  userDismissReason: dismissReasonSchema.nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
}).superRefine((input, context) => {
  if (input.status === "DISMISSED" && !input.userDismissReason) {
    context.addIssue({ code: "custom", path: ["userDismissReason"], message: "Choose a reason before dismissing this warning." });
  }
});

export async function getBuildPlanningFindings(buildId: string, ownerId: string) {
  const build = await getBuild(buildId, ownerId);
  if (!build) return null;
  return getBuildPlanningFindingsRecord(buildId);
}

export async function updateDependencyFinding(buildId: string, findingId: string, payload: unknown, ownerId: string) {
  const build = await getBuild(buildId, ownerId);
  if (!build) return null;
  return updateDependencyFindingRecord(buildId, findingId, dependencyUpdateSchema.parse(payload));
}

export async function addDependencyToBuild(buildId: string, findingId: string, ownerId: string) {
  const build = await getBuild(buildId, ownerId);
  if (!build) return null;
  return addDependencyToBuildRecord(buildId, findingId);
}

export async function updatePlanningWarning(buildId: string, warningId: string, payload: unknown, ownerId: string) {
  const build = await getBuild(buildId, ownerId);
  if (!build) return null;
  return updatePlanningWarningRecord(buildId, warningId, warningUpdateSchema.parse(payload));
}
