"use client";

import { AlertTriangle, CheckCircle2, Gauge, Lightbulb, RefreshCw, ShieldAlert, Wrench } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { BuildRecipeTimelineCard } from "@/components/recipes/BuildRecipeTimelineCard";
import { ToolInventoryPanel } from "@/components/tools/ToolInventoryPanel";
import {
  calculateToolCoverage,
  normalizeToolInventory,
  type ToolAwareDifficultyLevel,
  type ToolAwareInstallProfile,
  type ToolCoverageSummary,
} from "@/lib/toolAwareDifficulty";

interface ToolTimelineItem {
  id: string;
  title: string;
  status: string;
  installProfile: ToolAwareInstallProfile | null;
}

type ToolInventorySource = "BUILD" | "USER_DEFAULT" | "EMPTY" | "LOCAL";

const difficultyStyles: Record<ToolAwareDifficultyLevel, string> = {
  EASY: "border-[#32D583]/35 bg-[#10281d] text-[#a7f3c8]",
  MODERATE: "border-[#F4B740]/35 bg-[#2a2112] text-[#ffd77a]",
  DIFFICULT: "border-[#F4B740]/45 bg-[#2a2112] text-[#ffd77a]",
  ADVANCED: "border-[#FF4D4F]/35 bg-[#35171b] text-[#ffb3b4]",
  PROFESSIONAL_RECOMMENDED: "border-[#FF4D4F]/45 bg-[#35171b] text-[#ffb3b4]",
};

