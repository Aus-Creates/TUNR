"use client";

import { Calculator, ChevronDown, ChevronUp, History, Save, SlidersHorizontal, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { normalizeToolName } from "@/lib/toolAwareDifficulty";
import { formatCurrency } from "@/lib/utils/format";

type ToolCostStrategy = "DEFAULT" | "BUY" | "RENT" | "BORROW" | "OWNED" | "SHOP_HANDLED";

interface ToolCostOverride {
  tool: string;
  strategy: ToolCostStrategy;
  costMin: number | null;
  costMax: number | null;
  notes: string | null;
}

interface BudgetSettings {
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

type BooleanSettingKey = Exclude<keyof BudgetSettings, "notes" | "toolCostOverrides">;

interface BreakdownRow {
  label: string;
  itemCount: number;
  listedTotal: number;
  realisticTotalMin: number;
  realisticTotalMax: number;
}

interface BudgetCalculation {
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
    byStage: BreakdownRow[];
    byCategory: BreakdownRow[];
    byStatus: BreakdownRow[];
    byInstallChoice: BreakdownRow[];
  };
}

interface BudgetSnapshot extends BudgetCalculation {
  id: string;
  createdAt: string;
}

interface BudgetResponse {
  settings: BudgetSettings;
  calculation: BudgetCalculation;
  toolInventory?: {
    tools: string[];
    source: "BUILD" | "USER_DEFAULT" | "EMPTY";
    updatedAt: string | null;
  } | null;
  snapshots: BudgetSnapshot[];
}

type BreakdownMode = "stage" | "category" | "status" | "install";

const settingOptions: Array<{ key: BooleanSettingKey; label: string; description: string }> = [
  { key: "includeLabor", label: "Include labor", description: "Estimate shop/help labor from Install Realism hours." },
  { key: "includeTools", label: "Include tools", description: "Estimate missing tool rental or purchase buffers from your saved tool inventory." },
  { key: "includeConsumables", label: "Include consumables", description: "Include fluids, hardware, cleaners, and small supplies." },
  { key: "conservativeMode", label: "Conservative estimate", description: "Use wider buffers for surprises and incomplete plans." },
  { key: "userOwnsTools", label: "I already own tools", description: "Override and remove missing-tool estimates." },
  { key: "hasFriendHelp", label: "I have help", description: "Reduce generic paid-help assumptions." },
  { key: "worksAtShop", label: "I work at a shop", description: "Reduce tool and labor assumptions." },
];

const toolStrategyLabels: Record<ToolCostStrategy, string> = {
  DEFAULT: "Use TUNR estimate",
  BUY: "Buy",
  RENT: "Rent",
  BORROW: "Borrow",
  OWNED: "Already own",
  SHOP_HANDLED: "Shop handles it",
};

const toolStrategyDescriptions: Record<ToolCostStrategy, string> = {
  DEFAULT: "Use the generic planning range for this missing tool.",
  BUY: "Budget as a purchase unless you enter a custom range.",
  RENT: "Budget as a rental unless you enter a custom range.",
  BORROW: "Treat as no direct purchase cost.",
  OWNED: "Override this tool as already covered.",
  SHOP_HANDLED: "Remove DIY tool cost because the shop is expected to handle it.",
};

function normalizeSettings(settings: BudgetSettings): BudgetSettings {
  return {
    ...settings,
    toolCostOverrides: settings.toolCostOverrides ?? [],
  };
}

function parseMoneyInput(value: string) {
  if (!value.trim()) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return null;
  return Math.max(0, Math.round(parsed));
}

export function BudgetRealityCard({ buildId }: { buildId?: string | null }) {
  const [data, setData] = useState<BudgetResponse | null>(null);
  const [settings, setSettings] = useState<BudgetSettings | null>(null);
  const [loading, setLoading] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [showToolCostAssumptions, setShowToolCostAssumptions] = useState(false);
  const [breakdownMode, setBreakdownMode] = useState<BreakdownMode>("stage");

  const loadBudget = useCallback(async () => {
    if (!buildId) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/builds/${buildId}/budget`, { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Budget estimate could not be loaded.");
      setData(payload.budget);
      setSettings(normalizeSettings(payload.budget.settings));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Budget estimate could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [buildId]);

  useEffect(() => {
    const timeout = window.setTimeout(() => void loadBudget(), 0);
    const handleBudgetUpdate = () => void loadBudget();
    window.addEventListener("tunr:budget-updated", handleBudgetUpdate);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("tunr:budget-updated", handleBudgetUpdate);
    };
  }, [loadBudget]);

  async function saveSettings() {
    if (!buildId || !settings) return;
    setSaveState("saving");
    try {
      const response = await fetch(`/api/builds/${buildId}/budget`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Settings update failed.");
      setData(payload.budget);
      setSettings(normalizeSettings(payload.budget.settings));
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  }

  async function saveSnapshot() {
    if (!buildId) return;
    setSaveState("saving");
    try {
      const response = await fetch(`/api/builds/${buildId}/budget/snapshot`, { method: "POST" });
      if (!response.ok) throw new Error("Snapshot failed.");
      await loadBudget();
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  }

  const breakdownRows = useMemo(() => {
    if (!data) return [];
    if (breakdownMode === "category") return data.calculation.breakdown.byCategory;
    if (breakdownMode === "status") return data.calculation.breakdown.byStatus;
    if (breakdownMode === "install") return data.calculation.breakdown.byInstallChoice;
    return data.calculation.breakdown.byStage;
  }, [breakdownMode, data]);

  const toolCostRows = useMemo(() => {
    const rows = new Map<string, string>();
    for (const tool of data?.calculation.toolInventory.missingRequiredTools ?? []) rows.set(normalizeToolName(tool), tool);
    for (const tool of data?.calculation.toolInventory.missingRecommendedTools ?? []) rows.set(normalizeToolName(tool), tool);
    for (const override of settings?.toolCostOverrides ?? []) rows.set(normalizeToolName(override.tool), override.tool);
    return [...rows.entries()]
      .filter(([key]) => Boolean(key))
      .map(([, tool]) => tool)
      .sort((a, b) => a.localeCompare(b));
  }, [data, settings]);

  function appliedToolAssumption(tool: string) {
    const key = normalizeToolName(tool);
    return data?.calculation.toolInventory.assumptions.find((assumption) => normalizeToolName(assumption.tool) === key) ?? null;
  }

  function toolOverride(tool: string) {
    const key = normalizeToolName(tool);
    return settings?.toolCostOverrides.find((override) => normalizeToolName(override.tool) === key) ?? null;
  }

  function updateToolOverride(tool: string, patch: Partial<ToolCostOverride>) {
    setSettings((current) => {
      if (!current) return current;
      const key = normalizeToolName(tool);
      const existing = current.toolCostOverrides.find((override) => normalizeToolName(override.tool) === key);
      const nextOverride: ToolCostOverride = {
        tool: existing?.tool ?? tool,
        strategy: existing?.strategy ?? "DEFAULT",
        costMin: existing?.costMin ?? null,
        costMax: existing?.costMax ?? null,
        notes: existing?.notes ?? null,
        ...patch,
      };
      const nextOverrides = current.toolCostOverrides.filter((override) => normalizeToolName(override.tool) !== key);
      if (nextOverride.strategy !== "DEFAULT" || nextOverride.costMin !== null || nextOverride.costMax !== null || nextOverride.notes) {
        nextOverrides.push(nextOverride);
      }
      return { ...current, toolCostOverrides: nextOverrides };
    });
    setSaveState("idle");
  }

  function removeToolOverride(tool: string) {
    const key = normalizeToolName(tool);
    setSettings((current) => current ? {
      ...current,
      toolCostOverrides: current.toolCostOverrides.filter((override) => normalizeToolName(override.tool) !== key),
    } : current);
    setSaveState("idle");
  }

  if (!buildId) {
    return (
      <section className="rounded-lg border border-[#263241] bg-[#111821] p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66717F]">Budget Reality</p>
        <h2 className="mt-1 text-sm font-semibold text-[#F4F7FA]">Save the build to start budgeting</h2>
        <p className="mt-2 text-xs leading-5 text-[#9BA8B5]">Saved builds can track user-entered prices, assumptions, and budget history.</p>
      </section>
    );
  }

  const calculation = data?.calculation;
  const toolSourceCopy = {
    BUILD: "this build",
    USER_DEFAULT: "your default tool list",
    EMPTY: "no saved tool list",
  } as const;

  return (
    <section className="rounded-lg border border-[#263241] bg-[#111821] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66717F]">Budget Reality</p>
          <h2 className="mt-1 text-sm font-semibold text-[#F4F7FA]">Realistic project range</h2>
          <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">Planning estimate only, not a quote.</p>
        </div>
        <Calculator className="h-5 w-5 text-[#35D3FF]" aria-hidden="true" />
      </div>

      {loading && !calculation ? <p className="mt-4 text-sm text-[#9BA8B5]">Calculating budget...</p> : null}
      {error ? <p className="mt-3 rounded-md border border-[#FF4D4F]/40 bg-[#35171b] p-2 text-xs text-[#ffb3b4]">{error}</p> : null}

      {calculation ? (
        <>
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-[#9BA8B5]">Listed parts</span>
              <span className="font-semibold text-[#F4F7FA]">{formatCurrency(calculation.listedPartsTotal)}</span>
            </div>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-[#9BA8B5]">Estimated extras</span>
              <span className="font-semibold text-[#F4B740]">{formatCurrency(calculation.extraCostMin)}-{formatCurrency(calculation.extraCostMax)}</span>
            </div>
            <div className="border-t border-[#263241] pt-3">
              <p className="text-xs text-[#66717F]">Realistic project total</p>
              <p className="mt-1 text-xl font-semibold text-[#F4F7FA]">
                {formatCurrency(calculation.realisticTotalMin)}-{formatCurrency(calculation.realisticTotalMax)}
              </p>
            </div>
          </div>

          {calculation.missingCosts.length ? (
            <p className="mt-3 rounded-md border border-[#F4B740]/35 bg-[#2a2112] p-3 text-xs leading-5 text-[#ffd77a]">
              {calculation.missingCosts.length} budget input{calculation.missingCosts.length === 1 ? "" : "s"} still need review.
            </p>
          ) : null}

          <button
            type="button"
            onClick={() => setShowDetails((value) => !value)}
            className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm font-semibold text-[#F4F7FA]"
          >
            {showDetails ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            {showDetails ? "Hide budget details" : "Budget details and assumptions"}
          </button>

          {showDetails && settings ? (
            <div className="mt-4 space-y-5 border-t border-[#263241] pt-4">
              <div>
                <h3 className="text-sm font-semibold text-[#F4F7FA]">Cost categories</h3>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  {[
                    ["Supporting parts", calculation.supportPartsMin, calculation.supportPartsMax],
                    ["Tools", calculation.toolsMin, calculation.toolsMax],
                    ["Consumables", calculation.consumablesMin, calculation.consumablesMax],
                    ["Labor/services", calculation.laborMin, calculation.laborMax],
                    ["Tuning/alignment", calculation.serviceMin, calculation.serviceMax],
                    ["Mistake buffer", calculation.bufferMin, calculation.bufferMax],
                  ].map(([label, min, max]) => (
                    <div key={String(label)} className="border-b border-[#263241] py-2">
                      <p className="text-[#66717F]">{label}</p>
                      <p className="mt-1 font-semibold text-[#F4F7FA]">{formatCurrency(Number(min))}-{formatCurrency(Number(max))}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs text-[#9BA8B5]">Maintenance-first listed items: {formatCurrency(calculation.maintenanceFirstTotal)}</p>
                <div className="mt-3 rounded-md border border-[#263241] bg-[#0B0F14] p-3 text-xs leading-5 text-[#9BA8B5]">
                  <p className="font-semibold text-[#F4F7FA]">Tool inventory used</p>
                  <p className="mt-1">
                    {calculation.toolInventory.selectedTools.length} selected tool{calculation.toolInventory.selectedTools.length === 1 ? "" : "s"} from {data.toolInventory ? toolSourceCopy[data.toolInventory.source] : "saved inventory"}.
                  </p>
                  {calculation.toolInventory.missingRequiredTools.length ? (
                    <p className="mt-1 text-[#ffd77a]">
                      Missing tools budgeted: {calculation.toolInventory.missingRequiredTools.slice(0, 5).join(", ")}.
                    </p>
                  ) : (
                    <p className="mt-1 text-[#a7f3c8]">No generic required tools are missing from the saved inventory.</p>
                  )}
                </div>
              </div>

              <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                <button
                  type="button"
                  onClick={() => setShowToolCostAssumptions((value) => !value)}
                  className="flex w-full items-start justify-between gap-3 text-left"
                >
                  <span>
                    <span className="flex items-center gap-2 text-sm font-semibold text-[#F4F7FA]">
                      <SlidersHorizontal className="h-4 w-4 text-[#35D3FF]" aria-hidden="true" />
                      Tool Cost Assumptions
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-[#9BA8B5]">
                      Override rental, purchase, borrow, or shop-handled assumptions for missing tools. This changes planning buffers only.
                    </span>
                  </span>
                  {showToolCostAssumptions ? <ChevronUp className="h-4 w-4 text-[#9BA8B5]" /> : <ChevronDown className="h-4 w-4 text-[#9BA8B5]" />}
                </button>

                {showToolCostAssumptions ? (
                  <div className="mt-4 space-y-3">
                    {toolCostRows.length === 0 ? (
                      <p className="rounded-md border border-[#263241] bg-[#111821] p-3 text-xs leading-5 text-[#9BA8B5]">
                        No missing tool costs to adjust right now. Add planned items, choose DIY/help/not-sure install choices, or update your tool inventory.
                      </p>
                    ) : null}

                    {toolCostRows.map((tool) => {
                      const override = toolOverride(tool);
                      const applied = appliedToolAssumption(tool);
                      const strategy = override?.strategy ?? "DEFAULT";
                      return (
                        <div key={normalizeToolName(tool)} className="rounded-md border border-[#263241] bg-[#111821] p-3">
                          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                            <div>
                              <p className="text-sm font-semibold text-[#F4F7FA]">{tool}</p>
                              <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">
                                Current budgeted range: {formatCurrency(applied?.min ?? 0)}-{formatCurrency(applied?.max ?? 0)}
                                {applied?.source === "USER_OVERRIDE" ? " from your override." : " from TUNR's generic estimate."}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeToolOverride(tool)}
                              className="inline-flex min-h-9 w-fit items-center justify-center gap-2 rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-xs font-semibold text-[#9BA8B5] hover:text-[#FF4D4F]"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Reset
                            </button>
                          </div>

                          <div className="mt-3 grid gap-2 md:grid-cols-[1.2fr_1fr_1fr]">
                            <label className="block">
                              <span className="mb-1 block text-xs font-medium text-[#9BA8B5]">Assumption</span>
                              <select
                                value={strategy}
                                onChange={(event) => updateToolOverride(tool, { strategy: event.target.value as ToolCostStrategy })}
                                className="h-10 w-full rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm text-[#F4F7FA]"
                              >
                                {Object.entries(toolStrategyLabels).map(([value, label]) => (
                                  <option key={value} value={value}>{label}</option>
                                ))}
                              </select>
                            </label>
                            <label className="block">
                              <span className="mb-1 block text-xs font-medium text-[#9BA8B5]">Low override</span>
                              <input
                                type="number"
                                min={0}
                                value={override?.costMin ?? ""}
                                onChange={(event) => updateToolOverride(tool, { costMin: parseMoneyInput(event.target.value) })}
                                placeholder="Auto"
                                className="h-10 w-full rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm text-[#F4F7FA] placeholder:text-[#66717F]"
                              />
                            </label>
                            <label className="block">
                              <span className="mb-1 block text-xs font-medium text-[#9BA8B5]">High override</span>
                              <input
                                type="number"
                                min={0}
                                value={override?.costMax ?? ""}
                                onChange={(event) => updateToolOverride(tool, { costMax: parseMoneyInput(event.target.value) })}
                                placeholder="Auto"
                                className="h-10 w-full rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm text-[#F4F7FA] placeholder:text-[#66717F]"
                              />
                            </label>
                          </div>

                          <label className="mt-2 block">
                            <span className="mb-1 block text-xs font-medium text-[#9BA8B5]">Notes</span>
                            <input
                              value={override?.notes ?? ""}
                              onChange={(event) => updateToolOverride(tool, { notes: event.target.value || null })}
                              placeholder="Example: borrow from neighbor, rent for one weekend, already in shared garage"
                              className="h-10 w-full rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm text-[#F4F7FA] placeholder:text-[#66717F]"
                            />
                          </label>
                          <p className="mt-2 text-xs leading-5 text-[#66717F]">{toolStrategyDescriptions[strategy]}</p>
                        </div>
                      );
                    })}

                    <p className="rounded-md border border-[#788394]/25 bg-[#111821] p-3 text-xs leading-5 text-[#9BA8B5]">
                      Save assumptions to recalculate the budget. These are planning overrides, not tool recommendations or guaranteed market prices.
                    </p>
                  </div>
                ) : null}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#F4F7FA]">Assumptions</h3>
                <div className="mt-3 space-y-2">
                  {settingOptions.map((option) => (
                    <label key={option.key} className="flex items-start gap-3 border-b border-[#263241] py-2">
                      <input
                        type="checkbox"
                        checked={Boolean(settings[option.key])}
                        onChange={(event) => {
                          setSettings((current) => current ? { ...current, [option.key]: event.target.checked } : current);
                          setSaveState("idle");
                        }}
                        className="mt-1 h-4 w-4 accent-[#2F8CFF]"
                      />
                      <span>
                        <span className="block text-sm font-medium text-[#F4F7FA]">{option.label}</span>
                        <span className="mt-0.5 block text-xs leading-5 text-[#9BA8B5]">{option.description}</span>
                      </span>
                    </label>
                  ))}
                </div>
                <textarea
                  value={settings.notes ?? ""}
                  onChange={(event) => {
                    setSettings((current) => current ? { ...current, notes: event.target.value } : current);
                    setSaveState("idle");
                  }}
                  rows={2}
                  placeholder="Optional assumption notes"
                  className="mt-3 w-full rounded-md border border-[#263241] bg-[#0B0F14] px-3 py-2 text-sm text-[#F4F7FA] placeholder:text-[#66717F]"
                />
                <button
                  type="button"
                  onClick={() => void saveSettings()}
                  disabled={saveState === "saving"}
                  className="mt-2 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md bg-[#2F8CFF] px-3 text-sm font-semibold text-white disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {saveState === "saving" ? "Saving" : "Apply assumptions"}
                </button>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#F4F7FA]">Biggest cost drivers</h3>
                <div className="mt-2 space-y-2 text-xs">
                  {calculation.biggestCostDrivers.map((driver) => (
                    <div key={driver.label} className="flex items-center justify-between gap-3 border-b border-[#263241] py-2">
                      <span className="text-[#9BA8B5]">{driver.label}</span>
                      <span className="font-semibold text-[#F4F7FA]">{formatCurrency(driver.min)}-{formatCurrency(driver.max)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-[#F4F7FA]">Detailed breakdown</h3>
                  <div className="flex rounded-md border border-[#263241] bg-[#0B0F14] p-1">
                    {([
                      ["stage", "Stage"],
                      ["category", "Category"],
                      ["status", "Status"],
                      ["install", "Install"],
                    ] as Array<[BreakdownMode, string]>).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setBreakdownMode(value)}
                        className={`rounded px-2 py-1 text-[11px] font-semibold ${breakdownMode === value ? "bg-[#2F8CFF] text-white" : "text-[#9BA8B5]"}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-3 divide-y divide-[#263241]">
                  {breakdownRows.map((row) => (
                    <div key={row.label} className="grid grid-cols-[1fr_auto] gap-3 py-2 text-xs">
                      <div>
                        <p className="font-medium text-[#F4F7FA]">{row.label}</p>
                        <p className="mt-0.5 text-[#66717F]">{row.itemCount} item{row.itemCount === 1 ? "" : "s"} / listed {formatCurrency(row.listedTotal)}</p>
                      </div>
                      <p className="text-right font-semibold text-[#9fd0ff]">{formatCurrency(row.realisticTotalMin)}-{formatCurrency(row.realisticTotalMax)}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#F4F7FA]">Budget history</h3>
                    <p className="mt-1 text-xs text-[#9BA8B5]">Save a snapshot when you want a deliberate comparison point.</p>
                  </div>
                  <History className="h-4 w-4 text-[#35D3FF]" aria-hidden="true" />
                </div>
                <button
                  type="button"
                  onClick={() => void saveSnapshot()}
                  disabled={saveState === "saving"}
                  className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md border border-[#2F8CFF]/50 bg-[#10233a] px-3 text-sm font-semibold text-[#9fd0ff] disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  Save budget snapshot
                </button>
                <div className="mt-3 space-y-2">
                  {data.snapshots.length === 0 ? <p className="text-xs text-[#66717F]">No saved snapshots yet.</p> : null}
                  {data.snapshots.slice(0, 5).map((snapshot) => (
                    <div key={snapshot.id} className="flex items-center justify-between gap-3 border-b border-[#263241] py-2 text-xs">
                      <span className="text-[#9BA8B5]">{new Date(snapshot.createdAt).toLocaleString()}</span>
                      <span className="font-semibold text-[#F4F7FA]">{formatCurrency(snapshot.realisticTotalMin)}-{formatCurrency(snapshot.realisticTotalMax)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#F4F7FA]">Missing costs to consider</h3>
                <ul className="mt-2 space-y-2 text-xs leading-5 text-[#9BA8B5]">
                  {calculation.missingCosts.slice(0, 8).map((item) => <li key={item}>- {item}</li>)}
                </ul>
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
