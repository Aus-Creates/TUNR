import { z } from "zod";

export const maintenanceReadinessStatuses = ["READY_TO_MOD", "MAINTENANCE_FIRST", "SAFETY_FIRST", "DIAGNOSE_FIRST", "UNKNOWN_NOT_ENOUGH_INFO"] as const;
export const tireConditions = ["GOOD", "WORN", "BAD", "UNSURE", "SKIPPED"] as const;
export const maintenanceServiceStatuses = ["CURRENT", "DUE_SOON", "OVERDUE", "UNKNOWN", "SKIPPED"] as const;

export type MaintenanceReadinessStatus = (typeof maintenanceReadinessStatuses)[number];
export type TireCondition = (typeof tireConditions)[number];
export type MaintenanceServiceStatus = (typeof maintenanceServiceStatuses)[number];

export interface MaintenanceScanAnswers {
  hasCheckEngineLight?: boolean | null;
  hasOverheating?: boolean | null;
  hasOilLeak?: boolean | null;
  hasCoolantLeak?: boolean | null;
  hasRoughIdle?: boolean | null;
  hasMisfire?: boolean | null;
  hasBrakeIssue?: boolean | null;
  hasSuspensionNoise?: boolean | null;
  hasTransmissionIssue?: boolean | null;
  tireCondition: TireCondition;
  lastOilChangeStatus: MaintenanceServiceStatus;
  lastBrakeServiceStatus: MaintenanceServiceStatus;
  lastCoolantServiceStatus: MaintenanceServiceStatus;
  hasRustConcern?: boolean | null;
  hasElectricalIssue?: boolean | null;
}

export interface MaintenanceScanEvaluation {
  resultStatus: MaintenanceReadinessStatus;
  summary: string;
  keyIssues: string[];
  recommendedNextSteps: string[];
  answeredQuestionCount: number;
  skippedQuestionCount: number;
}

const nullableBoolean = z.boolean().nullable().optional();

export const maintenanceScanAnswersSchema = z.object({
  hasCheckEngineLight: nullableBoolean,
  hasOverheating: nullableBoolean,
  hasOilLeak: nullableBoolean,
  hasCoolantLeak: nullableBoolean,
  hasRoughIdle: nullableBoolean,
  hasMisfire: nullableBoolean,
  hasBrakeIssue: nullableBoolean,
  hasSuspensionNoise: nullableBoolean,
  hasTransmissionIssue: nullableBoolean,
  tireCondition: z.enum(tireConditions).default("UNSURE"),
  lastOilChangeStatus: z.enum(maintenanceServiceStatuses).default("UNKNOWN"),
  lastBrakeServiceStatus: z.enum(maintenanceServiceStatuses).default("UNKNOWN"),
  lastCoolantServiceStatus: z.enum(maintenanceServiceStatuses).default("UNKNOWN"),
  hasRustConcern: nullableBoolean,
  hasElectricalIssue: nullableBoolean,
});

export const createMaintenanceScanSchema = maintenanceScanAnswersSchema;

const booleanQuestionKeys = [
  "hasCheckEngineLight",
  "hasOverheating",
  "hasOilLeak",
  "hasCoolantLeak",
  "hasRoughIdle",
  "hasMisfire",
  "hasBrakeIssue",
  "hasSuspensionNoise",
  "hasTransmissionIssue",
  "hasRustConcern",
  "hasElectricalIssue",
] satisfies Array<keyof MaintenanceScanAnswers>;

function addIssue(condition: boolean, issues: string[], issue: string) {
  if (condition) issues.push(issue);
}

function countAnswered(answers: MaintenanceScanAnswers) {
  const answeredBooleans = booleanQuestionKeys.filter((key) => answers[key] !== null && answers[key] !== undefined).length;
  const answeredTire = answers.tireCondition !== "UNSURE" && answers.tireCondition !== "SKIPPED" ? 1 : 0;
  const answeredServices = [answers.lastOilChangeStatus, answers.lastBrakeServiceStatus, answers.lastCoolantServiceStatus].filter(
    (status) => status !== "UNKNOWN" && status !== "SKIPPED",
  ).length;
  return answeredBooleans + answeredTire + answeredServices;
}

