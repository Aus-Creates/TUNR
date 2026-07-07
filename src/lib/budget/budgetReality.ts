import {
  estimateToolAwareDifficulty,
  getMissingRecommendedTools,
  getMissingRequiredTools,
  normalizeToolName,
} from "@/lib/toolAwareDifficulty";

export type BudgetCostStatus = "ESTIMATED" | "PURCHASED" | "INSTALLED" | "SKIPPED";
export type BudgetInstallChoice = "DIY" | "GET_HELP" | "SHOP" | "ALREADY_INSTALLED" | "NOT_SURE";
export type BudgetDifficulty = "EASY" | "MODERATE" | "HARD" | "EXPERT";
export type ToolCostStrategy = "DEFAULT" | "BUY" | "RENT" | "BORROW" | "OWNED" | "SHOP_HANDLED";

export interface ToolCostOverride {
  tool: string;
  strategy: ToolCostStrategy;
  costMin: number | null;
  costMax: number | null;
  notes: string | null;
}

export interface BudgetSettingsInput {
  includeLabor: boolean;
  includeTools: boolean;
  includeConsumables: boolean;
  conservativeMode: boolean;
  userOwnsTools: boolean;
  hasFriendHelp: boolean;
  worksAtShop: boolean;
  toolCostOverrides: ToolCostOverride[];
  notes: string | null;
}

export interface BudgetCalculationItem {
  id: string;
  title: string;
  type: string;
  stageName: string;
  status: string;
  partCategory: string | null;
  budget: {
    estimatedPartCost: number | null;
    actualPartCost: number | null;
    costStatus: BudgetCostStatus;
    notes: string | null;
  } | null;
  installPlan: {
    userInstallChoice: BudgetInstallChoice;
  } | null;
  installProfile: {
    partCategory: string;
    difficulty: BudgetDifficulty;
    estimatedHoursMin: number;
    estimatedHoursMax: number;
    requiredTools: string[];
    commonProblems: string[];
    safetyNotes: string[];
    shopRecommended: boolean;
    postInstallServices: string[];
  } | null;
}

export interface BudgetBreakdownRow {
  label: string;
  itemCount: number;
  listedTotal: number;
  realisticTotalMin: number;
  realisticTotalMax: number;
}

export interface BudgetItemBreakdown {
  id: string;
  title: string;
  stageName: string;
  category: string;
  costStatus: BudgetCostStatus;
  installChoice: BudgetInstallChoice | "NO_PROFILE";
  listedCost: number;
  supportMin: number;
  supportMax: number;
  toolsMin: number;
  toolsMax: number;
  consumablesMin: number;
  consumablesMax: number;
  laborMin: number;
  laborMax: number;
  serviceMin: number;
  serviceMax: number;
  bufferMin: number;
  bufferMax: number;
  realisticMin: number;
  realisticMax: number;
}

export interface BudgetCalculationResult {
  listedPartsTotal: number;
  maintenanceFirstTotal: number;
  supportPartsMin: number;
  supportPartsMax: number;
  toolsMin: number;
  toolsMax: number;
  consumablesMin: number;
  consumablesMax: number;
  laborMin: number;
  laborMax: number;
  serviceMin: number;
  serviceMax: number;
  bufferMin: number;
  bufferMax: number;
  extraCostMin: number;
  extraCostMax: number;
  realisticTotalMin: number;
  realisticTotalMax: number;
  biggestCostDrivers: Array<{ label: string; min: number; max: number }>;
  missingCosts: string[];
  toolInventory: {
    selectedTools: string[];
    missingRequiredTools: string[];
    missingRecommendedTools: string[];
    assumptions: Array<{
      tool: string;
      strategy: ToolCostStrategy;
      min: number;
      max: number;
      source: "DEFAULT" | "USER_OVERRIDE";
    }>;
  };
  breakdown: {
    byStage: BudgetBreakdownRow[];
    byCategory: BudgetBreakdownRow[];
    byStatus: BudgetBreakdownRow[];
    byInstallChoice: BudgetBreakdownRow[];
    items: BudgetItemBreakdown[];
  };
}

