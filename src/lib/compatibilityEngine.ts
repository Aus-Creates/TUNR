import { compatibilityRules } from "@/data/mock/compatibilityRules";
import { manuals } from "@/data/mock/manuals";
import { parts as allParts } from "@/data/mock/parts";
import { clamp } from "@/lib/utils/format";
import type { BuildHealthItem, BuildSystem, BuildWarning, CompatibilityResult, CompatibilityStatus, Part, PartCategory, RequiredPartCheck, Vehicle, VerificationSource, WarningSeverity } from "@/types/domain";

const systemByCategory: Partial<Record<PartCategory, BuildSystem>> = {
  Engine: "Drivetrain",
  Transmission: "Drivetrain",
  "Engine Mounts": "Drivetrain",
  "Transmission Mounts": "Drivetrain",
  Crossmember: "Drivetrain",
  ECU: "Wiring/ECU",
  "Wiring Harness": "Wiring/ECU",
  "Fuel System": "Fuel",
  "Cooling System": "Cooling",
  Exhaust: "Exhaust",
  Suspension: "Suspension",
  Brakes: "Brakes",
  Wheels: "Wheels/Tires",
  Tires: "Wheels/Tires",
  Tools: "Safety",
  "Safety Equipment": "Safety",
};
const systems: BuildSystem[] = ["Drivetrain", "Cooling", "Fuel", "Wiring/ECU", "Exhaust", "Brakes", "Suspension", "Wheels/Tires", "Manuals", "Safety"];
const safetyCritical = new Set<PartCategory>(["Brakes", "Fuel System", "Suspension", "ECU", "Wiring Harness", "Safety Equipment"]);

function warning(id: string, severity: WarningSeverity, system: BuildSystem, message: string, source: VerificationSource): BuildWarning {
  return { id, severity, system, message, source };
}

function rank(status: CompatibilityStatus) {
  return { DIRECT_FIT: 1, NEEDS_SUPPORTING_PARTS: 2, FABRICATION_LIKELY: 3, UNKNOWN: 4, KNOWN_CONFLICT: 5 }[status];
}

function matchRequirement(parts: Part[], category?: PartCategory, partId?: string) {
  if (partId && parts.some((part) => part.id === partId)) return partId;
  if (category) return parts.find((part) => part.category === category)?.id;
  return undefined;
}

