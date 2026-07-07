"use client";

import { ArrowLeft, ArrowRight, CopyPlus, FileText, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { Build3DViewer } from "@/components/Build3DViewer";
import { BuildHealthMeter } from "@/components/BuildHealthMeter";
import { ConfidenceScore } from "@/components/ConfidenceScore";
import { EvidencePanel } from "@/components/EvidencePanel";
import { PremiumButton } from "@/components/PremiumButton";
import { RequiredPartsChecklist } from "@/components/RequiredPartsChecklist";
import { SafetyDisclaimer } from "@/components/SafetyDisclaimer";
import { SourceBadge } from "@/components/SourceBadge";
import { WarningPanel } from "@/components/WarningPanel";
import { BetaGarageStepNav } from "@/components/builder/BetaGarageStepNav";
import { ToolsStepPanel } from "@/components/builder/ToolsStepPanel";
import { BudgetRealityCard } from "@/components/budget/BudgetRealityCard";
import { VehicleEnrichmentPanel } from "@/components/data/VehicleEnrichmentPanel";
import { VinDecodePanel } from "@/components/data/VinDecodePanel";
import { MaintenanceScannerCard } from "@/components/maintenance/MaintenanceScannerCard";
import { BuildRecipeTimelineCard } from "@/components/recipes/BuildRecipeTimelineCard";
import { RecipeSelectionCard } from "@/components/recipes/RecipeSelectionCard";
import { manuals } from "@/data/mock/manuals";
import { parts } from "@/data/mock/parts";
import { vehicles } from "@/data/mock/vehicles";
import {
  betaGarageSteps,
  getAdjacentBetaGarageStep,
  getBetaGarageStepStates,
  getNextBetaGarageAction,
  isBuilderStepId,
  type BuilderStepId,
} from "@/lib/builder/betaGarageSteps";
import { evaluateCompatibility } from "@/lib/compatibilityEngine";
import { toolInventoryStorageKey, toolInventoryStorageKeyForBuild } from "@/lib/toolAwareDifficulty";
import { formatCurrency } from "@/lib/utils/format";
import { useBuildStore } from "@/store/buildStore";
import type { BuildGoal, Part, PartCategory } from "@/types/domain";

const goals: BuildGoal[] = ["Daily repair", "OEM replacement", "Engine swap", "Transmission swap", "Performance build", "Off-road build", "Restoration", "Track build", "Budget build", "Full custom build"];
const categories: PartCategory[] = ["Engine", "Transmission", "Engine Mounts", "Crossmember", "ECU", "Wiring Harness", "Fuel System", "Cooling System", "Exhaust", "Brakes", "Suspension", "Wheels", "Tires", "Tools"];

type SaveState = "idle" | "loading" | "saving" | "saved" | "error";

function readInitialStep(): BuilderStepId {
  if (typeof window === "undefined") return "vehicle";
  const params = new URLSearchParams(window.location.search);
  const step = params.get("step");
  if (isBuilderStepId(step)) return step;
  if (params.get("maintenance") === "1") return "health";
  return "vehicle";
}

function validStoredTools(value: unknown) {
  return Array.isArray(value) ? value.filter((tool): tool is string => typeof tool === "string" && tool.trim().length > 0) : [];
}

function readStoredTools(buildId?: string | null) {
  if (typeof window === "undefined") return [];
  try {
    const scopedRaw = buildId ? window.localStorage.getItem(toolInventoryStorageKeyForBuild(buildId)) : null;
    if (scopedRaw !== null) return validStoredTools(JSON.parse(scopedRaw));
    return validStoredTools(JSON.parse(window.localStorage.getItem(toolInventoryStorageKey) ?? "[]"));
  } catch {
    return [];
  }
}

function savedBuildHasBudgetInputs(build: { timelineItems?: Array<{ budget?: { estimatedPartCost?: number | null; actualPartCost?: number | null } | null }> }) {
  return Boolean(build.timelineItems?.some((item) => item.budget?.estimatedPartCost != null || item.budget?.actualPartCost != null));
}

function StepFrame({
  id,
  title,
  description,
  activeStep,
  children,
}: {
  id: BuilderStepId;
  title: string;
  description: string;
  activeStep: BuilderStepId;
  children: ReactNode;
}) {
  if (id !== activeStep) return null;
  return (
    <section id={`builder-step-${id}`} role="tabpanel" aria-labelledby={`builder-step-tab-${id}`} className="space-y-6">
      <div className="rounded-lg border border-[#263241] bg-[#111821] p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#51B655]">{title}</p>
        <p className="mt-2 max-w-4xl text-sm leading-6 text-[#9BA8B5]">{description}</p>
      </div>
      {children}
    </section>
  );
}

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

  const [activeStep, setActiveStep] = useState<BuilderStepId>(readInitialStep);
  const [activeCategory, setActiveCategory] = useState<PartCategory>("Engine");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [hasMaintenanceScan, setHasMaintenanceScan] = useState(false);
  const [hasBudgetInputs, setHasBudgetInputs] = useState(false);
  const [ownedTools, setOwnedTools] = useState<string[]>(() => readStoredTools(null));
  const [loadedToolStorageBuildId, setLoadedToolStorageBuildId] = useState<string | null>(null);

  const selectedParts = useMemo(() => {
    const catalog = parts.filter((part) => selectedPartIds.includes(part.id));
    const snapshots = missingPartSnapshots.filter((part) => selectedPartIds.includes(part.id));
    return [...catalog, ...snapshots];
  }, [missingPartSnapshots, selectedPartIds]);
  const available = useMemo(() => parts.filter((part) => part.category === activeCategory), [activeCategory]);
  const result = useMemo(() => evaluateCompatibility(vehicle, selectedParts), [vehicle, selectedParts]);
  const related = manuals.filter((manual) => manual.relatedVehicleIds.includes(vehicle.id) || manual.relatedPartIds.some((id) => selectedPartIds.includes(id)));
  const stepStates = getBetaGarageStepStates({
    hasVehicle: Boolean(vehicle?.id),
    hasGoal: Boolean(goal),
    hasSavedBuild: Boolean(currentBuildId),
    selectedPartCount: selectedParts.length,
    hasMaintenanceScan,
    ownedToolCount: ownedTools.length,
    hasBudgetInputs,
  });
  const nextAction = getNextBetaGarageAction({
    hasVehicle: Boolean(vehicle?.id),
    hasGoal: Boolean(goal),
    hasSavedBuild: Boolean(currentBuildId),
    selectedPartCount: selectedParts.length,
    hasMaintenanceScan,
    ownedToolCount: ownedTools.length,
    hasBudgetInputs,
  });
  const activeStepMeta = betaGarageSteps.find((step) => step.id === activeStep) ?? betaGarageSteps[0];

  function updateBuilderUrl(step: BuilderStepId, buildId: string | null = currentBuildId) {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    url.pathname = "/builder";
    url.searchParams.set("step", step);
    url.searchParams.delete("maintenance");
    if (buildId) url.searchParams.set("buildId", buildId);
    else url.searchParams.delete("buildId");
    window.history.replaceState(null, "", `${url.pathname}?${url.searchParams.toString()}`);
  }

  function changeStep(step: BuilderStepId) {
    setActiveStep(step);
    updateBuilderUrl(step);
  }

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
            setHasMaintenanceScan(Boolean(data.build.latestMaintenanceScan));
            setHasBudgetInputs(savedBuildHasBudgetInputs(data.build));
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

  useEffect(() => {
    function handleMaintenanceUpdate() {
      setHasMaintenanceScan(true);
    }
    function handleBudgetUpdate() {
      setHasBudgetInputs(true);
    }
    window.addEventListener("tunr:maintenance-updated", handleMaintenanceUpdate);
    window.addEventListener("tunr:budget-updated", handleBudgetUpdate);
    return () => {
      window.removeEventListener("tunr:maintenance-updated", handleMaintenanceUpdate);
      window.removeEventListener("tunr:budget-updated", handleBudgetUpdate);
    };
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setOwnedTools(readStoredTools(currentBuildId));
      setLoadedToolStorageBuildId(currentBuildId ?? null);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [currentBuildId]);

  useEffect(() => {
    if (loadedToolStorageBuildId !== (currentBuildId ?? null)) return;
    try {
      window.localStorage.setItem(toolInventoryStorageKey, JSON.stringify(ownedTools));
      if (currentBuildId) {
        window.localStorage.setItem(toolInventoryStorageKeyForBuild(currentBuildId), JSON.stringify(ownedTools));
      }
      window.dispatchEvent(new CustomEvent("tunr:tools-updated", { detail: { tools: ownedTools, buildId: currentBuildId } }));
    } catch {
      // Local tool inventory is a device-level convenience. Ignore storage failures and keep the in-memory flow usable.
    }
  }, [currentBuildId, loadedToolStorageBuildId, ownedTools]);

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
      setHasMaintenanceScan(Boolean(data.build.latestMaintenanceScan));
      setHasBudgetInputs(savedBuildHasBudgetInputs(data.build));
      updateBuilderUrl(activeStep, data.build.id);
      setSaveState("saved");
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Save failed.");
      setSaveState("error");
    }
  }

  function startNewBuild() {
    newBuild();
    setHasMaintenanceScan(false);
    setHasBudgetInputs(false);
    setActiveStep("vehicle");
    updateBuilderUrl("vehicle", null);
  }

  function resetDemoBuild() {
    resetDemo();
    setHasMaintenanceScan(false);
    setHasBudgetInputs(false);
    setActiveStep("vehicle");
    updateBuilderUrl("vehicle", null);
  }

  function stepButton(direction: "previous" | "next") {
    const step = getAdjacentBetaGarageStep(activeStep, direction);
    const disabled = step === activeStep;
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => changeStep(step)}
        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm font-semibold text-[#F4F7FA] disabled:cursor-not-allowed disabled:opacity-45"
      >
        {direction === "previous" ? <ArrowLeft className="h-4 w-4" /> : null}
        {direction === "previous" ? "Back" : "Next"}
        {direction === "next" ? <ArrowRight className="h-4 w-4" /> : null}
      </button>
    );
  }

  const saveStatusCopy = saveState === "saving" ? "Saving" : saveState === "loading" ? "Loading" : isDirty ? "Unsaved changes" : "Saved";

  return (
    <div className="space-y-6">
      <BetaGarageStepNav activeStep={activeStep} stepStates={stepStates} nextAction={nextAction} onStepChange={changeStep} />

      <section className="rounded-lg border border-[#263241] bg-[#111821] p-4">
        <div className="grid gap-4 xl:grid-cols-[1fr_auto] xl:items-start">
          <div>
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66717F]">Build file</p>
                <h2 className="mt-1 text-lg font-semibold text-[#F4F7FA]">{name}</h2>
              </div>
              <span className={`text-xs font-semibold ${isDirty ? "text-[#F4B740]" : "text-[#32D583]"}`}>{saveStatusCopy}</span>
            </div>
            <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_1.4fr]">
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-[#9BA8B5]">Build name</span>
                <input value={name} onChange={(event) => setBuildMeta({ name: event.target.value })} className="h-11 w-full rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm text-[#F4F7FA]" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-[#9BA8B5]">Description</span>
                <input value={description} onChange={(event) => setBuildMeta({ description: event.target.value })} className="h-11 w-full rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm text-[#F4F7FA]" />
              </label>
            </div>
            {saveError ? <p className="mt-3 rounded-md border border-[#FF4D4F]/40 bg-[#35171b] p-2 text-xs text-[#ffb3b4]">{saveError}</p> : null}
          </div>
          <div className="flex flex-wrap gap-2 xl:justify-end">
            <button type="button" onClick={saveBuild} disabled={saveState === "saving"} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-[#1A427F] px-3 text-sm font-semibold text-white disabled:opacity-60">
              <Save className="h-4 w-4" />
              Save
            </button>
            <button type="button" onClick={startNewBuild} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm font-semibold text-[#F4F7FA]">
              <CopyPlus className="h-4 w-4" />
              New
            </button>
            <Link href="/builds" className="inline-flex min-h-10 items-center justify-center rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm font-semibold text-[#F4F7FA]">
              Open builds
            </Link>
          </div>
        </div>
      </section>

      <StepFrame id="vehicle" activeStep={activeStep} title="Vehicle" description={activeStepMeta.emptyState}>
        <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
          <div className="space-y-4">
            <section className="rounded-lg border border-[#263241] bg-[#111821] p-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-[#F4F7FA]">Vehicle and Goal</h2>
                <button type="button" onClick={resetDemoBuild} className="rounded-md p-2 text-[#9BA8B5] hover:bg-[#16202B]" aria-label="Reset demo build">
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
              </div>
            </section>

            <VehicleEnrichmentPanel vehicle={vehicle} />
            <VinDecodePanel />
          </div>

          <div className="space-y-4">
            <section className="rounded-lg border border-[#263241] bg-[#111821] p-5">
              <h2 className="text-sm font-semibold text-[#F4F7FA]">Vehicle summary</h2>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {[
                  ["Vehicle", `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim}`],
                  ["Engine", vehicle.engine],
                  ["Transmission", vehicle.transmission],
                  ["Drivetrain", vehicle.drivetrain],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                    <p className="text-xs text-[#66717F]">{label}</p>
                    <p className="mt-1 text-sm font-semibold text-[#F4F7FA]">{value}</p>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-sm leading-6 text-[#9BA8B5]">{vehicle.notes}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {vehicle.sources.map((source) => (
                  <SourceBadge key={`${vehicle.id}-${source.source}`} source={source.source} />
                ))}
              </div>
            </section>
            <SafetyDisclaimer compact />
          </div>
        </div>
      </StepFrame>

      <StepFrame id="health" activeStep={activeStep} title="Health Check" description={activeStepMeta.emptyState}>
        <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
          <div className="space-y-4">
            <MaintenanceScannerCard buildId={currentBuildId} />
            {!currentBuildId ? (
              <div className="rounded-lg border border-[#F4B740]/35 bg-[#2a2112] p-4 text-sm leading-6 text-[#ffd77a]">
                Save this build before running a health check so the scan can be attached to the build history.
              </div>
            ) : null}
          </div>
          <div className="space-y-4">
            <BuildHealthMeter items={result.buildHealthBySystem} />
            <WarningPanel warnings={[...result.conflicts, ...result.warnings].slice(0, 6)} />
            <SafetyDisclaimer />
          </div>
        </div>
      </StepFrame>

      <StepFrame id="plan" activeStep={activeStep} title="Plan" description={activeStepMeta.emptyState}>
        <div className="grid gap-6 xl:grid-cols-[320px_1fr_360px]">
          <aside className="space-y-4">
            <RecipeSelectionCard selectedRecipeId={recipeTemplateId} onSelect={setRecipeTemplate} />
            <section className="rounded-lg border border-[#263241] bg-[#111821] p-4">
              <h2 className="text-sm font-semibold text-[#F4F7FA]">Add Parts</h2>
              <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">Mock catalog items are for planning flow only. They do not prove fitment.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {categories.map((category) => (
                  <button key={category} type="button" onClick={() => setActiveCategory(category)} className={`rounded-md border px-3 py-2 text-xs font-medium ${activeCategory === category ? "border-[#51B655] bg-[#10233a] text-[#F4F7FA]" : "border-[#263241] bg-[#0B0F14] text-[#9BA8B5]"}`}>
                    {category}
                  </button>
                ))}
              </div>
              <div className="mt-4 space-y-2">
                {available.map((part) => {
                  const selected = selectedPartIds.includes(part.id);
                  return (
                    <button key={part.id} type="button" onClick={() => (selected ? removePart(part.id) : addPart(part.id))} className="w-full rounded-md border border-[#263241] bg-[#0B0F14] p-3 text-left hover:border-[#51B655]/60">
                      <span className="flex items-center justify-between gap-3">
                        <span>
                          <span className="block text-sm font-medium text-[#F4F7FA]">{part.name}</span>
                          <span className="mt-1 block text-xs text-[#9BA8B5]">
                            {formatCurrency(part.priceEstimate)} / {part.confidenceScore}% confidence
                          </span>
                        </span>
                        {selected ? <Trash2 className="h-4 w-4 text-[#FF4D4F]" /> : <Plus className="h-4 w-4 text-[#51B655]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
              {selectedParts.length === 0 ? (
                <p className="mt-4 rounded-md border border-[#F4B740]/30 bg-[#2a2112] p-3 text-xs leading-5 text-[#ffd77a]">
                  Add at least one planned task or part to generate required parts, warnings, and a useful report.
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
                <PremiumButton type="button" variant="secondary" onClick={() => changeStep("report")}>
                  <FileText className="h-4 w-4" />
                  Review report
                </PremiumButton>
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {selectedParts.length === 0 ? (
                  <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-4 text-sm text-[#9BA8B5] md:col-span-2">
                    No selected parts yet. Choose a category and add at least one item to begin planning.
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
            <BuildRecipeTimelineCard buildId={currentBuildId} selectedRecipeId={recipeTemplateId} mode="plan" defaultExpanded />
            <WarningPanel warnings={[...result.conflicts, ...result.warnings].slice(0, 6)} />
            <RequiredPartsChecklist items={result.requiredPartChecks} />
          </aside>
        </div>
      </StepFrame>

      <StepFrame id="tools" activeStep={activeStep} title="Tools" description={activeStepMeta.emptyState}>
        <ToolsStepPanel buildId={currentBuildId} selectedRecipeId={recipeTemplateId} ownedTools={ownedTools} onOwnedToolsChange={setOwnedTools} />
      </StepFrame>

      <StepFrame id="budget" activeStep={activeStep} title="Budget" description={activeStepMeta.emptyState}>
        <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
          <aside className="space-y-4">
            <BudgetRealityCard buildId={currentBuildId} />
            <section className="rounded-lg border border-[#263241] bg-[#111821] p-4">
              <h2 className="text-sm font-semibold text-[#F4F7FA]">Budget note</h2>
              <p className="mt-2 text-sm leading-6 text-[#9BA8B5]">
                This is a planning estimate, not a quote. Missing item costs and uncertain install choices intentionally keep the range wider.
              </p>
            </section>
          </aside>
          <BuildRecipeTimelineCard buildId={currentBuildId} selectedRecipeId={recipeTemplateId} mode="budget" defaultExpanded />
        </div>
      </StepFrame>

      <StepFrame id="report" activeStep={activeStep} title="Report" description={activeStepMeta.emptyState}>
        <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <section className="rounded-lg border border-[#263241] bg-[#111821] p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66717F]">Report summary</p>
                  <h2 className="mt-1 text-2xl font-semibold text-[#F4F7FA]">{name}</h2>
                  <p className="mt-2 text-sm leading-6 text-[#9BA8B5]">
                    Review the current plan before sharing. TUNR reports planning risks, unknowns, and source boundaries; it does not certify fitment or safety.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <PremiumButton href="/report" variant="secondary">
                    <FileText className="h-4 w-4" />
                    Open report preview
                  </PremiumButton>
                  <PremiumButton href="/builds" variant="secondary">
                    Manage share link
                  </PremiumButton>
                </div>
              </div>
              {!currentBuildId ? (
                <p className="mt-4 rounded-md border border-[#F4B740]/35 bg-[#2a2112] p-3 text-sm leading-6 text-[#ffd77a]">
                  Save this build before creating or managing share links.
                </p>
              ) : null}
            </section>

            <RequiredPartsChecklist items={result.requiredPartChecks} />
            <WarningPanel warnings={result.warnings} />
            <WarningPanel title="Known Conflicts" warnings={result.conflicts} />
            <BuildHealthMeter items={result.buildHealthBySystem} />
            <section className="rounded-lg border border-[#263241] bg-[#111821] p-5">
              <h2 className="text-sm font-semibold text-[#F4F7FA]">Manuals and Guides</h2>
              <div className="mt-4 space-y-3">
                {related.length === 0 ? (
                  <p className="rounded-md border border-[#263241] bg-[#0B0F14] p-3 text-sm text-[#9BA8B5]">No guide metadata matched this saved plan yet.</p>
                ) : null}
                {related.slice(0, 6).map((manual) => (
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
            </section>
            <SafetyDisclaimer />
          </div>
          <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
            <ConfidenceScore score={result.overallConfidenceScore} explanation={result.scoreExplanation} />
            <BudgetRealityCard buildId={currentBuildId} />
            <section className="rounded-lg border border-[#263241] bg-[#111821] p-4">
              <h2 className="text-sm font-semibold text-[#F4F7FA]">Unknowns stay visible</h2>
              <p className="mt-2 text-xs leading-5 text-[#9BA8B5]">
                Public data, mock data, and validated uploads are not final engineering certification. Verify fitment, safety, emissions, and installation details before purchase or work.
              </p>
            </section>
          </aside>
        </div>
      </StepFrame>

      <div className="flex flex-col gap-3 rounded-lg border border-[#263241] bg-[#111821] p-4 sm:flex-row sm:items-center sm:justify-between">
        {stepButton("previous")}
        <div className="text-center text-xs leading-5 text-[#9BA8B5]">
          Current step: <span className="font-semibold text-[#F4F7FA]">{activeStepMeta.label}</span>
        </div>
        {stepButton("next")}
      </div>
    </div>
  );
}