export const defaultBudgetSettings: BudgetSettingsInput = {
  includeLabor: true,
  includeTools: true,
  includeConsumables: true,
  conservativeMode: false,
  userOwnsTools: false,
  hasFriendHelp: false,
  worksAtShop: false,
  toolCostOverrides: [],
  notes: null,
};

function clampMoney(value: number) {
  return Math.max(0, Math.ceil(Number.isFinite(value) ? value : 0));
}

function itemText(item: BudgetCalculationItem) {
  return `${item.title} ${item.stageName} ${item.partCategory ?? ""} ${item.installProfile?.partCategory ?? ""}`.toLowerCase();
}

function supportBuffer(item: BudgetCalculationItem, buildGoal: string) {
  const text = itemText(item);
  const goal = buildGoal.toLowerCase();
  if (goal.includes("engine swap") || text.includes("engine swap")) return [0.75, 1.5] as const;
  if (goal.includes("track") || text.includes("track")) return [0.4, 0.8] as const;
  if (text.includes("turbo") || text.includes("supercharger") || text.includes("forced induction")) return [0.4, 1] as const;
  if (goal.includes("transmission swap") || text.includes("transmission swap")) return [0.5, 0.9] as const;
  if (text.includes("brake")) return [0.15, 0.3] as const;
  if (text.includes("suspension") || text.includes("coilover") || text.includes("spring") || text.includes("shock") || text.includes("strut")) return [0.2, 0.35] as const;
  if (text.includes("wheel") || text.includes("tire")) return [0.1, 0.25] as const;
  if (text.includes("maintenance") || item.type === "SERVICE" || item.type === "INSPECTION") return [0.05, 0.15] as const;
  return [0.1, 0.2] as const;
}

function missingToolRange(tool: string) {
  const normalized = normalizeToolName(tool);
  if (normalized.includes("torque wrench")) return [45, 180] as const;
  if (normalized.includes("jack stands")) return [50, 180] as const;
  if (normalized.includes("lift")) return [0, 0] as const;
  if (normalized.includes("brake caliper")) return [15, 80] as const;
  if (normalized.includes("spring compressor")) return [35, 180] as const;
  if (normalized.includes("transmission jack")) return [60, 320] as const;
  if (normalized.includes("engine hoist")) return [75, 450] as const;
  if (normalized.includes("full mechanic")) return [200, 900] as const;
  if (normalized.includes("fabrication")) return [100, 700] as const;
  if (normalized.includes("diagnostic") || normalized.includes("obd") || normalized.includes("wideband")) return [50, 350] as const;
  if (normalized.includes("impact wrench")) return [70, 300] as const;
  if (normalized.includes("puller")) return [25, 150] as const;
  if (normalized.includes("socket")) return [35, 160] as const;
  if (normalized.includes("screwdriver") || normalized.includes("plier") || normalized.includes("pry bar")) return [10, 80] as const;
  if (normalized.includes("fluid") || normalized.includes("bleed") || normalized.includes("drain pan")) return [15, 120] as const;
  return [20, 140] as const;
}

export function normalizeToolCostOverrides(overrides: ToolCostOverride[]) {
  const byTool = new Map<string, ToolCostOverride>();
  for (const override of overrides) {
    const normalized = normalizeToolName(override.tool);
    if (!normalized) continue;
    const costMin = override.costMin === null || override.costMin === undefined ? null : clampMoney(override.costMin);
    const costMax = override.costMax === null || override.costMax === undefined ? null : clampMoney(override.costMax);
    byTool.set(normalized, {
      tool: override.tool.trim(),
      strategy: override.strategy,
      costMin,
      costMax,
      notes: override.notes?.trim() || null,
    });
  }
  return [...byTool.values()].slice(0, 80);
}