export function evaluateMaintenanceReadiness(rawAnswers: MaintenanceScanAnswers): MaintenanceScanEvaluation {
  const answers = maintenanceScanAnswersSchema.parse(rawAnswers);
  const answeredQuestionCount = countAnswered(answers);
  const totalQuestionCount = booleanQuestionKeys.length + 4;
  const skippedQuestionCount = totalQuestionCount - answeredQuestionCount;

  const safetyIssues: string[] = [];
  addIssue(Boolean(answers.hasBrakeIssue), safetyIssues, "Brake issue reported");
  addIssue(answers.tireCondition === "BAD", safetyIssues, "Tires reported as unsafe or badly worn");
  addIssue(Boolean(answers.hasSuspensionNoise), safetyIssues, "Suspension clunk/noise reported");
  addIssue(answers.lastBrakeServiceStatus === "OVERDUE", safetyIssues, "Brake service is overdue");

  const diagnosisIssues: string[] = [];
  addIssue(Boolean(answers.hasCheckEngineLight), diagnosisIssues, "Check engine light reported");
  addIssue(Boolean(answers.hasOverheating), diagnosisIssues, "Overheating reported");
  addIssue(Boolean(answers.hasRoughIdle), diagnosisIssues, "Rough idle reported");
  addIssue(Boolean(answers.hasMisfire), diagnosisIssues, "Misfire reported");
  addIssue(Boolean(answers.hasTransmissionIssue), diagnosisIssues, "Transmission issue reported");
  addIssue(Boolean(answers.hasElectricalIssue), diagnosisIssues, "Electrical problem reported");

  const maintenanceIssues: string[] = [];
  addIssue(Boolean(answers.hasOilLeak), maintenanceIssues, "Oil leak reported");
  addIssue(Boolean(answers.hasCoolantLeak), maintenanceIssues, "Coolant leak reported");
  addIssue(answers.lastOilChangeStatus === "OVERDUE", maintenanceIssues, "Oil change is overdue");
  addIssue(answers.lastCoolantServiceStatus === "OVERDUE", maintenanceIssues, "Coolant service is overdue");
  addIssue(answers.tireCondition === "WORN", maintenanceIssues, "Tires are worn and should be reviewed");
  addIssue(Boolean(answers.hasRustConcern), maintenanceIssues, "Rust concern reported");

  if (safetyIssues.length > 0) {
    return {
      resultStatus: "SAFETY_FIRST",
      summary: "Safety First: you reported safety-critical items. Avoid performance upgrades until the vehicle is inspected and the safety issue is handled.",
      keyIssues: safetyIssues,
      recommendedNextSteps: [
        "Have brakes, tires, suspension, and steering-related concerns inspected before adding performance parts.",
        "Do not treat this scan as a mechanic inspection or safety certification.",
        "After repairs, rerun the Maintenance Scanner and keep the result with the build.",
      ],
      answeredQuestionCount,
      skippedQuestionCount,
    };
  }

  if (diagnosisIssues.length > 0) {
    return {
      resultStatus: "DIAGNOSE_FIRST",
      summary: `Diagnose First: ${diagnosisIssues.slice(0, 2).join(" and ").toLowerCase()} should be diagnosed before modifications.`,
      keyIssues: diagnosisIssues,
      recommendedNextSteps: [
        "Scan for diagnostic trouble codes if a warning light or drivability issue is present.",
        "Fix overheating, misfires, rough idle, transmission, or electrical problems before adding performance parts.",
        "Rerun the scan once the cause is understood and repairs are complete.",
      ],
      answeredQuestionCount,
      skippedQuestionCount,
    };
  }

  if (maintenanceIssues.length > 0) {
    return {
      resultStatus: "MAINTENANCE_FIRST",
      summary: "Maintenance First: the vehicle appears to need baseline maintenance or leak/rust review before modifications.",
      keyIssues: maintenanceIssues,
      recommendedNextSteps: [
        "Handle leaks and overdue fluids before installing upgrade parts.",
        "Create a simple baseline service list: oil, coolant, brakes, tires, belts/hoses, and known leaks.",
        "Save another scan after maintenance is complete.",
      ],
      answeredQuestionCount,
      skippedQuestionCount,
    };
  }

  if (skippedQuestionCount >= 6 || answeredQuestionCount < 9) {
    return {
      resultStatus: "UNKNOWN_NOT_ENOUGH_INFO",
      summary: "Unknown / Not Enough Info: too many health questions were skipped to give a useful modification-readiness recommendation.",
      keyIssues: ["Not enough answered maintenance and safety questions"],
      recommendedNextSteps: [
        "Answer the skipped questions or inspect the vehicle before deciding it is ready for modifications.",
        "At minimum, confirm no warning lights, overheating, brake issues, bad tires, major leaks, or drivability problems.",
      ],
      answeredQuestionCount,
      skippedQuestionCount,
    };
  }

  return {
    resultStatus: "READY_TO_MOD",
    summary: "Ready to Mod: based on your answers, no major maintenance or safety blockers were reported.",
    keyIssues: [],
    recommendedNextSteps: [
      "Start with reversible, well-documented modifications and keep a baseline service record.",
      "Still verify safety-critical systems professionally before high-risk upgrades.",
      "Remember this scan is planning guidance, not a mechanic inspection.",
    ],
    answeredQuestionCount,
    skippedQuestionCount,
  };
}

export function maintenanceStatusLabel(status: MaintenanceReadinessStatus) {
  const labels: Record<MaintenanceReadinessStatus, string> = {
    READY_TO_MOD: "Ready to Mod",
    MAINTENANCE_FIRST: "Maintenance First",
    SAFETY_FIRST: "Safety First",
    DIAGNOSE_FIRST: "Diagnose First",
    UNKNOWN_NOT_ENOUGH_INFO: "Unknown / Not Enough Info",
  };
  return labels[status];
}