function ToolChip({ children, tone = "neutral" }: { children: string; tone?: "neutral" | "warning" | "danger" | "good" }) {
  const styles = {
    neutral: "border-[#263241] bg-[#0B0F14] text-[#c4ccd6]",
    warning: "border-[#F4B740]/35 bg-[#2a2112] text-[#ffd77a]",
    danger: "border-[#FF4D4F]/35 bg-[#35171b] text-[#ffb3b4]",
    good: "border-[#32D583]/35 bg-[#10281d] text-[#a7f3c8]",
  };
  return <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${styles[tone]}`}>{children}</span>;
}

function ToolList({
  title,
  tools,
  empty,
  tone,
}: {
  title: string;
  tools: string[];
  empty: string;
  tone: "warning" | "danger" | "good" | "neutral";
}) {
  return (
    <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
      <p className="text-xs font-semibold text-[#F4F7FA]">{title}</p>
      {tools.length ? (
        <div className="mt-2 flex flex-wrap gap-2">
          {tools.map((tool) => (
            <ToolChip key={tool} tone={tone}>
              {tool}
            </ToolChip>
          ))}
        </div>
      ) : (
        <p className="mt-2 text-xs leading-5 text-[#9BA8B5]">{empty}</p>
      )}
    </div>
  );
}

function CoverageOverview({ coverage, itemCount }: { coverage: ToolCoverageSummary; itemCount: number }) {
  const hasToolData = coverage.totalRequirements > 0;
  const coverageText = coverage.totalRequirements
    ? `${coverage.coveredRequirements} of ${coverage.totalRequirements}`
    : "No tool data";

  return (
    <section className="rounded-lg border border-[#263241] bg-[#111821] p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#51B655]">
            <Gauge className="h-4 w-4" aria-hidden="true" />
            Tool coverage
          </p>
          <h2 className="mt-1 text-sm font-semibold text-[#F4F7FA]">Can this plan work with your tools?</h2>
          <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">
            Based on generic install profiles for planned build items. This does not confirm vehicle-specific procedure accuracy or fitment.
          </p>
        </div>
        <span className={`inline-flex w-fit rounded-full border px-3 py-1.5 text-xs font-semibold ${hasToolData ? difficultyStyles[coverage.highestAdjustedLevel] : "border-[#263241] bg-[#0B0F14] text-[#9BA8B5]"}`}>
          {hasToolData ? coverage.highestAdjustedLabel : "No install data"}
        </span>
      </div>

      <div className="mt-4 grid gap-2 text-xs sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
          <p className="text-[#66717F]">Planned items checked</p>
          <p className="mt-1 text-2xl font-semibold text-[#F4F7FA]">{itemCount}</p>
        </div>
        <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
          <p className="text-[#66717F]">Tool coverage</p>
          <p className="mt-1 text-2xl font-semibold text-[#F4F7FA]">{coverageText}</p>
        </div>
        <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
          <p className="text-[#66717F]">Items made harder</p>
          <p className="mt-1 text-2xl font-semibold text-[#F4B740]">{coverage.itemsWithDifficultyIncrease}</p>
        </div>
        <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
          <p className="text-[#66717F]">Professional flags</p>
          <p className="mt-1 text-2xl font-semibold text-[#ffb3b4]">{coverage.professionalRecommendedCount}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <ToolList
          title="Missing required tools"
          tools={coverage.missingRequiredTools}
          empty="No generic required tools are missing from the planned items checked."
          tone={coverage.safetyCriticalMissingTools.length ? "danger" : "warning"}
        />
        <ToolList
          title="Missing recommended or conditional tools"
          tools={coverage.missingRecommendedTools}
          empty="No conditional or recommended generic tools are missing."
          tone="warning"
        />
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
          <p className="flex items-center gap-2 text-xs font-semibold text-[#F4F7FA]">
            <AlertTriangle className="h-4 w-4 text-[#F4B740]" aria-hidden="true" />
            Why the rating changed
          </p>
          {coverage.reasons.length ? (
            <ul className="mt-2 space-y-1.5 text-xs leading-5 text-[#9BA8B5]">
              {coverage.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs leading-5 text-[#9BA8B5]">
              Add tools and planned items to see how missing equipment changes estimated difficulty.
            </p>
          )}
        </div>

        <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
          <p className="flex items-center gap-2 text-xs font-semibold text-[#F4F7FA]">
            <Lightbulb className="h-4 w-4 text-[#35D3FF]" aria-hidden="true" />
            Suggested next action
          </p>
          <p className="mt-2 text-xs leading-5 text-[#9BA8B5]">{coverage.nextAction}</p>
          {coverage.suggestions.length ? (
            <div className="mt-3 space-y-2">
              {coverage.suggestions.slice(0, 3).map((suggestion) => (
                <div key={suggestion.tool} className="rounded-md border border-[#263241] bg-[#111821] p-2 text-xs leading-5 text-[#9BA8B5]">
                  <p className="font-semibold text-[#F4F7FA]">{suggestion.tool}</p>
                  <p>{suggestion.reason}</p>
                  <p className="text-[#c4ccd6]">Options: {suggestion.alternatives.join(", ")}.</p>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export function ToolsStepPanel({
  buildId,
  selectedRecipeId,
  ownedTools,
  onOwnedToolsChange,
}: {
  buildId?: string | null;
  selectedRecipeId?: string | null;
  ownedTools: string[];
  onOwnedToolsChange: (tools: string[]) => void;
}) {
  const [items, setItems] = useState<ToolTimelineItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inventorySource, setInventorySource] = useState<ToolInventorySource>(buildId ? "EMPTY" : "LOCAL");
  const [inventoryStatus, setInventoryStatus] = useState<"local" | "loading" | "saved" | "saving" | "error">(buildId ? "loading" : "local");
  const [hasLoadedServerInventory, setHasLoadedServerInventory] = useState(false);
  const [lastSavedToolsJson, setLastSavedToolsJson] = useState(JSON.stringify(normalizeToolInventory(ownedTools)));

  const loadItems = useCallback(async () => {
    if (!buildId) {
      setItems([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/builds/${buildId}/timeline`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load planned install items.");
      setItems(data.items ?? []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load planned install items.");
    } finally {
      setLoading(false);
    }
  }, [buildId]);

  const loadInventory = useCallback(async () => {
    if (!buildId) {
      setInventorySource("LOCAL");
      setInventoryStatus("local");
      setHasLoadedServerInventory(false);
      return;
    }
    setInventoryStatus("loading");
    try {
      const response = await fetch(`/api/builds/${buildId}/tools`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load tool inventory.");
      const tools = normalizeToolInventory(data.inventory?.tools ?? []);
      const toolsJson = JSON.stringify(tools);
      setLastSavedToolsJson(toolsJson);
      setInventorySource(data.inventory?.source ?? "EMPTY");
      setHasLoadedServerInventory(true);
      onOwnedToolsChange(tools);
      setInventoryStatus("saved");
    } catch {
      setInventoryStatus("error");
      setHasLoadedServerInventory(false);
    }
  }, [buildId, onOwnedToolsChange]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void loadItems();
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [loadItems]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void loadInventory();
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [loadInventory]);

  useEffect(() => {
    if (!buildId || !hasLoadedServerInventory) return;
    const tools = normalizeToolInventory(ownedTools);
    const toolsJson = JSON.stringify(tools);
    if (toolsJson === lastSavedToolsJson) return;
    const timeout = window.setTimeout(async () => {
      try {
        setInventoryStatus("saving");
        const response = await fetch(`/api/builds/${buildId}/tools`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ tools, saveAsDefault: true }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not save tool inventory.");
        const savedTools = normalizeToolInventory(data.inventory?.tools ?? tools);
        setLastSavedToolsJson(JSON.stringify(savedTools));
        setInventorySource(data.inventory?.source ?? "BUILD");
        setInventoryStatus("saved");
        window.dispatchEvent(new CustomEvent("tunr:budget-updated"));
      } catch {
        setInventoryStatus("error");
      }
    }, 550);
    return () => window.clearTimeout(timeout);
  }, [buildId, hasLoadedServerInventory, lastSavedToolsJson, ownedTools]);

  const activeItems = items.filter((item) => item.status !== "SKIPPED" && item.installProfile);
  const profiles = activeItems.map((item) => item.installProfile).filter((profile): profile is ToolAwareInstallProfile => Boolean(profile));
  const coverage = calculateToolCoverage({ profiles, ownedTools });
  const inventorySourceCopy: Record<ToolInventorySource, string> = {
    BUILD: "Saved to this build",
    USER_DEFAULT: "Loaded from your default tool inventory",
    EMPTY: "No saved tools yet",
    LOCAL: "Local until build is saved",
  };
  const inventoryStatusCopy = inventoryStatus === "saving" ? "Saving tools" : inventoryStatus === "loading" ? "Loading tools" : inventoryStatus === "error" ? "Tool save needs retry" : inventorySourceCopy[inventorySource];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <section className="rounded-lg border border-[#263241] bg-[#111821] p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#51B655]">
                  <Wrench className="h-4 w-4" aria-hidden="true" />
                  Tools I have
                </p>
                <h2 className="mt-1 text-lg font-semibold text-[#F4F7FA]">Tell TUNR what is in your garage</h2>
                <p className="mt-2 max-w-3xl text-sm leading-6 text-[#9BA8B5]">
                  Select common tools or add custom tools once. TUNR uses this list to adjust generic install difficulty across the planned work below.
                </p>
              </div>
              <div className="flex flex-col items-start gap-2 sm:items-end">
                <span className="inline-flex w-fit rounded-full border border-[#263241] bg-[#0B0F14] px-3 py-1.5 text-xs font-semibold text-[#c4ccd6]">
                  {ownedTools.length} tools selected
                </span>
                <span className={`inline-flex w-fit rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  inventoryStatus === "error" ? "border-[#FF4D4F]/35 bg-[#35171b] text-[#ffb3b4]" : "border-[#263241] bg-[#0B0F14] text-[#9BA8B5]"
                }`}>
                  {inventoryStatusCopy}
                </span>
              </div>
            </div>
            <ToolInventoryPanel ownedTools={ownedTools} onOwnedToolsChange={onOwnedToolsChange} />
          </section>

          <CoverageOverview coverage={coverage} itemCount={profiles.length} />
        </div>

        <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
          <section className="rounded-lg border border-[#263241] bg-[#111821] p-4">
            <h2 className="text-sm font-semibold text-[#F4F7FA]">Tool-aware estimate boundary</h2>
            <p className="mt-2 text-sm leading-6 text-[#9BA8B5]">
              Estimated difficulty is based on tools entered and generic category profiles. Verify before starting, especially for brakes, suspension, fuel, electrical, and underbody work.
            </p>
            <div className="mt-4 space-y-2 text-xs leading-5 text-[#9BA8B5]">
              <p className="flex gap-2">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#F4B740]" aria-hidden="true" />
                Missing tools may make a job harder or unsafe. Professional help may be appropriate.
              </p>
              <p className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#32D583]" aria-hidden="true" />
                A lift can improve access, but it does not replace torque verification or the correct procedure.
              </p>
            </div>
          </section>

          <section className="rounded-lg border border-[#263241] bg-[#111821] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[#F4F7FA]">Planned work loaded</h2>
                <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">
              {buildId ? "Timeline items with install profiles are included in the coverage summary." : "Save this build to generate timeline items for tool coverage."}
                </p>
              </div>
              {buildId ? (
                <button
                  type="button"
                  onClick={() => void loadItems()}
                  className="rounded-md border border-[#263241] bg-[#0B0F14] p-2 text-[#9BA8B5] hover:text-[#F4F7FA]"
                  aria-label="Refresh tool coverage"
                >
                  <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
                </button>
              ) : null}
            </div>
            <div className="mt-4 rounded-md border border-[#263241] bg-[#0B0F14] p-3">
              <p className="text-xs text-[#66717F]">Items checked</p>
              <p className="mt-1 text-2xl font-semibold text-[#F4F7FA]">{profiles.length}</p>
            </div>
            {error ? <p className="mt-3 rounded-md border border-[#FF4D4F]/40 bg-[#35171b] p-2 text-xs text-[#ffb3b4]">{error}</p> : null}
          </section>
        </aside>
      </div>

      <BuildRecipeTimelineCard
        buildId={buildId}
        selectedRecipeId={selectedRecipeId}
        mode="tools"
        defaultExpanded
        ownedTools={ownedTools}
      />
    </div>
  );
}