function overrideRange(tool: string, override?: ToolCostOverride | null) {
  const [defaultMin, defaultMax] = missingToolRange(tool);
  if (!override || override.strategy === "DEFAULT") {
    return { min: defaultMin, max: defaultMax, strategy: "DEFAULT" as const, source: "DEFAULT" as const };
  }
  if (override.strategy === "BORROW" || override.strategy === "OWNED" || override.strategy === "SHOP_HANDLED") {
    return {
      min: override.costMin ?? 0,
      max: override.costMax ?? 0,
      strategy: override.strategy,
      source: "USER_OVERRIDE" as const,
    };
  }
  const rentMultiplier = override.strategy === "RENT" ? 0.35 : 1;
  const fallbackMin = clampMoney(defaultMin * rentMultiplier);
  const fallbackMax = clampMoney(defaultMax * rentMultiplier);
  const min = override.costMin ?? fallbackMin;
  const max = override.costMax ?? fallbackMax;
  return {
    min: Math.min(min, max),
    max: Math.max(min, max),
    strategy: override.strategy,
    source: "USER_OVERRIDE" as const,
  };
}

function toolRange(
  item: BudgetCalculationItem,
  settings: BudgetSettingsInput,
  ownedTools: string[],
  pricedMissingTools: Set<string>,
  appliedToolAssumptions: BudgetCalculationResult["toolInventory"]["assumptions"],
) {
  const empty = {
    min: 0,
    max: 0,
    missingRequiredTools: [] as string[],
    missingRecommendedTools: [] as string[],
  };
  if (!settings.includeTools || settings.userOwnsTools || settings.worksAtShop || !item.installProfile) return empty;
  const choice = item.installPlan?.userInstallChoice ?? "NOT_SURE";
  if (choice === "SHOP" || choice === "ALREADY_INSTALLED") return empty;
  const result = estimateToolAwareDifficulty({
    profile: {
      partCategory: item.installProfile.partCategory,
      difficulty: item.installProfile.difficulty,
      diyScore: 5,
      estimatedHoursMin: item.installProfile.estimatedHoursMin,
      estimatedHoursMax: item.installProfile.estimatedHoursMax,
      requiredTools: item.installProfile.requiredTools,
      commonProblems: item.installProfile.commonProblems,
      safetyNotes: item.installProfile.safetyNotes,
      shopRecommended: item.installProfile.shopRecommended,
    },
    ownedTools,
  });
  const missingRequiredTools = getMissingRequiredTools(result);
  const missingRecommendedTools = getMissingRecommendedTools(result);
  const missingTools = [
    ...missingRequiredTools.map((tool) => ({ tool, multiplier: 1 })),
    ...missingRecommendedTools.map((tool) => ({ tool, multiplier: 0.6 })),
  ];
  if (missingTools.length === 0) return empty;

  let min = 0;
  let max = 0;
  const overrides = new Map(normalizeToolCostOverrides(settings.toolCostOverrides).map((override) => [normalizeToolName(override.tool), override]));
  for (const missing of missingTools) {
    const key = normalizeToolName(missing.tool);
    if (!key || pricedMissingTools.has(key)) continue;
    pricedMissingTools.add(key);
    const range = overrideRange(missing.tool, overrides.get(key));
    min += range.min * missing.multiplier;
    max += range.max * missing.multiplier;
    appliedToolAssumptions.push({
      tool: missing.tool,
      strategy: range.strategy,
      min: clampMoney(range.min * missing.multiplier),
      max: clampMoney(range.max * missing.multiplier),
      source: range.source,
    });
  }

  if (choice === "GET_HELP") {
    min *= 0.4;
    max *= 0.75;
  }
  if (choice === "NOT_SURE") min = 0;

  return {
    min,
    max,
    missingRequiredTools,
    missingRecommendedTools,
  };
}

