import type { InstallDifficultyLabel } from "@/lib/installRealism";

export const toolInventoryStorageKey = "tunr:owned-tools";

export function toolInventoryStorageKeyForBuild(buildId?: string | null) {
  return buildId ? `${toolInventoryStorageKey}:${buildId}` : toolInventoryStorageKey;
}

export type ToolAwareDifficultyLevel =
  | "EASY"
  | "MODERATE"
  | "DIFFICULT"
  | "ADVANCED"
  | "PROFESSIONAL_RECOMMENDED";

export interface CommonToolOption {
  label: string;
  aliases: string[];
}

export type Tool = string;
export type ToolInventory = Tool[];
export type DifficultyAdjustmentReason = string;

export interface ToolAwareInstallProfile {
  partCategory: string;
  difficulty: InstallDifficultyLabel;
  diyScore: number;
  estimatedHoursMin: number;
  estimatedHoursMax: number;
  requiredTools: string[];
  commonProblems: string[];
  safetyNotes: string[];
  shopRecommended: boolean;
}

export interface ToolSuggestion {
  tool: string;
  alternatives: string[];
  reason: string;
}

export interface ToolRequirementResult {
  requirement: string;
  canonicalTools: string[];
  satisfied: boolean;
  matchedTool?: string;
  missingTool: string;
  importance: "COMMON" | "IMPORTANT" | "SPECIALTY" | "SAFETY_CRITICAL";
  conditional: boolean;
}

export interface ToolAwareDifficultyResult {
  baseLevel: InstallDifficultyLabel;
  adjustedLevel: ToolAwareDifficultyLevel;
  baseLabel: string;
  adjustedLabel: string;
  score: number;
  missingTools: ToolRequirementResult[];
  matchedTools: ToolRequirementResult[];
  helpfulTools: string[];
  reasons: string[];
  suggestions: ToolSuggestion[];
}

export interface ToolCoverageSummary {
  totalRequirements: number;
  coveredRequirements: number;
  missingRequiredTools: string[];
  missingRecommendedTools: string[];
  safetyCriticalMissingTools: string[];
  specialtyMissingTools: string[];
  helpfulTools: string[];
  highestAdjustedLevel: ToolAwareDifficultyLevel;
  highestAdjustedLabel: string;
  itemsWithDifficultyIncrease: number;
  professionalRecommendedCount: number;
  reasons: DifficultyAdjustmentReason[];
  suggestions: ToolSuggestion[];
  nextAction: string;
}

export const commonToolOptions: CommonToolOption[] = [
  { label: "socket set", aliases: ["basic socket set", "mechanic socket set"] },
  { label: "metric socket set", aliases: ["metric sockets"] },
  { label: "SAE socket set", aliases: ["sae sockets", "standard socket set"] },
  { label: "ratchet", aliases: ["socket ratchet"] },
  { label: "torque wrench", aliases: ["torque wrench set"] },
  { label: "breaker bar", aliases: ["long breaker bar"] },
  { label: "jack", aliases: ["floor jack"] },
  { label: "jack stands", aliases: ["rated jack stands"] },
  { label: "lift", aliases: ["vehicle lift", "two post lift", "four post lift"] },
  { label: "impact wrench", aliases: ["impact gun"] },
  { label: "trim removal tools", aliases: ["trim tools", "panel tools"] },
  { label: "OBD scanner", aliases: ["diagnostic scanner", "scan tool", "obd2 scanner"] },
  { label: "pliers", aliases: ["plier set"] },
  { label: "screwdriver set", aliases: ["screwdrivers"] },
  { label: "pry bar", aliases: ["pry tool"] },
  { label: "brake caliper compressor", aliases: ["brake caliper tool", "brake piston compressor"] },
  { label: "ball joint separator", aliases: ["pickle fork"] },
  { label: "puller set", aliases: ["specialty pullers", "bearing puller"] },
  { label: "spring compressor", aliases: ["spring tools", "strut compressor"] },
  { label: "transmission jack", aliases: ["trans jack"] },
  { label: "engine hoist", aliases: ["engine crane", "cherry picker"] },
  { label: "multimeter", aliases: ["voltmeter", "electrical meter"] },
  { label: "wire crimpers", aliases: ["crimp tool", "crimping tool"] },
];

const baseDifficultyScores: Record<InstallDifficultyLabel, number> = {
  EASY: 1.4,
  MODERATE: 2.4,
  HARD: 3.4,
  EXPERT: 4.4,
};

