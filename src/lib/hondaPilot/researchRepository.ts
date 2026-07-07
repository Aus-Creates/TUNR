import { prisma } from "@/lib/db/client";
import { parseDbJson } from "@/lib/db/json";

interface VehicleGenerationRow {
  id: string;
  generation: string;
  startYear: number;
  endYear: number;
  bodyStyle: string | null;
  engineSummary: string | null;
  transmissionSummary: string | null;
  drivetrainSummary: string | null;
  notes: string | null;
  sourceUrlsJson: string;
}

interface VehicleYearRow {
  id: string;
  modelYear: number;
  exists: boolean | number;
  generationId: string | null;
  bodyStyle: string | null;
  trimsJson: string | null;
  drivetrainOptionsJson: string | null;
  engineOptionsJson: string | null;
  transmissionOptionsJson: string | null;
  noModelReason: string | null;
  notes: string | null;
  sourceUrlsJson: string;
}

interface FitmentClaimRow {
  id: string;
  compatibleVehicleOrYearRange: string;
  partCategory: string;
  partName: string;
  oemPartNumber: string | null;
  aftermarketPartNumbersJson: string;
  fitmentNotes: string;
  exclusions: string | null;
  confidenceLevel: "LOW" | "MEDIUM" | "HIGH" | "VERIFIED";
  evidenceSourceUrl: string;
  evidenceType: string;
  requiresVinCheck: boolean | number;
  requiresTrimCheck: boolean | number;
  requiresDrivetrainCheck: boolean | number;
  requiresTransmissionCheck: boolean | number;
}

interface RepairGuideRow {
  id: string;
  affectedYears: string;
  jobName: string;
  summary: string;
  requiredToolsJson: string;
  estimatedDifficulty: string;
  notesForTunr: string;
  sourceUrlsJson: string;
}

interface KnownIssueRow {
  id: string;
  modelYearRange: string;
  issue: string;
  affectedSystem: string;
  severity: string;
  warningText: string;
  requiresVinCheck: boolean | number;
  sourceUrlsJson: string;
}

function bool(value: boolean | number) {
  return value === true || value === 1;
}

function tableMissing(error: unknown) {
  return error instanceof Error && /no such table|does not exist/i.test(error.message);
}

async function safeQuery<T>(query: () => Promise<T>, fallback: T) {
  try {
    return await query();
  } catch (error) {
    if (tableMissing(error)) return fallback;
    throw error;
  }
}

function mapGeneration(row: VehicleGenerationRow) {
  return {
    id: row.id,
    generation: row.generation,
    startYear: row.startYear,
    endYear: row.endYear,
    bodyStyle: row.bodyStyle,
    engineSummary: row.engineSummary,
    transmissionSummary: row.transmissionSummary,
    drivetrainSummary: row.drivetrainSummary,
    notes: row.notes,
    sourceUrls: parseDbJson<string[]>(row.sourceUrlsJson, []),
  };
}

function mapVehicleYear(row: VehicleYearRow) {
  return {
    id: row.id,
    modelYear: row.modelYear,
    exists: bool(row.exists),
    generationId: row.generationId,
    bodyStyle: row.bodyStyle,
    trims: row.trimsJson ? parseDbJson<string[]>(row.trimsJson, []) : null,
    drivetrainOptions: row.drivetrainOptionsJson ? parseDbJson<string[]>(row.drivetrainOptionsJson, []) : null,
    engineOptions: row.engineOptionsJson ? parseDbJson<string[]>(row.engineOptionsJson, []) : null,
    transmissionOptions: row.transmissionOptionsJson ? parseDbJson<string[]>(row.transmissionOptionsJson, []) : null,
    noModelReason: row.noModelReason,
    notes: row.notes,
    sourceUrls: parseDbJson<string[]>(row.sourceUrlsJson, []),
  };
}

function mapFitmentClaim(row: FitmentClaimRow) {
  return {
    id: row.id,
    compatibleVehicleOrYearRange: row.compatibleVehicleOrYearRange,
    partCategory: row.partCategory,
    partName: row.partName,
    oemPartNumber: row.oemPartNumber,
    aftermarketPartNumbers: parseDbJson<string[]>(row.aftermarketPartNumbersJson, []),
    fitmentNotes: row.fitmentNotes,
    exclusions: row.exclusions,
    confidenceLevel: row.confidenceLevel,
    evidenceSourceUrl: row.evidenceSourceUrl,
    evidenceType: row.evidenceType,
    requiresVinCheck: bool(row.requiresVinCheck),
    requiresTrimCheck: bool(row.requiresTrimCheck),
    requiresDrivetrainCheck: bool(row.requiresDrivetrainCheck),
    requiresTransmissionCheck: bool(row.requiresTransmissionCheck),
  };
}

