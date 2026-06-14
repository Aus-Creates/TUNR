import {
  duplicateCategoryWarningRuleId,
  genericFitmentWarningRuleId,
  maintenanceDiagnoseWarningRuleId,
} from "@/data/planningRules";

export interface PlanningItemInput {
  id: string;
  title: string;
  type: string;
  stageName: string;
  partCategory?: string | null;
  installProfileCategory?: string | null;
  status?: string;
}

export interface PlanningRuleSelection {
  itemId: string;
  category: string | null;
  specialWarningRuleIds: string[];
}

const categories = [
  "Big brake kit",
  "Brake pads/rotors",
  "Turbo kit",
  "Supercharger kit",
  "Engine swap",
  "Transmission swap",
  "Radiator/cooling upgrade",
  "Lowering springs",
  "Coilovers",
  "Cat-back exhaust",
  "Headers",
  "Wheels/tires",
  "Clutch",
  "Intake",
] as const;

export type PlanningCategory = (typeof categories)[number];

function itemText(item: PlanningItemInput) {
  return `${item.title} ${item.type} ${item.stageName} ${item.partCategory ?? ""} ${item.installProfileCategory ?? ""}`.toLowerCase();
}

export function inferPlanningCategory(item: PlanningItemInput): PlanningCategory | null {
  if (["INSPECTION", "SERVICE", "TESTING"].includes(item.type.toUpperCase())) return null;
  const text = itemText(item);
  if (text.includes("big brake")) return "Big brake kit";
  if (text.includes("brake pad") || text.includes("brake rotor") || text.includes("brake service") || text.includes("brakes")) return "Brake pads/rotors";
  if (text.includes("supercharger")) return "Supercharger kit";
  if (text.includes("turbo") || text.includes("forced induction")) return "Turbo kit";
  if (text.includes("engine swap")) return "Engine swap";
  if (text.includes("transmission swap") || text.includes("gearbox swap")) return "Transmission swap";
  if (text.includes("radiator") || text.includes("cooling upgrade")) return "Radiator/cooling upgrade";
  if (text.includes("lowering spring")) return "Lowering springs";
  if (text.includes("coilover")) return "Coilovers";
  if (text.includes("cat-back") || text.includes("cat back")) return "Cat-back exhaust";
  if (text.includes("header")) return "Headers";
  if (text.includes("wheel") || text.includes("tire")) return "Wheels/tires";
  if (text.includes("clutch")) return "Clutch";
  if (text.includes("intake")) return "Intake";
  if (text.includes("exhaust") && !text.includes("manifold")) return "Cat-back exhaust";
  return null;
}

export function selectPlanningRules(items: PlanningItemInput[], latestMaintenanceStatus?: string | null): PlanningRuleSelection[] {
  const selections = items.map((item) => ({
    itemId: item.id,
    category: inferPlanningCategory(item),
    specialWarningRuleIds: [] as string[],
  }));
  const categoryCounts = new Map<string, number>();

  for (const selection of selections) {
    if (!selection.category) continue;
    categoryCounts.set(selection.category, (categoryCounts.get(selection.category) ?? 0) + 1);
  }

  for (const selection of selections) {
    if (!selection.category) continue;
    selection.specialWarningRuleIds.push(genericFitmentWarningRuleId);
    if ((categoryCounts.get(selection.category) ?? 0) > 1) {
      selection.specialWarningRuleIds.push(duplicateCategoryWarningRuleId);
    }
    if (
      latestMaintenanceStatus === "DIAGNOSE_FIRST"
      && ["Turbo kit", "Supercharger kit", "Engine swap"].includes(selection.category)
    ) {
      selection.specialWarningRuleIds.push(maintenanceDiagnoseWarningRuleId);
    }
  }

  return selections;
}

export function isSupportedPlanningCategory(value: string): value is PlanningCategory {
  return categories.includes(value as PlanningCategory);
}