const baseDifficultyLabels: Record<InstallDifficultyLabel, string> = {
  EASY: "Easy",
  MODERATE: "Moderate",
  HARD: "Hard",
  EXPERT: "Expert",
};

const adjustedLabels: Record<ToolAwareDifficultyLevel, string> = {
  EASY: "Easy",
  MODERATE: "Moderate",
  DIFFICULT: "Difficult",
  ADVANCED: "Advanced",
  PROFESSIONAL_RECOMMENDED: "Professional recommended",
};

const toolDisplayNames: Record<string, string> = {
  "basic socket set": "socket set",
  "brake caliper tool": "brake caliper tool",
  "brake cleaner": "brake cleaner",
  "breaker bar": "breaker bar",
  "boost leak tester": "boost leak tester",
  "ball joint separator": "ball joint separator",
  "clutch alignment tool": "clutch alignment tool",
  "coolant fill/bleed tools": "coolant fill/bleed tools",
  "diagnostic tools": "OBD scanner/diagnostic tools",
  "drain pan": "drain pan",
  "engine hoist": "engine hoist",
  "exhaust hanger tool": "exhaust hanger tool",
  "fabrication tools": "fabrication tools",
  "full mechanic tool set": "full mechanic tool set",
  "hose clamp pliers": "hose clamp pliers",
  "impact wrench": "impact wrench",
  "jack": "jack",
  "jack stands": "jack stands",
  "lift": "lift",
  "lug socket": "lug socket",
  "metric socket set": "metric socket set",
  "obd scanner": "OBD scanner",
  "oxygen sensor socket": "oxygen sensor socket",
  "penetrating oil": "penetrating oil",
  "pliers": "pliers",
  "pry bar": "pry bar",
  "ratchet": "ratchet",
  "sae socket set": "SAE socket set",
  "socket extensions": "socket extensions",
  "socket set": "socket set",
  "spanner wrenches": "spanner wrenches",
  "specialty pullers": "puller set",
  "spring compressor": "spring compressor",
  "screwdrivers": "screwdrivers",
  "tire pressure gauge": "tire pressure gauge",
  "torque wrench": "torque wrench",
  "transmission jack": "transmission jack",
  "trim removal tools": "trim removal tools",
  "wideband/diagnostic tools": "wideband/diagnostic tools",
  "wire crimpers": "wire crimpers",
  "wiring tools": "wiring tools",
};