function laborRange(item: BudgetCalculationItem, settings: BudgetSettingsInput) {
  if (!settings.includeLabor || !item.installProfile) return [0, 0] as const;
  const choice = item.installPlan?.userInstallChoice ?? "NOT_SURE";
  if (choice === "DIY" || choice === "ALREADY_INSTALLED") return [0, 0] as const;
  const fullMin = item.installProfile.estimatedHoursMin * 90;
  const fullMax = item.installProfile.estimatedHoursMax * 170;
  if (choice === "SHOP") {
    const multiplier = settings.worksAtShop ? 0.5 : 1;
    return [fullMin * multiplier, fullMax * multiplier] as const;
  }
  if (choice === "GET_HELP") {
    const multiplier = settings.hasFriendHelp ? 0.1 : 0.3;
    return [0, fullMax * multiplier] as const;
  }
  const lowMultiplier = settings.conservativeMode ? 0.4 : 0;
  const highMultiplier = settings.hasFriendHelp ? 0.6 : 1;
  return [fullMin * lowMultiplier, fullMax * highMultiplier] as const;
}

function serviceRange(service: string) {
  const text = service.toLowerCase();
  if (text.includes("tune") || text.includes("calibration")) return [350, 1200] as const;
  if (text.includes("alignment") || text.includes("corner balance")) return [110, 350] as const;
  if (text.includes("balance")) return [70, 180] as const;
  if (text.includes("emissions") || text.includes("legal")) return [0, 250] as const;
  if (text.includes("fluid") || text.includes("bleed")) return [30, 180] as const;
  if (text.includes("inspection") || text.includes("test") || text.includes("check")) return [0, 180] as const;
  return [25, 200] as const;
}

function maintenanceFirst(item: BudgetCalculationItem) {
  const text = itemText(item);
  return item.type === "SERVICE"
    || item.type === "INSPECTION"
    || text.includes("safety")
    || text.includes("reliability")
    || text.includes("maintenance")
    || text.includes("baseline")
    || text.includes("rescue");
}

function aggregateRows(items: BudgetItemBreakdown[], key: (item: BudgetItemBreakdown) => string) {
  const rows = new Map<string, BudgetBreakdownRow>();
  for (const item of items) {
    const label = key(item);
    const current = rows.get(label) ?? { label, itemCount: 0, listedTotal: 0, realisticTotalMin: 0, realisticTotalMax: 0 };
    current.itemCount += 1;
    current.listedTotal += item.listedCost;
    current.realisticTotalMin += item.realisticMin;
    current.realisticTotalMax += item.realisticMax;
    rows.set(label, current);
  }
  return [...rows.values()].sort((a, b) => b.realisticTotalMax - a.realisticTotalMax || a.label.localeCompare(b.label));
}

