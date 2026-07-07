"use client";

import { Clock, ClipboardList, Plus, Route, ShieldAlert, Wrench } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BuildItemBudgetEditor } from "@/components/budget/BuildItemBudgetEditor";
import {
  BuildItemPlanningFindings,
  type ItemPlanningFindings,
} from "@/components/planning/BuildItemPlanningFindings";
import { PremiumButton } from "@/components/PremiumButton";
import { ToolAwareDifficultyCard } from "@/components/tools/ToolAwareDifficultyCard";
import { buildRecipeTemplates } from "@/data/buildRecipeTemplates";
import {
  installDifficultyLabel,
  installDifficultyOverview,
  userInstallChoiceLabel,
  type InstallDifficultyLabel,
  type UserInstallChoice,
} from "@/lib/installRealism";
import { formatCurrency } from "@/lib/utils/format";

type TimelineStatus = "NEEDED" | "PLANNED" | "PURCHASED" | "INSTALLED" | "VERIFIED" | "SKIPPED";
type TimelineType = "TASK" | "PART_CATEGORY" | "SERVICE" | "INSPECTION" | "TESTING" | "COSMETIC";
type TimelineCardMode = "full" | "plan" | "tools" | "budget";

interface TimelineItem {
  id: string;
  title: string;
  type: TimelineType;
  stageName: string;
  partCategory: string | null;
  status: TimelineStatus;
  order: number;
  estimatedCostMin: number | null;
  estimatedCostMax: number | null;
  notes: string | null;
  installProfile: {
    id: string;
    partCategory: string;
    difficulty: InstallDifficultyLabel;
    diyScore: number;
    estimatedHoursMin: number;
    estimatedHoursMax: number;
    requiredTools: string[];
    requiredSkills: string[];
    commonProblems: string[];
    safetyNotes: string[];
    shopRecommended: boolean;
    postInstallServices: string[];
  } | null;
  installPlan: {
    id: string;
    userInstallChoice: UserInstallChoice;
    userNotes: string | null;
    installProfileId: string;
  } | null;
  budget: {
    id: string;
    estimatedPartCost: number | null;
    actualPartCost: number | null;
    costStatus: "ESTIMATED" | "PURCHASED" | "INSTALLED" | "SKIPPED";
    notes: string | null;
    updatedAt?: string;
  } | null;
}

interface PlanningFindingsResponse {
  summary: {
    requiredMissing: number;
    recommended: number;
    activeWarnings: number;
    criticalWarnings: number;
    unknownFitment: number;
  };
  items: ItemPlanningFindings[];
}

const statusLabels: Record<TimelineStatus, string> = {
  NEEDED: "Needed",
  PLANNED: "Planned",
  PURCHASED: "Purchased",
  INSTALLED: "Installed",
  VERIFIED: "Verified",
  SKIPPED: "Skipped",
};

const statusStyles: Record<TimelineStatus, string> = {
  NEEDED: "border-[#788394]/40 bg-[#1d242d] text-[#c4ccd6]",
  PLANNED: "border-[#2F8CFF]/40 bg-[#10233a] text-[#9fd0ff]",
  PURCHASED: "border-[#F4B740]/40 bg-[#2a2112] text-[#ffd77a]",
  INSTALLED: "border-[#35D3FF]/40 bg-[#10233a] text-[#8de8ff]",
  VERIFIED: "border-[#32D583]/40 bg-[#10281d] text-[#a7f3c8]",
  SKIPPED: "border-[#263241] bg-[#0B0F14] text-[#66717F]",
};

const installChoiceOptions: UserInstallChoice[] = ["NOT_SURE", "DIY", "GET_HELP", "SHOP", "ALREADY_INSTALLED"];