function cleanToolText(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9+\-/\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeToolName(value: string) {
  const text = cleanToolText(value);
  if (!text) return "";
  if (text.includes("full mechanic") || text.includes("mechanic tool")) return "full mechanic tool set";
  if (text.includes("metric") && text.includes("socket")) return "metric socket set";
  if ((text.includes("sae") || text.includes("standard")) && text.includes("socket")) return "sae socket set";
  if (text.includes("socket extension") || text === "extensions" || text.includes(" extension")) return "socket extensions";
  if (text.includes("ratchet")) return "ratchet";
  if (text.includes("socket")) return "socket set";
  if (text.includes("torque")) return "torque wrench";
  if (text.includes("breaker")) return "breaker bar";
  if (text.includes("jack stand")) return "jack stands";
  if (text.includes("transmission jack") || text.includes("trans jack")) return "transmission jack";
  if (text.includes("floor jack") || text === "jack") return "jack";
  if (text.includes("lift")) return "lift";
  if (text.includes("trim") || text.includes("panel tool")) return "trim removal tools";
  if (text.includes("obd") || text.includes("diagnostic") || text.includes("scan tool")) return "obd scanner";
  if (text.includes("impact")) return "impact wrench";
  if (text.includes("ball joint") || text.includes("pickle fork")) return "ball joint separator";
  if (text.includes("puller")) return "specialty pullers";
  if (text.includes("spring") || text.includes("strut compressor")) return "spring compressor";
  if (text.includes("engine hoist") || text.includes("engine crane") || text.includes("cherry picker")) return "engine hoist";
  if (text.includes("multimeter") || text.includes("voltmeter")) return "multimeter";
  if (text.includes("wire crimp") || text.includes("crimp tool")) return "wire crimpers";
  if (text.includes("screwdriver")) return "screwdrivers";
  if (text.includes("plier")) return "pliers";
  if (text.includes("pry bar") || text.includes("pry tool")) return "pry bar";
  if (text.includes("penetrating oil")) return "penetrating oil";
  if (text.includes("hanger")) return "exhaust hanger tool";
  if (text.includes("oxygen sensor")) return "oxygen sensor socket";
  if (text.includes("brake caliper") || text.includes("brake piston")) return "brake caliper tool";
  if (text.includes("brake cleaner")) return "brake cleaner";
  if (text.includes("lug")) return "lug socket";
  if (text.includes("tire pressure")) return "tire pressure gauge";
  if (text.includes("spanner")) return "spanner wrenches";
  if (text.includes("drain pan")) return "drain pan";
  if (text.includes("hose clamp")) return "hose clamp pliers";
  if (text.includes("coolant") && (text.includes("bleed") || text.includes("fill"))) return "coolant fill/bleed tools";
  if (text.includes("clutch alignment")) return "clutch alignment tool";
  if (text.includes("boost leak")) return "boost leak tester";
  if (text.includes("wideband")) return "wideband/diagnostic tools";
  if (text.includes("fabrication")) return "fabrication tools";
  if (text.includes("wiring")) return "wiring tools";
  return text;
}

export function normalizeToolInventory(tools: string[]) {
  const seen = new Set<string>();
  const normalizedTools: string[] = [];
  for (const tool of tools) {
    const trimmed = tool.trim();
    const normalized = normalizeToolName(trimmed);
    if (!trimmed || !normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    normalizedTools.push(trimmed);
  }
  return normalizedTools.slice(0, 80);
}

function displayToolName(canonicalTool: string) {
  return toolDisplayNames[canonicalTool] ?? canonicalTool;
}

function requirementOptions(requirement: string) {
  const text = cleanToolText(requirement)
    .replace(/\bwhen required\b/g, "")
    .replace(/\bdepending on setup\b/g, "")
    .replace(/\bmay be needed\b/g, "")
    .replace(/\bif applicable\b/g, "")
    .trim();
  const split = text.split(/\s+or\s+|\s*\/\s*/g).map(normalizeToolName).filter(Boolean);
  return [...new Set(split)];
}

function isConditionalRequirement(requirement: string) {
  const text = cleanToolText(requirement);
  return text.includes("when required") || text.includes("depending on setup") || text.includes("may be needed") || text.includes("if applicable");
}

function requirementImportance(requirement: string, canonicalTools: string[]): ToolRequirementResult["importance"] {
  const text = cleanToolText(requirement);
  if (canonicalTools.some((tool) => ["jack stands", "lift", "torque wrench"].includes(tool))) return "SAFETY_CRITICAL";
  if (canonicalTools.some((tool) => ["spring compressor", "transmission jack", "engine hoist"].includes(tool))) return "SPECIALTY";
  if (text.includes("brake") || text.includes("fuel") || text.includes("electrical") || text.includes("diagnostic") || text.includes("wideband")) {
    return "IMPORTANT";
  }
  if (canonicalTools.some((tool) => ["brake caliper tool", "clutch alignment tool", "boost leak tester", "wiring tools", "fabrication tools"].includes(tool))) {
    return "IMPORTANT";
  }
  return "COMMON";
}

function toolIsOwned(requiredTool: string, ownedTools: Set<string>) {
  if (ownedTools.has(requiredTool)) return requiredTool;
  if (requiredTool === "socket set" && (ownedTools.has("metric socket set") || ownedTools.has("sae socket set") || ownedTools.has("full mechanic tool set"))) {
    if (ownedTools.has("metric socket set")) return "metric socket set";
    if (ownedTools.has("sae socket set")) return "sae socket set";
    return "full mechanic tool set";
  }
  if (requiredTool === "metric socket set" && (ownedTools.has("socket set") || ownedTools.has("full mechanic tool set"))) return ownedTools.has("socket set") ? "socket set" : "full mechanic tool set";
  if (requiredTool === "sae socket set" && (ownedTools.has("socket set") || ownedTools.has("full mechanic tool set"))) return ownedTools.has("socket set") ? "socket set" : "full mechanic tool set";
  if (requiredTool === "ratchet" && (ownedTools.has("socket set") || ownedTools.has("metric socket set") || ownedTools.has("sae socket set") || ownedTools.has("full mechanic tool set"))) return "socket set";
  if (requiredTool === "jack stands" && ownedTools.has("lift")) return "lift";
  if (requiredTool === "socket extensions" && ownedTools.has("full mechanic tool set")) return "full mechanic tool set";
  if (requiredTool === "screwdrivers" && ownedTools.has("full mechanic tool set")) return "full mechanic tool set";
  if (requiredTool === "pliers" && ownedTools.has("full mechanic tool set")) return "full mechanic tool set";
  if (requiredTool === "brake caliper tool" && ownedTools.has("brake caliper compressor")) return "brake caliper compressor";
  if (requiredTool === "wire crimpers" && ownedTools.has("wiring tools")) return "wiring tools";
  if (requiredTool === "obd scanner" && ownedTools.has("wideband/diagnostic tools")) return "wideband/diagnostic tools";
  if (requiredTool === "diagnostic tools" && (ownedTools.has("obd scanner") || ownedTools.has("wideband/diagnostic tools"))) {
    return ownedTools.has("obd scanner") ? "obd scanner" : "wideband/diagnostic tools";
  }
  return null;
}

function missingToolPenalty(result: ToolRequirementResult) {
  const conditionalMultiplier = result.conditional ? 0.65 : 1;
  if (result.importance === "SAFETY_CRITICAL") return 1.15 * conditionalMultiplier;
  if (result.importance === "SPECIALTY") return 0.95 * conditionalMultiplier;
  if (result.importance === "IMPORTANT") return 0.7 * conditionalMultiplier;
  return 0.35 * conditionalMultiplier;
}

function adjustedLevelForScore(score: number): ToolAwareDifficultyLevel {
  if (score < 1.8) return "EASY";
  if (score < 2.8) return "MODERATE";
  if (score < 3.7) return "DIFFICULT";
  if (score < 4.6) return "ADVANCED";
  return "PROFESSIONAL_RECOMMENDED";
}

function difficultyRank(level: ToolAwareDifficultyLevel) {
  const ranks: Record<ToolAwareDifficultyLevel, number> = {
    EASY: 1,
    MODERATE: 2,
    DIFFICULT: 3,
    ADVANCED: 4,
    PROFESSIONAL_RECOMMENDED: 5,
  };
  return ranks[level];
}

function baseLevelToAdjustedLevel(level: InstallDifficultyLabel): ToolAwareDifficultyLevel {
  if (level === "EASY") return "EASY";
  if (level === "MODERATE") return "MODERATE";
  if (level === "HARD") return "DIFFICULT";
  return "ADVANCED";
}

function createSuggestion(result: ToolRequirementResult): ToolSuggestion {
  const missing = result.missingTool;
  if (missing.includes("torque wrench")) {
    return {
      tool: missing,
      alternatives: ["Borrow a calibrated torque wrench", "Use a shop for torque-critical work"],
      reason: "Guessing torque on safety-critical fasteners is not a safe shortcut.",
    };
  }
  if (missing.includes("jack stands") || missing.includes("lift")) {
    return {
      tool: missing,
      alternatives: ["Use rated jack stands on a solid surface", "Use a lift", "Do not rely on a jack alone"],
      reason: "Safe vehicle support is required before working underneath or removing wheels.",
    };
  }
  if (missing.includes("spring compressor")) {
    return {
      tool: missing,
      alternatives: ["Use the correct spring compressor", "Have a shop handle compressed spring work"],
      reason: "Compressed springs can store enough energy to cause serious injury.",
    };
  }
  if (missing.includes("transmission jack")) {
    return {
      tool: missing,
      alternatives: ["Rent a transmission jack", "Use a shop for heavy driveline work"],
      reason: "Transmissions are heavy and awkward to balance safely.",
    };
  }
  if (missing.includes("engine hoist")) {
    return {
      tool: missing,
      alternatives: ["Rent an engine hoist", "Plan shop help for engine removal or install"],
      reason: "Engine removal requires controlled lifting equipment.",
    };
  }
  if (missing.includes("diagnostic") || missing.includes("OBD")) {
    return {
      tool: missing,
      alternatives: ["Borrow an OBD scanner", "Plan a diagnostic visit before hard driving"],
      reason: "Diagnostics help confirm the vehicle is healthy after the work.",
    };
  }
  return {
    tool: missing,
    alternatives: ["Borrow, rent, or buy before starting", "Plan help from someone with the tool"],
    reason: "Missing tools usually turn simple jobs into stalled projects.",
  };
}

function uniqueByTool(suggestions: ToolSuggestion[]) {
  const seen = new Set<string>();
  return suggestions.filter((suggestion) => {
    const key = normalizeToolName(suggestion.tool);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function uniqueReasons(reasons: string[]) {
  return [...new Set(reasons)].slice(0, 6);
}

export function estimateToolAwareDifficulty(input: {
  profile: ToolAwareInstallProfile;
  ownedTools: ToolInventory;
}): ToolAwareDifficultyResult {
  const ownedToolSet = new Set(input.ownedTools.map(normalizeToolName).filter(Boolean));
  const requirementResults = input.profile.requiredTools.map((requirement) => {
    const canonicalTools = requirementOptions(requirement);
    const matchedTool = canonicalTools.map((tool) => toolIsOwned(tool, ownedToolSet)).find(Boolean) ?? undefined;
    const missingTool = canonicalTools.map(displayToolName).join(" or ") || requirement;
    return {
      requirement,
      canonicalTools,
      satisfied: Boolean(matchedTool),
      matchedTool: matchedTool ? displayToolName(matchedTool) : undefined,
      missingTool,
      importance: requirementImportance(requirement, canonicalTools),
      conditional: isConditionalRequirement(requirement),
    } satisfies ToolRequirementResult;
  });

  const missingTools = requirementResults.filter((result) => !result.satisfied);
  const matchedTools = requirementResults.filter((result) => result.satisfied);
  let score = baseDifficultyScores[input.profile.difficulty];
  const reasons: string[] = [];
  const helpfulTools: string[] = [];

  for (const missing of missingTools) {
    score += missingToolPenalty(missing);
    if (missing.importance === "SAFETY_CRITICAL") {
      if (missing.missingTool.includes("jack stands") || missing.missingTool.includes("lift")) {
        reasons.push("Jack stands are required for safe underbody work. A jack alone is not enough.");
      } else {
        reasons.push(`Missing ${missing.missingTool} increases difficulty because this job has safety-critical fasteners or vehicle support needs.`);
      }
    } else if (missing.importance === "SPECIALTY") {
      reasons.push(`Specialty tool missing: ${missing.missingTool}. Professional help may be recommended.`);
    } else if (missing.importance === "IMPORTANT") {
      reasons.push(`Missing ${missing.missingTool} adds risk or extra troubleshooting time.`);
    } else {
      reasons.push(`Missing ${missing.missingTool} may slow the install or require a parts-store run.`);
    }
  }

  if (ownedToolSet.has("lift") && requirementResults.some((result) => result.canonicalTools.includes("jack stands") || result.canonicalTools.includes("lift"))) {
    score -= 0.35;
    helpfulTools.push("lift");
    reasons.push("Lift available improves access but does not remove the need for torque verification.");
  }
  if (ownedToolSet.has("impact wrench") && input.profile.commonProblems.some((problem) => /rust|seized|stuck/i.test(problem))) {
    score -= 0.2;
    helpfulTools.push("impact wrench");
    reasons.push("Impact wrench available can help with seized hardware, but final torque still needs a torque wrench.");
  }
  if (ownedToolSet.has("breaker bar") && input.profile.commonProblems.some((problem) => /rust|seized|stuck/i.test(problem))) {
    score -= 0.15;
    helpfulTools.push("breaker bar");
    reasons.push("Breaker bar available helps with stubborn fasteners.");
  }
  if ((ownedToolSet.has("obd scanner") || ownedToolSet.has("wideband/diagnostic tools")) && /engine|turbo|supercharger|cooling|intake|swap/i.test(input.profile.partCategory)) {
    score -= 0.2;
    helpfulTools.push(ownedToolSet.has("obd scanner") ? "OBD scanner" : "wideband/diagnostic tools");
    reasons.push("Diagnostic tools available make post-install checks more realistic.");
  }
  if (matchedTools.some((result) => result.canonicalTools.includes("torque wrench"))) {
    reasons.push("Torque wrench available helps keep torque-critical fasteners controlled.");
  }
  if (matchedTools.some((result) => result.canonicalTools.includes("jack stands") || result.canonicalTools.includes("lift"))) {
    reasons.push("Safe vehicle support is accounted for in your tool list.");
  }

  if (input.profile.shopRecommended) {
    score = Math.max(score, 3.5);
  }

  const clampedScore = Math.min(5, Math.max(1, score));
  const adjustedLevel = adjustedLevelForScore(clampedScore);

  if (missingTools.length === 0 && helpfulTools.length === 0) {
    reasons.push("Your listed tools cover the generic tool list for this category.");
  }

  return {
    baseLevel: input.profile.difficulty,
    adjustedLevel,
    baseLabel: baseDifficultyLabels[input.profile.difficulty],
    adjustedLabel: adjustedLabels[adjustedLevel],
    score: Number(clampedScore.toFixed(1)),
    missingTools,
    matchedTools,
    helpfulTools: [...new Set(helpfulTools)],
    reasons: uniqueReasons(reasons),
    suggestions: uniqueByTool(missingTools.map(createSuggestion)).slice(0, 4),
  };
}

function uniqueToolNames(tools: string[]) {
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const tool of tools) {
    const key = normalizeToolName(tool);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(displayToolName(key));
  }
  return unique;
}

export function getMissingRequiredTools(result: ToolAwareDifficultyResult) {
  return uniqueToolNames(result.missingTools.filter((tool) => !tool.conditional).map((tool) => tool.missingTool));
}

export function getMissingRecommendedTools(result: ToolAwareDifficultyResult) {
  return uniqueToolNames(result.missingTools.filter((tool) => tool.conditional).map((tool) => tool.missingTool));
}

export function calculateToolCoverage(input: {
  profiles: ToolAwareInstallProfile[];
  ownedTools: ToolInventory;
}): ToolCoverageSummary {
  const results = input.profiles.map((profile) => estimateToolAwareDifficulty({ profile, ownedTools: input.ownedTools }));
  const totalRequirements = results.reduce((sum, result) => sum + result.missingTools.length + result.matchedTools.length, 0);
  const coveredRequirements = results.reduce((sum, result) => sum + result.matchedTools.length, 0);
  const missingRequiredTools = uniqueToolNames(results.flatMap((result) => result.missingTools.filter((tool) => !tool.conditional).map((tool) => tool.missingTool)));
  const missingRecommendedTools = uniqueToolNames(results.flatMap((result) => result.missingTools.filter((tool) => tool.conditional).map((tool) => tool.missingTool)));
  const safetyCriticalMissingTools = uniqueToolNames(results.flatMap((result) => result.missingTools.filter((tool) => tool.importance === "SAFETY_CRITICAL").map((tool) => tool.missingTool)));
  const specialtyMissingTools = uniqueToolNames(results.flatMap((result) => result.missingTools.filter((tool) => tool.importance === "SPECIALTY").map((tool) => tool.missingTool)));
  const helpfulTools = uniqueToolNames(results.flatMap((result) => result.helpfulTools));
  const highestAdjustedLevel = results.reduce<ToolAwareDifficultyLevel>(
    (highest, result) => (difficultyRank(result.adjustedLevel) > difficultyRank(highest) ? result.adjustedLevel : highest),
    "EASY",
  );
  const itemsWithDifficultyIncrease = results.filter((result) => difficultyRank(result.adjustedLevel) > difficultyRank(baseLevelToAdjustedLevel(result.baseLevel))).length;
  const professionalRecommendedCount = results.filter((result) => result.adjustedLevel === "PROFESSIONAL_RECOMMENDED").length;
  const suggestions = uniqueByTool(results.flatMap((result) => result.suggestions)).slice(0, 6);
  const reasons = uniqueReasons(results.flatMap((result) => result.reasons)).slice(0, 8);

  let nextAction = "Add planned items with install profiles to estimate tool coverage.";
  if (results.length && input.ownedTools.length === 0) {
    nextAction = "Add the tools you have before deciding whether to DIY these installs.";
  } else if (safetyCriticalMissingTools.length) {
    nextAction = "Resolve missing safety-critical tools before starting underbody, brake, wheel, or torque-critical work.";
  } else if (specialtyMissingTools.length || professionalRecommendedCount > 0) {
    nextAction = "Decide whether to borrow specialty tools, get experienced help, or use a shop.";
  } else if (missingRequiredTools.length || missingRecommendedTools.length) {
    nextAction = "Borrow, rent, or plan around the missing tools before starting.";
  } else if (results.length) {
    nextAction = "Your listed tools cover the generic tool list. Verify vehicle-specific procedures before work.";
  }

  return {
    totalRequirements,
    coveredRequirements,
    missingRequiredTools,
    missingRecommendedTools,
    safetyCriticalMissingTools,
    specialtyMissingTools,
    helpfulTools,
    highestAdjustedLevel,
    highestAdjustedLabel: adjustedLabels[highestAdjustedLevel],
    itemsWithDifficultyIncrease,
    professionalRecommendedCount,
    reasons,
    suggestions,
    nextAction,
  };
}
