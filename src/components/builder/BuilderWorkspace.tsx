"use client";

import { FileText, Plus, RotateCcw, Save, Trash2, CopyPlus } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Build3DViewer } from "@/components/Build3DViewer";
import { BuildHealthMeter } from "@/components/BuildHealthMeter";
import { ConfidenceScore } from "@/components/ConfidenceScore";
import { EvidencePanel } from "@/components/EvidencePanel";
import { PremiumButton } from "@/components/PremiumButton";
import { RequiredPartsChecklist } from "@/components/RequiredPartsChecklist";
import { SafetyDisclaimer } from "@/components/SafetyDisclaimer";
import { SourceBadge } from "@/components/SourceBadge";
import { WarningPanel } from "@/components/WarningPanel";
import { BudgetRealityCard } from "@/components/budget/BudgetRealityCard";
import { VehicleEnrichmentPanel } from "@/components/data/VehicleEnrichmentPanel";
import { VinDecodePanel } from "@/components/data/VinDecodePanel";
import { MaintenanceScannerCard } from "@/components/maintenance/MaintenanceScannerCard";
import { BuildRecipeTimelineCard } from "@/components/recipes/BuildRecipeTimelineCard";
import { RecipeSelectionCard } from "@/components/recipes/RecipeSelectionCard";
import { manuals } from "@/data/mock/manuals";
import { parts } from "@/data/mock/parts";
import { vehicles } from "@/data/mock/vehicles";
import { evaluateCompatibility } from "@/lib/compatibilityEngine";
import { formatCurrency } from "@/lib/utils/format";
import { useBuildStore } from "@/store/buildStore";
import type { BuildGoal, Part, PartCategory } from "@/types/domain";

const goals: BuildGoal[] = ["Daily repair", "OEM replacement", "Engine swap", "Transmission swap", "Performance build", "Off-road build", "Restoration", "Track build", "Budget build", "Full custom build"];
const categories: PartCategory[] = ["Engine", "Transmission", "Engine Mounts", "Crossmember", "ECU", "Wiring Harness", "Fuel System", "Cooling System", "Exhaust", "Brakes", "Suspension", "Wheels", "Tires", "Tools"];

type SaveState = "idle" | "loading" | "saving" | "saved" | "error";

