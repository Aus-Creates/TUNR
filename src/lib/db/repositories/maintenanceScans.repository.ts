import { prisma } from "@/lib/db/client";
import { parseDbJson, stringifyJson } from "@/lib/db/json";
import { evaluateMaintenanceReadiness, type MaintenanceScanAnswers, type MaintenanceReadinessStatus, type MaintenanceServiceStatus, type TireCondition } from "@/lib/maintenance/maintenanceScanner";

export interface MaintenanceScanDto extends MaintenanceScanAnswers {
  id: string;
  buildId: string;
  tireCondition: TireCondition;
  lastOilChangeStatus: MaintenanceServiceStatus;
  lastBrakeServiceStatus: MaintenanceServiceStatus;
  lastCoolantServiceStatus: MaintenanceServiceStatus;
  resultStatus: MaintenanceReadinessStatus;
  summary: string;
  keyIssues: string[];
  recommendedNextSteps: string[];
  answeredQuestionCount: number;
  skippedQuestionCount: number;
  createdAt: string;
  updatedAt: string;
}

type MaintenanceScanRecord = NonNullable<Awaited<ReturnType<typeof prisma.maintenanceScan.findFirst>>>;

export function mapMaintenanceScan(record: MaintenanceScanRecord): MaintenanceScanDto {
  return {
    id: record.id,
    buildId: record.buildId,
    hasCheckEngineLight: record.hasCheckEngineLight,
    hasOverheating: record.hasOverheating,
    hasOilLeak: record.hasOilLeak,
    hasCoolantLeak: record.hasCoolantLeak,
    hasRoughIdle: record.hasRoughIdle,
    hasMisfire: record.hasMisfire,
    hasBrakeIssue: record.hasBrakeIssue,
    hasSuspensionNoise: record.hasSuspensionNoise,
    hasTransmissionIssue: record.hasTransmissionIssue,
    tireCondition: record.tireCondition,
    lastOilChangeStatus: record.lastOilChangeStatus,
    lastBrakeServiceStatus: record.lastBrakeServiceStatus,
    lastCoolantServiceStatus: record.lastCoolantServiceStatus,
    hasRustConcern: record.hasRustConcern,
    hasElectricalIssue: record.hasElectricalIssue,
    resultStatus: record.resultStatus,
    summary: record.summary,
    keyIssues: parseDbJson<string[]>(record.keyIssuesJson, []),
    recommendedNextSteps: parseDbJson<string[]>(record.recommendedNextStepsJson, []),
    answeredQuestionCount: record.answeredQuestionCount,
    skippedQuestionCount: record.skippedQuestionCount,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export async function listMaintenanceScans(buildId: string) {
  const records = await prisma.maintenanceScan.findMany({
    where: { buildId },
    orderBy: { createdAt: "desc" },
  });
  return records.map(mapMaintenanceScan);
}

export async function getLatestMaintenanceScan(buildId: string) {
  const record = await prisma.maintenanceScan.findFirst({
    where: { buildId },
    orderBy: { createdAt: "desc" },
  });
  return record ? mapMaintenanceScan(record) : null;
}

export async function createMaintenanceScan(buildId: string, answers: MaintenanceScanAnswers) {
  const evaluation = evaluateMaintenanceReadiness(answers);
  const record = await prisma.maintenanceScan.create({
    data: {
      buildId,
      hasCheckEngineLight: answers.hasCheckEngineLight ?? null,
      hasOverheating: answers.hasOverheating ?? null,
      hasOilLeak: answers.hasOilLeak ?? null,
      hasCoolantLeak: answers.hasCoolantLeak ?? null,
      hasRoughIdle: answers.hasRoughIdle ?? null,
      hasMisfire: answers.hasMisfire ?? null,
      hasBrakeIssue: answers.hasBrakeIssue ?? null,
      hasSuspensionNoise: answers.hasSuspensionNoise ?? null,
      hasTransmissionIssue: answers.hasTransmissionIssue ?? null,
      tireCondition: answers.tireCondition,
      lastOilChangeStatus: answers.lastOilChangeStatus,
      lastBrakeServiceStatus: answers.lastBrakeServiceStatus,
      lastCoolantServiceStatus: answers.lastCoolantServiceStatus,
      hasRustConcern: answers.hasRustConcern ?? null,
      hasElectricalIssue: answers.hasElectricalIssue ?? null,
      resultStatus: evaluation.resultStatus,
      summary: evaluation.summary,
      keyIssuesJson: stringifyJson(evaluation.keyIssues),
      recommendedNextStepsJson: stringifyJson(evaluation.recommendedNextSteps),
      answeredQuestionCount: evaluation.answeredQuestionCount,
      skippedQuestionCount: evaluation.skippedQuestionCount,
    },
  });
  return mapMaintenanceScan(record);
}