function mapRepairGuide(row: RepairGuideRow) {
  return {
    id: row.id,
    affectedYears: row.affectedYears,
    jobName: row.jobName,
    summary: row.summary,
    requiredTools: parseDbJson<string[]>(row.requiredToolsJson, []),
    estimatedDifficulty: row.estimatedDifficulty,
    notesForTunr: row.notesForTunr,
    sourceUrls: parseDbJson<string[]>(row.sourceUrlsJson, []),
  };
}

function mapKnownIssue(row: KnownIssueRow) {
  return {
    id: row.id,
    modelYearRange: row.modelYearRange,
    issue: row.issue,
    affectedSystem: row.affectedSystem,
    severity: row.severity,
    warningText: row.warningText,
    requiresVinCheck: bool(row.requiresVinCheck),
    sourceUrls: parseDbJson<string[]>(row.sourceUrlsJson, []),
  };
}

export async function getHondaPilotYearReference(modelYear: number) {
  const rows = await safeQuery(
    () => prisma.$queryRaw<VehicleYearRow[]>`SELECT * FROM "VehicleYearReference" WHERE "make" = 'Honda' AND "model" = 'Pilot' AND "modelYear" = ${modelYear} LIMIT 1`,
    [],
  );
  return rows[0] ? mapVehicleYear(rows[0]) : null;
}

export async function getHondaPilotResearchOverview() {
  const [yearRows, generationRows, fitmentRows, repairRows, issueRows] = await Promise.all([
    safeQuery(() => prisma.$queryRaw<VehicleYearRow[]>`SELECT * FROM "VehicleYearReference" WHERE "make" = 'Honda' AND "model" = 'Pilot' ORDER BY "modelYear" ASC`, []),
    safeQuery(() => prisma.$queryRaw<VehicleGenerationRow[]>`SELECT * FROM "VehicleGenerationReference" WHERE "make" = 'Honda' AND "model" = 'Pilot' ORDER BY "startYear" ASC`, []),
    safeQuery(() => prisma.$queryRaw<FitmentClaimRow[]>`SELECT * FROM "FitmentClaimReference" ORDER BY CASE "confidenceLevel" WHEN 'VERIFIED' THEN 0 WHEN 'HIGH' THEN 1 WHEN 'MEDIUM' THEN 2 ELSE 3 END, "partCategory" ASC LIMIT 8`, []),
    safeQuery(() => prisma.$queryRaw<RepairGuideRow[]>`SELECT * FROM "RepairGuideReference" ORDER BY "jobName" ASC LIMIT 6`, []),
    safeQuery(() => prisma.$queryRaw<KnownIssueRow[]>`SELECT * FROM "KnownIssueReference" ORDER BY CASE "severity" WHEN 'critical' THEN 0 WHEN 'high' THEN 1 ELSE 2 END, "modelYearRange" ASC LIMIT 8`, []),
  ]);

  const years = yearRows.map(mapVehicleYear);
  const generations = generationRows.map(mapGeneration);
  const fitmentClaims = fitmentRows.map(mapFitmentClaim);
  const repairGuides = repairRows.map(mapRepairGuide);
  const knownIssues = issueRows.map(mapKnownIssue);

  return {
    isSeeded: years.length > 0,
    years,
    generations,
    fitmentClaims,
    repairGuides,
    knownIssues,
    counts: {
      years: years.length,
      nonExistentYears: years.filter((year) => !year.exists).length,
      generations: generations.length,
      fitmentClaims: fitmentClaims.length,
      highConfidenceClaims: fitmentClaims.filter((claim) => claim.confidenceLevel === "HIGH" || claim.confidenceLevel === "VERIFIED").length,
      repairGuides: repairGuides.length,
      knownIssues: knownIssues.length,
    },
  };
}

export async function getHondaPilotSearchContext(query: string) {
  const normalized = query.toLowerCase();
  if (!normalized.includes("honda") || !normalized.includes("pilot")) return null;
  const yearMatch = normalized.match(/\b(19\d{2}|20\d{2})\b/);
  const modelYear = yearMatch ? Number(yearMatch[1]) : null;
  if (!modelYear) return { type: "HONDA_PILOT_QUERY" as const, message: "Honda Pilot reference data is available for model-year coverage and evidence-backed starter claims." };

  const reference = await getHondaPilotYearReference(modelYear);
  if (!reference) return null;
  if (!reference.exists) {
    return {
      type: "NO_MODEL_SOLD" as const,
      modelYear,
      message: `${modelYear} Honda Pilot: no Honda Pilot model sold. The first real Honda Pilot model year is 2003.`,
      reference,
    };
  }

  return {
    type: "MODEL_YEAR_FOUND" as const,
    modelYear,
    message: `${modelYear} Honda Pilot reference data exists. Public vehicle/generation data does not prove aftermarket compatibility.`,
    reference,
  };
}