export function calculateBudgetReality(
  items: BudgetCalculationItem[],
  buildGoal: string,
  settings: BudgetSettingsInput = defaultBudgetSettings,
  ownedTools: string[] = [],
): BudgetCalculationResult {
  const missingCosts = new Set<string>();
  const seenServices = new Set<string>();
  const pricedMissingTools = new Set<string>();
  const appliedToolAssumptions: BudgetCalculationResult["toolInventory"]["assumptions"] = [];
  const allMissingRequiredTools = new Set<string>();
  const allMissingRecommendedTools = new Set<string>();
  const itemBreakdowns: BudgetItemBreakdown[] = [];

  for (const item of items) {
    const costStatus = item.budget?.costStatus ?? "ESTIMATED";
    if (costStatus === "SKIPPED" || item.status === "SKIPPED") continue;

    const hasEstimated = item.budget?.estimatedPartCost !== null && item.budget?.estimatedPartCost !== undefined;
    const hasActual = item.budget?.actualPartCost !== null && item.budget?.actualPartCost !== undefined;
    const listedCost = clampMoney(hasActual ? item.budget?.actualPartCost ?? 0 : item.budget?.estimatedPartCost ?? 0);
    const category = item.partCategory ?? item.installProfile?.partCategory ?? item.type.replaceAll("_", " ");
    const installChoice = item.installPlan?.userInstallChoice ?? "NO_PROFILE";

    if (!hasEstimated && !hasActual) missingCosts.add(`${item.title}: add an estimated or actual cost.`);
    if ((costStatus === "PURCHASED" || costStatus === "INSTALLED") && !hasActual) {
      missingCosts.add(`${item.title}: ${costStatus.toLowerCase()} but actual paid cost is missing.`);
    }
    if (item.installProfile && installChoice === "NOT_SURE") {
      missingCosts.add(`${item.title}: choose DIY, help, or shop to narrow labor and tool costs.`);
    }
    if (!item.installProfile && item.type === "PART_CATEGORY") {
      missingCosts.add(`${item.title}: no generic install profile is available, so labor may be understated.`);
    }

    const [supportPercentMin, supportPercentMax] = supportBuffer(item, buildGoal);
    const conservativeExtra = settings.conservativeMode ? 1.2 : 1;
    const supportMin = listedCost * supportPercentMin;
    const supportMax = listedCost * supportPercentMax * conservativeExtra;
    const toolEstimate = toolRange(item, settings, ownedTools, pricedMissingTools, appliedToolAssumptions);
    for (const tool of toolEstimate.missingRequiredTools) allMissingRequiredTools.add(tool);
    for (const tool of toolEstimate.missingRecommendedTools) allMissingRecommendedTools.add(tool);
    if (toolEstimate.missingRequiredTools.length > 0) {
      missingCosts.add(`${item.title}: missing tools budgeted: ${toolEstimate.missingRequiredTools.slice(0, 4).join(", ")}.`);
    }
    if (toolEstimate.missingRecommendedTools.length > 0) {
      missingCosts.add(`${item.title}: optional or setup-dependent tools may still be needed: ${toolEstimate.missingRecommendedTools.slice(0, 4).join(", ")}.`);
    }
    const toolsMin = toolEstimate.min;
    const toolsMax = toolEstimate.max * (settings.conservativeMode ? 1.15 : 1);
    const consumablesMin = settings.includeConsumables && listedCost > 0 ? Math.max(8, listedCost * 0.02) : 0;
    const consumablesMax = settings.includeConsumables && listedCost > 0 ? Math.max(25, listedCost * (settings.conservativeMode ? 0.1 : 0.06)) : 0;
    const [rawLaborMin, rawLaborMax] = laborRange(item, settings);
    const laborMin = rawLaborMin;
    const laborMax = rawLaborMax * (settings.conservativeMode ? 1.15 : 1);

    let serviceMin = 0;
    let serviceMax = 0;
    for (const service of item.installProfile?.postInstallServices ?? []) {
      const key = service.trim().toLowerCase();
      if (!key || seenServices.has(key)) continue;
      seenServices.add(key);
      const [min, max] = serviceRange(service);
      serviceMin += min;
      serviceMax += max * (settings.conservativeMode ? 1.15 : 1);
    }

    const subtotalMin = listedCost + supportMin + toolsMin + consumablesMin + laborMin + serviceMin;
    const subtotalMax = listedCost + supportMax + toolsMax + consumablesMax + laborMax + serviceMax;
    const bufferMin = subtotalMin * (settings.conservativeMode ? 0.1 : 0.05);
    const bufferMax = subtotalMax * (settings.conservativeMode ? 0.2 : 0.12);

    itemBreakdowns.push({
      id: item.id,
      title: item.title,
      stageName: item.stageName,
      category,
      costStatus,
      installChoice,
      listedCost,
      supportMin: clampMoney(supportMin),
      supportMax: clampMoney(supportMax),
      toolsMin: clampMoney(toolsMin),
      toolsMax: clampMoney(toolsMax),
      consumablesMin: clampMoney(consumablesMin),
      consumablesMax: clampMoney(consumablesMax),
      laborMin: clampMoney(laborMin),
      laborMax: clampMoney(laborMax),
      serviceMin: clampMoney(serviceMin),
      serviceMax: clampMoney(serviceMax),
      bufferMin: clampMoney(bufferMin),
      bufferMax: clampMoney(bufferMax),
      realisticMin: clampMoney(subtotalMin + bufferMin),
      realisticMax: clampMoney(subtotalMax + bufferMax),
    });
  }

  const sum = (field: keyof BudgetItemBreakdown) =>
    itemBreakdowns.reduce((total, item) => total + (typeof item[field] === "number" ? item[field] as number : 0), 0);

  const listedPartsTotal = sum("listedCost");
  const supportPartsMin = sum("supportMin");
  const supportPartsMax = sum("supportMax");
  const toolsMin = sum("toolsMin");
  const toolsMax = sum("toolsMax");
  const consumablesMin = sum("consumablesMin");
  const consumablesMax = sum("consumablesMax");
  const laborMin = sum("laborMin");
  const laborMax = sum("laborMax");
  const serviceMin = sum("serviceMin");
  const serviceMax = sum("serviceMax");
  const bufferMin = sum("bufferMin");
  const bufferMax = sum("bufferMax");
  const extraCostMin = supportPartsMin + toolsMin + consumablesMin + laborMin + serviceMin + bufferMin;
  const extraCostMax = supportPartsMax + toolsMax + consumablesMax + laborMax + serviceMax + bufferMax;
  const maintenanceFirstTotal = itemBreakdowns
    .filter((breakdown) => maintenanceFirst(items.find((item) => item.id === breakdown.id)!))
    .reduce((total, item) => total + item.listedCost, 0);

  if (itemBreakdowns.length === 0) missingCosts.add("Add build items and enter costs to calculate a realistic project range.");
  if (!settings.includeLabor) missingCosts.add("Labor is excluded by your budget assumptions.");
  if (!settings.includeTools || settings.userOwnsTools || settings.worksAtShop) missingCosts.add("Tool purchases are excluded or reduced by your assumptions.");

  const costDrivers = [
    { label: "Supporting parts", min: supportPartsMin, max: supportPartsMax },
    { label: "Labor and help", min: laborMin, max: laborMax },
    { label: "Tuning, alignment, and services", min: serviceMin, max: serviceMax },
    { label: "Tools", min: toolsMin, max: toolsMax },
    { label: "Consumables", min: consumablesMin, max: consumablesMax },
    { label: "Mistake buffer", min: bufferMin, max: bufferMax },
  ]
    .filter((driver) => driver.max > 0)
    .sort((a, b) => b.max - a.max)
    .slice(0, 4);

  return {
    listedPartsTotal,
    maintenanceFirstTotal,
    supportPartsMin,
    supportPartsMax,
    toolsMin,
    toolsMax,
    consumablesMin,
    consumablesMax,
    laborMin,
    laborMax,
    serviceMin,
    serviceMax,
    bufferMin,
    bufferMax,
    extraCostMin,
    extraCostMax,
    realisticTotalMin: listedPartsTotal + extraCostMin,
    realisticTotalMax: listedPartsTotal + extraCostMax,
    biggestCostDrivers: costDrivers,
    missingCosts: [...missingCosts],
    toolInventory: {
      selectedTools: ownedTools,
      missingRequiredTools: [...allMissingRequiredTools],
      missingRecommendedTools: [...allMissingRecommendedTools],
      assumptions: appliedToolAssumptions,
    },
    breakdown: {
      byStage: aggregateRows(itemBreakdowns, (item) => item.stageName),
      byCategory: aggregateRows(itemBreakdowns, (item) => item.category),
      byStatus: aggregateRows(itemBreakdowns, (item) => item.costStatus.replaceAll("_", " ")),
      byInstallChoice: aggregateRows(itemBreakdowns, (item) => item.installChoice.replaceAll("_", " ")),
      items: itemBreakdowns,
    },
  };
}