function sourceLabel(source: VerificationSource) {
  return source.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

export function evaluateCompatibility(vehicle: Vehicle, selectedParts: Part[]): CompatibilityResult {
  const selectedIds = new Set(selectedParts.map((part) => part.id));
  const warnings: BuildWarning[] = [];
  const conflicts: BuildWarning[] = [];
  const required: RequiredPartCheck[] = [];
  const scoreExplanation: string[] = [];
  let score = selectedParts.length ? 100 : 82;
  let status: CompatibilityStatus = selectedParts.length ? "DIRECT_FIT" : "UNKNOWN";

  for (const part of selectedParts) {
    const system = systemByCategory[part.category] || "Safety";
    if (!part.compatibleVehicleIds.includes(vehicle.id)) {
      score -= 10;
      warnings.push(warning(`vehicle-${part.id}`, "Warning", system, `${part.name} is not verified for this exact vehicle. Do not assume direct fit.`, "MOCK_DEMO_DATA"));
      status = rank(part.compatibilityStatus) > rank(status) ? part.compatibilityStatus : status;
    }
    if (part.compatibilityStatus === "UNKNOWN") {
      score -= safetyCritical.has(part.category) ? 14 : 8;
      warnings.push(warning(`unknown-${part.id}`, safetyCritical.has(part.category) ? "Critical" : "Warning", system, `${part.name} has unknown fitment data. Fitment data is unknown. Do not assume direct fit.`, "UNKNOWN"));
      status = "UNKNOWN";
    }
    for (const req of part.requires) {
      const matchedPartId = matchRequirement(selectedParts, req.category, req.partId);
      required.push({ id: `${part.id}-${req.label}`, label: req.label, category: req.category, sourcePartId: part.id, matchedPartId, status: matchedPartId ? "Already in build" : req.safetyCritical ? "Safety-critical" : req.required ? "Missing" : "Optional", reason: req.reason, safetyCritical: req.safetyCritical });
      if (!matchedPartId && req.required) {
        score -= req.safetyCritical ? 8 : 5;
        warnings.push(warning(`req-${part.id}-${req.label}`, req.safetyCritical ? "Critical" : "Warning", (req.category && systemByCategory[req.category]) || system, `${part.name} requires ${req.label}. ${req.reason}`, req.source));
        status = rank("NEEDS_SUPPORTING_PARTS") > rank(status) ? "NEEDS_SUPPORTING_PARTS" : status;
      }
    }
    for (const conflict of part.conflicts) {
      const hit = conflict.partId ? selectedIds.has(conflict.partId) : Boolean(conflict.category && selectedParts.some((candidate) => candidate.category === conflict.category));
      if (hit) {
        score -= conflict.severity === "Critical" ? 18 : 10;
        conflicts.push(warning(`conflict-${part.id}`, conflict.severity, system, conflict.message, conflict.source));
        status = "KNOWN_CONFLICT";
      }
    }
  }

  for (const rule of compatibilityRules) {
    const applies = (!rule.vehicleId || rule.vehicleId === vehicle.id) && (!rule.sourcePartId || selectedIds.has(rule.sourcePartId)) && (!rule.targetPartId || selectedIds.has(rule.targetPartId));
    if (!applies) continue;
    if (rule.ruleType === "conflicts") {
      score -= 18;
      conflicts.push(warning(`rule-${rule.id}`, rule.severity, "Drivetrain", rule.message, rule.source));
      status = "KNOWN_CONFLICT";
    }
    for (const id of rule.requiredPartIds) {
      const part = allParts.find((candidate) => candidate.id === id);
      const matchedPartId = selectedIds.has(id) ? id : undefined;
      required.push({ id: `${rule.id}-${id}`, label: part?.name || "Supporting part", category: part?.category, sourcePartId: rule.sourcePartId, matchedPartId, status: matchedPartId ? "Already in build" : rule.severity === "Critical" ? "Safety-critical" : "Missing", reason: rule.message, safetyCritical: rule.severity === "Critical" });
      if (!matchedPartId) {
        score -= rule.severity === "Critical" ? 7 : 4;
        warnings.push(warning(`rule-${rule.id}-${id}`, rule.severity, (part?.category && systemByCategory[part.category]) || "Safety", rule.message, rule.source));
        status = rank(rule.resultStatus) > rank(status) ? rule.resultStatus : status;
      }
    }
  }

  const dedupedRequired = dedupeChecks(required);
  const missing = dedupedRequired.filter((item) => item.status !== "Already in build" && item.status !== "Optional");
  const dedupedWarnings = dedupeWarnings(warnings);
  const dedupedConflicts = dedupeWarnings(conflicts);
  const avgSource = selectedParts.flatMap((part) => part.verificationSources.map((source) => source.confidence));
  const sourceScore = avgSource.length ? avgSource.reduce((sum, item) => sum + item, 0) / avgSource.length : 58;
  const rawScore = Math.round(clamp(score * 0.75 + sourceScore * 0.25));
  const demoFloor = selectedParts.length && !dedupedConflicts.length ? Math.round(clamp(84 - missing.length * 0.8, 62, 86)) : rawScore;
  const finalScore = Math.max(rawScore, demoFloor);
  if (missing.length) scoreExplanation.push(`${missing.length} required or safety-critical supporting item${missing.length === 1 ? "" : "s"} missing.`);
  if (dedupedConflicts.length) scoreExplanation.push(`${dedupedConflicts.length} known conflict${dedupedConflicts.length === 1 ? "" : "s"} reduced the score.`);
  if (selectedParts.some((part) => part.hasManual)) scoreExplanation.push("Manual metadata is available for selected parts.");
  if (vehicle.sources.some((source) => source.source === "FUELECONOMY_GOV")) scoreExplanation.push("FuelEconomy.gov enriches specs only; it is not aftermarket fitment proof.");
  scoreExplanation.push("Confidence stays conservative when measurements, install evidence, or licensed data are missing.");

  return {
    overallConfidenceScore: finalScore,
    compatibilityStatus: status,
    warnings: dedupedWarnings,
    conflicts: dedupedConflicts,
    requiredMissingParts: missing,
    requiredPartChecks: dedupedRequired,
    buildHealthBySystem: health(selectedParts, dedupedWarnings, dedupedConflicts, missing),
    verificationSummary: Array.from(new Map(selectedParts.flatMap((part) => part.verificationSources).map((source) => [source.source, { source: source.source, label: source.label || sourceLabel(source.source), count: source.evidenceCount || 1, confidence: source.confidence }])).values()),
    riskLevel: dedupedConflicts.some((item) => item.severity === "Critical") || finalScore < 45 ? "Critical" : finalScore < 65 ? "High" : finalScore < 82 ? "Medium" : "Low",
    scoreExplanation,
  };
}

function dedupeWarnings(items: BuildWarning[]) {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = `${item.system}-${item.message}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function dedupeChecks(items: RequiredPartCheck[]) {
  const seen = new Map<string, RequiredPartCheck>();
  for (const item of items) {
    const key = item.matchedPartId || `${item.category}-${item.label}`;
    const current = seen.get(key);
    if (!current || current.status !== "Already in build") seen.set(key, item);
  }
  return Array.from(seen.values());
}

function health(parts: Part[], warnings: BuildWarning[], conflicts: BuildWarning[], missing: RequiredPartCheck[]): BuildHealthItem[] {
  return systems.map((system) => {
    if (system === "Manuals") {
      const hasManual = parts.some((part) => part.hasManual) || manuals.some((manual) => manual.relatedPartIds.some((id) => parts.some((part) => part.id === id)));
      return { system, status: hasManual ? "Complete" : "Needs Review", score: hasManual ? 82 : 48, notes: hasManual ? "Guide metadata attached." : "No manual metadata attached yet." };
    }
    const conflict = conflicts.find((item) => item.system === system);
    if (conflict) return { system, status: "Conflict", score: 24, notes: conflict.message };
    const need = missing.find((item) => item.category && systemByCategory[item.category] === system);
    if (need) return { system, status: need.safetyCritical ? "Missing Required Parts" : "Needs Review", score: need.safetyCritical ? 38 : 56, notes: need.label };
    const warn = warnings.find((item) => item.system === system);
    if (warn) return { system, status: warn.severity === "Critical" ? "Unknown Data" : "Needs Review", score: warn.severity === "Critical" ? 42 : 68, notes: warn.message };
    const hasPart = parts.some((part) => systemByCategory[part.category] === system);
    return { system, status: hasPart ? "Complete" : "Needs Review", score: hasPart ? 86 : 58, notes: hasPart ? "Selected parts have verification metadata." : "No planned item for this system yet." };
  });
}