const difficultyStyles: Record<InstallDifficultyLabel, string> = {
  EASY: "border-[#32D583]/35 bg-[#10281d] text-[#a7f3c8]",
  MODERATE: "border-[#F4B740]/35 bg-[#2a2112] text-[#ffd77a]",
  HARD: "border-[#FF4D4F]/35 bg-[#35171b] text-[#ffb3b4]",
  EXPERT: "border-[#FF4D4F]/45 bg-[#35171b] text-[#ffb3b4]",
};

function stageOrder(stageName: string) {
  const match = stageName.match(/Stage\s+(\d+)/i);
  return match ? Number(match[1]) : 99;
}

export function BuildRecipeTimelineCard({
  buildId,
  selectedRecipeId,
  mode = "full",
  defaultExpanded,
  ownedTools = [],
}: {
  buildId?: string | null;
  selectedRecipeId?: string | null;
  mode?: TimelineCardMode;
  defaultExpanded?: boolean;
  ownedTools?: string[];
}) {
  const [items, setItems] = useState<TimelineItem[]>([]);
  const [planningFindings, setPlanningFindings] = useState<PlanningFindingsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showEditor, setShowEditor] = useState(defaultExpanded ?? mode !== "full");
  const [customTitle, setCustomTitle] = useState("");
  const [customStage, setCustomStage] = useState("");
  const [customCategory, setCustomCategory] = useState("");
  const [customType, setCustomType] = useState<TimelineType>("TASK");
  const selectedRecipe = buildRecipeTemplates.find((recipe) => recipe.id === selectedRecipeId) ?? null;

  const loadItems = useCallback(async () => {
    if (!buildId) return;
    setLoading(true);
    setError(null);
    try {
      const planningResponse = await fetch(`/api/builds/${buildId}/planning-findings`, { cache: "no-store" });
      const timelineResponse = await fetch(`/api/builds/${buildId}/timeline`, { cache: "no-store" });
      const timelineData = await timelineResponse.json();
      if (!timelineResponse.ok) throw new Error(timelineData.error || "Could not load recipe timeline.");
      setItems(timelineData.items ?? []);
      if (planningResponse.ok) {
        setPlanningFindings(await planningResponse.json());
      } else {
        setPlanningFindings(null);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load recipe timeline.");
    } finally {
      setLoading(false);
    }
  }, [buildId]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void loadItems();
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [loadItems]);

  useEffect(() => {
    const handleMaintenanceUpdate = () => {
      void loadItems();
    };
    window.addEventListener("tunr:maintenance-updated", handleMaintenanceUpdate);
    return () => window.removeEventListener("tunr:maintenance-updated", handleMaintenanceUpdate);
  }, [loadItems]);

  const stageNames = useMemo(() => {
    const names = new Set<string>();
    for (const stage of selectedRecipe?.stages ?? []) names.add(stage.name);
    for (const item of items) names.add(item.stageName);
    return [...names].sort((a, b) => stageOrder(a) - stageOrder(b) || a.localeCompare(b));
  }, [items, selectedRecipe]);

  const completedCount = items.filter((item) => item.status === "INSTALLED" || item.status === "VERIFIED").length;
  const plannedCount = items.filter((item) => item.status !== "SKIPPED").length;
  const currentStage = items.find((item) => !["INSTALLED", "VERIFIED", "SKIPPED"].includes(item.status))?.stageName ?? items[0]?.stageName ?? selectedRecipe?.stages[0]?.name ?? "No stage selected";
  const installOverview = useMemo(() => installDifficultyOverview(items), [items]);
  const showInstallOverview = mode !== "budget";
  const showToolInventory = mode === "full" || mode === "tools";
  const showPlanningSummary = mode === "full" || mode === "plan";
  const showPlanningFindings = mode === "full" || mode === "plan";
  const showBudgetEditors = mode === "full" || mode === "budget";
  const showInstallDetails = mode === "full" || mode === "plan" || mode === "tools";
  const showCustomItem = mode === "full" || mode === "plan";
  const titleByMode: Record<TimelineCardMode, string> = {
    full: selectedRecipe?.name ?? "Start from scratch",
    plan: "Recipe stages and build items",
    tools: "Tools and install difficulty",
    budget: "Item costs and budget inputs",
  };
  const descriptionByMode: Record<TimelineCardMode, string> = {
    full: selectedRecipe ? selectedRecipe.description : "No recipe selected. Add custom timeline items after saving the build.",
    plan: "Use generic stages and editable planning items. These are categories and tasks, not exact fitment proof.",
    tools: "Review generic install difficulty changes for each saved item using the tool inventory above.",
    budget: "Enter estimated or actual item costs so the Budget Reality card can calculate a better project range.",
  };

  async function updateStatus(itemId: string, status: TimelineStatus) {
    if (!buildId) return;
    const response = await fetch(`/api/builds/${buildId}/timeline/${itemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (response.ok) {
      const data = await response.json();
      setItems((current) => current.map((item) => (item.id === itemId ? data.item : item)));
      void loadItems();
    }
  }

  async function updateInstallChoice(itemId: string, userInstallChoice: UserInstallChoice) {
    if (!buildId) return;
    const response = await fetch(`/api/builds/${buildId}/timeline/${itemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userInstallChoice }),
    });
    if (response.ok) {
      const data = await response.json();
      setItems((current) => current.map((item) => (item.id === itemId ? data.item : item)));
    }
  }

  async function addCustomItem() {
    if (!buildId || !customTitle.trim()) return;
    const response = await fetch(`/api/builds/${buildId}/timeline`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: customTitle,
        type: customType,
        stageName: customStage || currentStage || "Custom Stage",
        partCategory: customCategory.trim() || null,
        status: "NEEDED",
      }),
    });
    if (response.ok) {
      setCustomTitle("");
      setCustomCategory("");
      void loadItems();
    }
  }

  return (
    <section className="rounded-lg border border-[#263241] bg-[#111821] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66717F]">Recipe</p>
          <h2 className="mt-1 text-sm font-semibold text-[#F4F7FA]">{titleByMode[mode]}</h2>
          <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">
            {descriptionByMode[mode]}
          </p>
        </div>
        <Route className="h-5 w-5 text-[#35D3FF]" aria-hidden="true" />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
        <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-2">
          <p className="text-[#66717F]">Current stage</p>
          <p className="mt-1 font-semibold text-[#F4F7FA]">{currentStage}</p>
        </div>
        <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-2">
          <p className="text-[#66717F]">Completed</p>
          <p className="mt-1 text-lg font-semibold text-[#32D583]">{completedCount}</p>
        </div>
        <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-2">
          <p className="text-[#66717F]">Planned</p>
          <p className="mt-1 text-lg font-semibold text-[#F4F7FA]">{plannedCount}</p>
        </div>
      </div>

      {showInstallOverview ? <div className="mt-3 rounded-md border border-[#263241] bg-[#0B0F14] p-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66717F]">Install Difficulty Overview</p>
            <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">Generic category estimates only. This does not confirm vehicle-specific fitment or repair procedure accuracy.</p>
          </div>
          <Wrench className="h-4 w-4 text-[#35D3FF]" aria-hidden="true" />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          <div className="rounded-md border border-[#263241] bg-[#111821] p-2">
            <p className="text-[#66717F]">Easy</p>
            <p className="mt-1 text-lg font-semibold text-[#32D583]">{installOverview.easy}</p>
          </div>
          <div className="rounded-md border border-[#263241] bg-[#111821] p-2">
            <p className="text-[#66717F]">Moderate</p>
            <p className="mt-1 text-lg font-semibold text-[#ffd77a]">{installOverview.moderate}</p>
          </div>
          <div className="rounded-md border border-[#263241] bg-[#111821] p-2">
            <p className="text-[#66717F]">Hard/Expert</p>
            <p className="mt-1 text-lg font-semibold text-[#ffb3b4]">{installOverview.hardOrExpert}</p>
          </div>
          <div className="rounded-md border border-[#263241] bg-[#111821] p-2">
            <p className="text-[#66717F]">Shop help</p>
            <p className="mt-1 text-lg font-semibold text-[#F4F7FA]">{installOverview.shopRecommended}</p>
          </div>
        </div>
      </div> : null}

      {buildId && planningFindings && showPlanningSummary ? (
        <div className="mt-3 rounded-md border border-[#263241] bg-[#0B0F14] p-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66717F]">Before You Buy Summary</p>
              <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">Generic category rules only. Exact fitment remains unknown until evidence or measurements support it.</p>
            </div>
            <ShieldAlert className="h-4 w-4 text-[#F4B740]" aria-hidden="true" />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-md border border-[#F4B740]/35 bg-[#2a2112] p-2">
              <p className="text-[#ffd77a]">Required missing</p>
              <p className="mt-1 text-lg font-semibold text-[#F4F7FA]">{planningFindings.summary.requiredMissing}</p>
            </div>
            <div className="rounded-md border border-[#263241] bg-[#111821] p-2">
              <p className="text-[#9BA8B5]">Recommended</p>
              <p className="mt-1 text-lg font-semibold text-[#F4F7FA]">{planningFindings.summary.recommended}</p>
            </div>
            <div className="rounded-md border border-[#F4B740]/35 bg-[#2a2112] p-2">
              <p className="text-[#ffd77a]">Active warnings</p>
              <p className="mt-1 text-lg font-semibold text-[#F4F7FA]">{planningFindings.summary.activeWarnings}</p>
            </div>
            <div className="rounded-md border border-[#FF4D4F]/35 bg-[#35171b] p-2">
              <p className="text-[#ffb3b4]">Critical</p>
              <p className="mt-1 text-lg font-semibold text-[#F4F7FA]">{planningFindings.summary.criticalWarnings}</p>
            </div>
            <div className="col-span-2 rounded-md border border-[#788394]/35 bg-[#111821] p-2">
              <p className="text-[#9BA8B5]">Unknown fitment</p>
              <p className="mt-1 text-lg font-semibold text-[#F4F7FA]">{planningFindings.summary.unknownFitment}</p>
            </div>
          </div>
        </div>
      ) : null}

      {!buildId ? (
        <p className="mt-4 rounded-md border border-[#F4B740]/35 bg-[#2a2112] p-3 text-xs leading-5 text-[#ffd77a]">
          Save this build to generate editable recipe timeline items.
        </p>
      ) : null}

      {error ? <p className="mt-3 rounded-md border border-[#FF4D4F]/40 bg-[#35171b] p-2 text-xs text-[#ffb3b4]">{error}</p> : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <PremiumButton type="button" variant="secondary" onClick={() => setShowEditor((value) => !value)}>
          <ClipboardList className="h-4 w-4" />
          {showEditor ? "Hide stages" : mode === "budget" ? "Edit item costs" : mode === "tools" ? "Review tool difficulty" : "View/edit stages"}
        </PremiumButton>
        {buildId ? (
          <button type="button" onClick={() => void loadItems()} className="inline-flex min-h-10 items-center justify-center rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm font-semibold text-[#F4F7FA]">
            {loading ? "Loading" : "Refresh"}
          </button>
        ) : null}
      </div>

      {showEditor ? (
        <div className="mt-4 space-y-4">
          <div className="rounded-md border border-[#F4B740]/35 bg-[#2a2112] p-3 text-xs leading-5 text-[#ffd77a]">
            Recipe items are generic planning tasks and categories. They do not confirm exact part fitment, safety, legality, or compatibility.
          </div>

          {stageNames.map((stageName) => {
            const stageItems = items.filter((item) => item.stageName === stageName);
            const templateStage = selectedRecipe?.stages.find((stage) => stage.name === stageName);
            return (
              <div key={stageName} className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                <h3 className="text-sm font-semibold text-[#F4F7FA]">{stageName}</h3>
                {templateStage?.description ? <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">{templateStage.description}</p> : null}
                <div className="mt-3 space-y-2">
                  {stageItems.length === 0 ? <p className="text-xs text-[#66717F]">No saved items in this stage yet.</p> : null}
                  {stageItems.map((item) => (
                    <div key={item.id} className="rounded-md border border-[#263241] bg-[#111821] p-3">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <p className="text-sm font-medium text-[#F4F7FA]">{item.title}</p>
                          <p className="mt-1 text-xs text-[#9BA8B5]">
                            {item.type.replaceAll("_", " ")}
                            {item.estimatedCostMin !== null || item.estimatedCostMax !== null
                              ? ` / ${formatCurrency(item.estimatedCostMin ?? 0)}-${formatCurrency(item.estimatedCostMax ?? 0)}`
                              : ""}
                          </p>
                          {item.notes ? <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">{item.notes}</p> : null}
                        </div>
                        <select value={item.status} onChange={(event) => void updateStatus(item.id, event.target.value as TimelineStatus)} className={`h-9 rounded-md border px-2 text-xs font-semibold ${statusStyles[item.status]}`}>
                          {Object.entries(statusLabels).map(([value, label]) => (
                            <option key={value} value={value}>{label}</option>
                          ))}
                        </select>
                      </div>
                      {buildId && showPlanningFindings ? (
                        <BuildItemPlanningFindings
                          buildId={buildId}
                          findings={planningFindings?.items.find((candidate) => candidate.itemId === item.id)}
                          onChanged={() => {
                            void loadItems();
                          }}
                        />
                      ) : null}
                      {buildId && showBudgetEditors ? (
                        <BuildItemBudgetEditor
                          key={`${item.id}-${item.budget?.updatedAt ?? "new"}`}
                          buildId={buildId}
                          itemId={item.id}
                          budget={item.budget}
                          recipeCostMin={item.estimatedCostMin}
                          recipeCostMax={item.estimatedCostMax}
                          onUpdated={(updatedBudget) => {
                            setItems((current) => current.map((candidate) => (
                              candidate.id === item.id ? { ...candidate, budget: updatedBudget } : candidate
                            )));
                          }}
                        />
                      ) : null}
                      {item.installProfile && showInstallDetails ? (
                        <div className="mt-3 rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#66717F]">Install Realism</p>
                              <div className="mt-2 flex flex-wrap items-center gap-2">
                                <span className={`rounded-full border px-2 py-1 text-xs font-semibold ${difficultyStyles[item.installProfile.difficulty]}`}>
                                  {installDifficultyLabel(item.installProfile.difficulty)}
                                </span>
                                <span className="rounded-full border border-[#2F8CFF]/35 bg-[#10233a] px-2 py-1 text-xs font-semibold text-[#9fd0ff]">
                                  DIY {item.installProfile.diyScore}/10
                                </span>
                                <span className="inline-flex items-center gap-1 rounded-full border border-[#263241] bg-[#111821] px-2 py-1 text-xs text-[#c4ccd6]">
                                  <Clock className="h-3 w-3" aria-hidden="true" />
                                  {item.installProfile.estimatedHoursMin}-{item.installProfile.estimatedHoursMax} hrs
                                </span>
                                {item.installProfile.shopRecommended ? (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-[#F4B740]/35 bg-[#2a2112] px-2 py-1 text-xs font-semibold text-[#ffd77a]">
                                    <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                                    Shop help recommended
                                  </span>
                                ) : null}
                              </div>
                            </div>
                            <label className="text-xs font-semibold text-[#9BA8B5]">
                              My install plan
                              <select
                                value={item.installPlan?.userInstallChoice ?? "NOT_SURE"}
                                onChange={(event) => void updateInstallChoice(item.id, event.target.value as UserInstallChoice)}
                                className="mt-1 block h-9 min-w-44 rounded-md border border-[#263241] bg-[#111821] px-2 text-xs text-[#F4F7FA]"
                              >
                                {installChoiceOptions.map((choice) => (
                                  <option key={choice} value={choice}>{userInstallChoiceLabel(choice)}</option>
                                ))}
                              </select>
                            </label>
                          </div>
                          <div className="mt-3 grid gap-3 text-xs lg:grid-cols-3">
                            <div>
                              <p className="font-semibold text-[#F4F7FA]">Tools</p>
                              <p className="mt-1 leading-5 text-[#9BA8B5]">{item.installProfile.requiredTools.slice(0, 4).join(", ")}</p>
                            </div>
                            <div>
                              <p className="font-semibold text-[#F4F7FA]">Common problems</p>
                              <p className="mt-1 leading-5 text-[#9BA8B5]">{item.installProfile.commonProblems.slice(0, 3).join(", ")}</p>
                            </div>
                            <div>
                              <p className="font-semibold text-[#F4F7FA]">After install</p>
                              <p className="mt-1 leading-5 text-[#9BA8B5]">{item.installProfile.postInstallServices.slice(0, 3).join(", ") || "Inspect and test carefully."}</p>
                            </div>
                          </div>
                          {showToolInventory ? <ToolAwareDifficultyCard installProfile={item.installProfile} ownedTools={ownedTools} /> : null}
                          <p className="mt-3 rounded-md border border-[#F4B740]/25 bg-[#2a2112]/70 p-2 text-xs leading-5 text-[#ffd77a]">
                            Generic estimate only. TUNR is not giving vehicle-specific repair instructions, confirming fitment, or guaranteeing install time.
                          </p>
                          {item.installProfile.safetyNotes.length ? (
                            <p className="mt-2 text-xs leading-5 text-[#9BA8B5]">
                              <span className="font-semibold text-[#F4F7FA]">Safety:</span> {item.installProfile.safetyNotes[0]}
                            </p>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          {buildId && showCustomItem ? (
            <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
              <h3 className="text-sm font-semibold text-[#F4F7FA]">Add custom item</h3>
              <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_160px]">
                <input value={customTitle} onChange={(event) => setCustomTitle(event.target.value)} placeholder="Example: Inspect wheel bearings" className="h-10 rounded-md border border-[#263241] bg-[#111821] px-3 text-sm text-[#F4F7FA] placeholder:text-[#66717F]" />
                <select value={customType} onChange={(event) => setCustomType(event.target.value as TimelineType)} className="h-10 rounded-md border border-[#263241] bg-[#111821] px-3 text-sm text-[#F4F7FA]">
                  <option value="TASK">Task</option>
                  <option value="PART_CATEGORY">Part category</option>
                  <option value="SERVICE">Service</option>
                  <option value="INSPECTION">Inspection</option>
                  <option value="TESTING">Testing</option>
                  <option value="COSMETIC">Cosmetic</option>
                </select>
              </div>
              <input
                value={customCategory}
                onChange={(event) => setCustomCategory(event.target.value)}
                placeholder="Generic category, e.g. Coilovers or Turbo kit"
                className="mt-2 h-10 w-full rounded-md border border-[#263241] bg-[#111821] px-3 text-sm text-[#F4F7FA] placeholder:text-[#66717F]"
              />
              <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_auto]">
                <select value={customStage} onChange={(event) => setCustomStage(event.target.value)} className="h-10 rounded-md border border-[#263241] bg-[#111821] px-3 text-sm text-[#F4F7FA]">
                  <option value="">Use current stage</option>
                  {stageNames.map((stageName) => (
                    <option key={stageName} value={stageName}>{stageName}</option>
                  ))}
                </select>
                <button type="button" onClick={() => void addCustomItem()} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-[#2F8CFF] px-3 text-sm font-semibold text-white">
                  <Plus className="h-4 w-4" />
                  Add item
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