export function BuilderWorkspace() {
  const {
    currentBuildId,
    name,
    description,
    vehicle,
    goal,
    recipeTemplateId,
    selectedPartIds,
    missingPartSnapshots,
    isDirty,
    setBuildMeta,
    setVehicle,
    setGoal,
    setRecipeTemplate,
    addPart,
    removePart,
    resetDemo,
    newBuild,
    hydrateFromSavedBuild,
    markSaved,
  } = useBuildStore();
  const [activeCategory, setActiveCategory] = useState<PartCategory>("Engine");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);

  const selectedParts = useMemo(() => {
    const catalog = parts.filter((part) => selectedPartIds.includes(part.id));
    const snapshots = missingPartSnapshots.filter((part) => selectedPartIds.includes(part.id));
    return [...catalog, ...snapshots];
  }, [missingPartSnapshots, selectedPartIds]);
  const available = useMemo(() => parts.filter((part) => part.category === activeCategory), [activeCategory]);
  const result = useMemo(() => evaluateCompatibility(vehicle, selectedParts), [vehicle, selectedParts]);
  const related = manuals.filter((manual) => manual.relatedVehicleIds.includes(vehicle.id) || manual.relatedPartIds.some((id) => selectedPartIds.includes(id)));

  useEffect(() => {
    const buildId = new URLSearchParams(window.location.search).get("buildId");
    if (!buildId || buildId === currentBuildId) return;

    let cancelled = false;
    const timeout = window.setTimeout(() => {
      setSaveState("loading");
      fetch(`/api/builds/${buildId}`)
        .then((response) => {
          if (!response.ok) throw new Error("Saved build could not be loaded.");
          return response.json();
        })
        .then((data) => {
          if (!cancelled) {
            hydrateFromSavedBuild(data.build);
            setSaveState("saved");
          }
        })
        .catch((error) => {
          if (!cancelled) {
            setSaveError(error instanceof Error ? error.message : "Failed to load saved build.");
            setSaveState("error");
          }
        });
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [currentBuildId, hydrateFromSavedBuild]);

  async function saveBuild() {
    setSaveState("saving");
    setSaveError(null);
    const payload = {
      name,
      description,
      vehicleId: vehicle.id,
      vehicleSnapshot: vehicle,
      buildGoal: goal,
      recipeTemplateId,
      selectedPartIds,
      parts: selectedParts.map((part: Part) => ({ partId: part.id, partSnapshot: part })),
      changeSummary: "Builder manual save",
    };

    try {
      const response = await fetch(currentBuildId ? `/api/builds/${currentBuildId}` : "/api/builds", {
        method: currentBuildId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Save failed.");
      markSaved(data.build.id, data.build.name);
      window.history.replaceState(null, "", `/builder?buildId=${data.build.id}`);
      setSaveState("saved");
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Save failed.");
      setSaveState("error");
    }
  }

  const workflowSteps = [
    { label: "Vehicle", done: Boolean(vehicle?.id), active: true },
    { label: "Goal", done: Boolean(goal), active: Boolean(vehicle?.id) },
    { label: "Recipe", done: true, active: Boolean(goal) },
    { label: "Parts", done: selectedParts.length > 0, active: Boolean(goal) },
    { label: "Required parts", done: result.requiredMissingParts.length === 0 && selectedParts.length > 0, active: selectedParts.length > 0 },
    { label: "Warnings", done: result.warnings.length === 0 && result.conflicts.length === 0 && selectedParts.length > 0, active: selectedParts.length > 0 },
    { label: "Save/share", done: Boolean(currentBuildId) && !isDirty, active: selectedParts.length > 0 },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-[#263241] bg-[#111821] p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#F4F7FA]">Beta build workflow</h2>
            <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">Create a build, add parts, review required support and claims, then save and share a read-only risk report.</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-3 xl:grid-cols-7">
            {workflowSteps.map((step, index) => (
              <div key={step.label} className={`rounded-md border px-3 py-2 text-xs ${step.done ? "border-[#32D583]/35 bg-[#10281d] text-[#a7f3c8]" : step.active ? "border-[#2F8CFF]/45 bg-[#10233a] text-[#9fd0ff]" : "border-[#263241] bg-[#0B0F14] text-[#66717F]"}`}>
                <span className="font-semibold">{index + 1}. {step.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
      <div className="grid gap-6 xl:grid-cols-[290px_1fr_340px]">
        <aside className="space-y-4">
          <section className="rounded-lg border border-[#263241] bg-[#111821] p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-[#F4F7FA]">Saved Build</h2>
              <span className={`text-xs font-semibold ${isDirty ? "text-[#F4B740]" : "text-[#32D583]"}`}>
                {saveState === "saving" ? "Saving" : saveState === "loading" ? "Loading" : isDirty ? "Unsaved changes" : "Saved"}
              </span>
            </div>
            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-[#9BA8B5]">Build name</span>
                <input value={name} onChange={(event) => setBuildMeta({ name: event.target.value })} className="h-11 w-full rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm text-[#F4F7FA]" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-[#9BA8B5]">Description</span>
                <textarea value={description} onChange={(event) => setBuildMeta({ description: event.target.value })} rows={3} className="w-full rounded-md border border-[#263241] bg-[#0B0F14] px-3 py-2 text-sm text-[#F4F7FA]" />
              </label>
              {saveError ? <p className="rounded-md border border-[#FF4D4F]/40 bg-[#35171b] p-2 text-xs text-[#ffb3b4]">{saveError}</p> : null}
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={saveBuild} disabled={saveState === "saving"} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-[#2F8CFF] px-3 text-sm font-semibold text-white disabled:opacity-60">
                  <Save className="h-4 w-4" />
                  Save
                </button>
                <button type="button" onClick={newBuild} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm font-semibold text-[#F4F7FA]">
                  <CopyPlus className="h-4 w-4" />
                  New
                </button>
              </div>
              <Link href="/builds" className="inline-flex text-sm font-semibold text-[#35D3FF]">
                Open saved builds
              </Link>
            </div>
          </section>

          <RecipeSelectionCard selectedRecipeId={recipeTemplateId} onSelect={setRecipeTemplate} />

          <section className="rounded-lg border border-[#263241] bg-[#111821] p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-[#F4F7FA]">Vehicle and Goal</h2>
              <button type="button" onClick={resetDemo} className="rounded-md p-2 text-[#9BA8B5] hover:bg-[#16202B]" aria-label="Reset demo build">
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-[#9BA8B5]">Vehicle platform</span>
                <select value={vehicle.id} onChange={(event) => setVehicle(event.target.value)} className="h-11 w-full rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm text-[#F4F7FA]">
                  {vehicles.map((candidate) => (
                    <option key={candidate.id} value={candidate.id}>
                      {candidate.year} {candidate.make} {candidate.model}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-[#9BA8B5]">Build goal</span>
                <select value={goal} onChange={(event) => setGoal(event.target.value as BuildGoal)} className="h-11 w-full rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm text-[#F4F7FA]">
                  {goals.map((buildGoal) => (
                    <option key={buildGoal}>{buildGoal}</option>
                  ))}
                </select>
              </label>
              <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                <p className="text-sm font-semibold text-[#F4F7FA]">
                  {vehicle.year} {vehicle.make} {vehicle.model}
                </p>
                <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">{vehicle.notes}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {vehicle.sources.map((source) => (
                    <SourceBadge key={`${vehicle.id}-${source.source}`} source={source.source} />
                  ))}
                </div>
              </div>
            </div>
          </section>

          <VehicleEnrichmentPanel vehicle={vehicle} />
          <VinDecodePanel />

          <section className="rounded-lg border border-[#263241] bg-[#111821] p-4">
            <h2 className="text-sm font-semibold text-[#F4F7FA]">Add Parts</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {categories.map((category) => (
                <button key={category} type="button" onClick={() => setActiveCategory(category)} className={`rounded-md border px-3 py-2 text-xs font-medium ${activeCategory === category ? "border-[#2F8CFF] bg-[#10233a] text-[#F4F7FA]" : "border-[#263241] bg-[#0B0F14] text-[#9BA8B5]"}`}>
                  {category}
                </button>
              ))}
            </div>
            <div className="mt-4 space-y-2">
              {available.map((part) => {
                const selected = selectedPartIds.includes(part.id);
                return (
                  <button key={part.id} type="button" onClick={() => (selected ? removePart(part.id) : addPart(part.id))} className="w-full rounded-md border border-[#263241] bg-[#0B0F14] p-3 text-left hover:border-[#2F8CFF]/60">
                    <span className="flex items-center justify-between gap-3">
                      <span>
                        <span className="block text-sm font-medium text-[#F4F7FA]">{part.name}</span>
                        <span className="mt-1 block text-xs text-[#9BA8B5]">
                          {formatCurrency(part.priceEstimate)} / {part.confidenceScore}% confidence
                        </span>
                      </span>
                      {selected ? <Trash2 className="h-4 w-4 text-[#FF4D4F]" /> : <Plus className="h-4 w-4 text-[#35D3FF]" />}
                    </span>
                  </button>
                );
              })}
            </div>
            {selectedParts.length === 0 ? (
              <p className="mt-4 rounded-md border border-[#F4B740]/30 bg-[#2a2112] p-3 text-xs leading-5 text-[#ffd77a]">
                No parts selected yet. Add one major part to unlock required supporting parts, warnings, confidence, and claim records on save.
              </p>
            ) : null}
          </section>
        </aside>

        <div className="space-y-6">
          <Build3DViewer selectedParts={selectedParts} />
          <section className="rounded-lg border border-[#263241] bg-[#111821] p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-sm font-semibold text-[#F4F7FA]">Selected Parts List</h2>
                <p className="mt-1 text-xs text-[#9BA8B5]">Saved part snapshots are preserved even if catalog data changes later.</p>
              </div>
              <PremiumButton href="/report" variant="secondary">
                <FileText className="h-4 w-4" />
                View Build Report
              </PremiumButton>
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {selectedParts.length === 0 ? (
                <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-4 text-sm text-[#9BA8B5] md:col-span-2">
                  No selected parts yet. Choose a part category on the left and add at least one item to begin compatibility planning.
                </div>
              ) : null}
              {selectedParts.map((part) => {
                const missingFromCatalog = !parts.some((catalogPart) => catalogPart.id === part.id);
                return (
                  <div key={part.id} className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#F4F7FA]">{part.name}</p>
                        <p className="mt-1 text-xs text-[#9BA8B5]">{part.category}</p>
                        {missingFromCatalog ? <p className="mt-2 text-xs text-[#F4B740]">Catalog record missing. Saved snapshot preserved.</p> : null}
                      </div>
                      <button type="button" onClick={() => removePart(part.id)} className="rounded-md p-2 text-[#9BA8B5] hover:bg-[#35171b]" aria-label={`Remove ${part.name}`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {part.verificationSources.slice(0, 2).map((source) => (
                        <SourceBadge key={`${part.id}-${source.source}`} source={source.source} />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
          <EvidencePanel />
        </div>

        <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
          <ConfidenceScore score={result.overallConfidenceScore} explanation={result.scoreExplanation} />
          <BudgetRealityCard buildId={currentBuildId} />
          <BuildRecipeTimelineCard buildId={currentBuildId} selectedRecipeId={recipeTemplateId} />
          <MaintenanceScannerCard buildId={currentBuildId} />
          <WarningPanel warnings={[...result.conflicts, ...result.warnings].slice(0, 6)} />
          <RequiredPartsChecklist items={result.requiredPartChecks} />
          {result.overallConfidenceScore < 70 || result.requiredMissingParts.length || result.conflicts.length ? (
            <div className="rounded-lg border border-[#F4B740]/35 bg-[#2a2112] p-4">
              <h2 className="text-sm font-semibold text-[#ffd77a]">Needs review before purchase</h2>
              <p className="mt-2 text-xs leading-5 text-[#ffd77a]">
                This build has missing support, conflicts, or low-confidence data. Save it to persist reviewable fitment claims and share the risk report.
              </p>
            </div>
          ) : null}
        </aside>
      </div>

      <section className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <BuildHealthMeter items={result.buildHealthBySystem} />
        <div className="space-y-6">
        <div className="rounded-lg border border-[#263241] bg-[#111821] p-4">
          <h2 className="text-sm font-semibold text-[#F4F7FA]">Manuals and Guides</h2>
          <div className="mt-4 space-y-3">
            {related.slice(0, 5).map((manual) => (
              <div key={manual.id} className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                <p className="text-sm font-medium text-[#F4F7FA]">{manual.title}</p>
                <p className="mt-1 text-xs text-[#9BA8B5]">
                  {manual.guideType} / {manual.licenseStatus.replaceAll("_", " ")}
                </p>
              </div>
            ))}
          </div>
          <Link href="/manuals" className="mt-4 inline-flex text-sm font-semibold text-[#35D3FF]">
            Open manuals library
          </Link>
        </div>
        <SafetyDisclaimer compact />
        </div>
      </section>
    </div>
  );
}
