"use client";

import { Archive, Copy, ExternalLink, RefreshCw, ShieldAlert, Stethoscope } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ConfidenceScore } from "@/components/ConfidenceScore";
import { PremiumButton } from "@/components/PremiumButton";
import { ShareLinkControls } from "@/components/builds/ShareLinkControls";
import { formatCurrency } from "@/lib/utils/format";
import { maintenanceStatusLabel, type MaintenanceReadinessStatus } from "@/lib/maintenance/maintenanceScanner";
import type { Part, Vehicle } from "@/types/domain";

interface SavedBuildDto {
  id: string;
  name: string;
  description: string | null;
  vehicle: Vehicle | null;
  buildGoal: string;
  status: string;
  overallConfidenceScore: number;
  riskLevel: string;
  compatibilityStatus: string;
  recipeTemplate: { id: string; name: string } | null;
  warnings: unknown[];
  requiredMissingParts: unknown[];
  latestMaintenanceScan: {
    resultStatus: MaintenanceReadinessStatus;
    summary: string;
    createdAt: string;
    keyIssues: string[];
  } | null;
  maintenanceScans: unknown[];
  timelineItems: Array<{ status: string; stageName: string }>;
  parts: Array<{ partId: string | null; partSnapshot: Part; quantity: number }>;
  updatedAt: string;
  versionCount: number;
}

export function SavedBuildsClient() {
  const [builds, setBuilds] = useState<SavedBuildDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadBuilds() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/builds", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load saved builds.");
      setBuilds(data.builds);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load saved builds.");
    } finally {
      setLoading(false);
    }
  }

  async function duplicateBuild(id: string) {
    const response = await fetch(`/api/builds/${id}/duplicate`, { method: "POST" });
    if (response.ok) await loadBuilds();
  }

  async function archiveBuild(id: string) {
    const response = await fetch(`/api/builds/${id}`, { method: "DELETE" });
    if (response.ok) await loadBuilds();
  }

  async function renameBuild(build: SavedBuildDto) {
    const name = window.prompt("Rename build", build.name);
    if (!name || name.trim() === build.name) return;
    const response = await fetch(`/api/builds/${build.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        description: build.description,
        vehicleId: build.vehicle?.id,
        vehicleSnapshot: build.vehicle,
        buildGoal: build.buildGoal,
        recipeTemplateId: build.recipeTemplate?.id ?? null,
        parts: build.parts.map((part) => ({ partId: part.partId, partSnapshot: part.partSnapshot, quantity: part.quantity })),
        changeSummary: "Renamed from builds page",
      }),
    });
    if (response.ok) await loadBuilds();
  }

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void loadBuilds();
    }, 0);
    return () => window.clearTimeout(timeout);
  }, []);

  if (loading) {
    return (
      <div className="rounded-lg border border-[#263241] bg-[#111821] p-5 text-sm text-[#9BA8B5]">
        Loading persisted builds...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-[#FF4D4F]/40 bg-[#35171b] p-5 text-sm text-[#ffb3b4]">
        {error}
      </div>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#F4F7FA]">Saved Build Plans</h2>
          <p className="mt-1 text-sm text-[#9BA8B5]">Your persisted build plans with saved vehicle snapshots, part snapshots, warnings, required parts, and build health.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={loadBuilds} className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm font-semibold text-[#F4F7FA]">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <PremiumButton href="/builder">Start Build</PremiumButton>
        </div>
      </div>

      {builds.length === 0 ? (
        <div className="rounded-lg border border-[#263241] bg-[#111821] p-5 text-sm text-[#9BA8B5]">
          No persisted builds yet. Create one from the builder and it will appear here after refresh.
        </div>
      ) : (
        <div className="space-y-4">
          {builds.map((build) => {
            const cost = build.parts.reduce((sum, item) => sum + (item.partSnapshot.priceEstimate || 0) * item.quantity, 0);
            const vehicleLabel = build.vehicle ? `${build.vehicle.year} ${build.vehicle.make} ${build.vehicle.model}` : "Saved vehicle snapshot missing";
            const completedTimelineItems = build.timelineItems.filter((item) => item.status === "INSTALLED" || item.status === "VERIFIED").length;
            const plannedTimelineItems = build.timelineItems.filter((item) => item.status !== "SKIPPED").length;
            return (
              <article key={build.id} className="rounded-lg border border-[#263241] bg-[#111821] p-5">
                <div className="grid gap-5 lg:grid-cols-[1fr_240px]">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md border border-[#2F8CFF]/40 bg-[#10233a] px-2 py-1 text-xs font-semibold text-[#9fd0ff]">{build.buildGoal}</span>
                      <span className="rounded-md border border-[#263241] bg-[#0B0F14] px-2 py-1 text-xs text-[#9BA8B5]">{build.status}</span>
                      <span className="rounded-md border border-[#263241] bg-[#0B0F14] px-2 py-1 text-xs text-[#9BA8B5]">{build.recipeTemplate?.name ?? "Scratch build"}</span>
                      <span className="rounded-md border border-[#263241] bg-[#0B0F14] px-2 py-1 text-xs text-[#9BA8B5]">v{build.versionCount}</span>
                    </div>
                    <h3 className="mt-3 text-xl font-semibold text-[#F4F7FA]">{build.name}</h3>
                    <p className="mt-2 text-sm text-[#9BA8B5]">{vehicleLabel}</p>
                    {build.description ? <p className="mt-3 text-sm leading-6 text-[#c7d0dc]">{build.description}</p> : null}
                    <div className="mt-4 grid gap-3 md:grid-cols-4">
                      <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                        <p className="text-xs text-[#66717F]">Selected parts</p>
                        <p className="mt-1 text-lg font-semibold text-[#F4F7FA]">{build.parts.length}</p>
                      </div>
                      <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                        <p className="text-xs text-[#66717F]">Missing required</p>
                        <p className="mt-1 text-lg font-semibold text-[#F4B740]">{build.requiredMissingParts.length}</p>
                      </div>
                      <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                        <p className="text-xs text-[#66717F]">Warnings</p>
                        <p className="mt-1 text-lg font-semibold text-[#F4B740]">{build.warnings.length}</p>
                      </div>
                      <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                        <p className="text-xs text-[#66717F]">Saved cost basis</p>
                        <p className="mt-1 text-lg font-semibold text-[#F4F7FA]">{formatCurrency(cost)}</p>
                      </div>
                    </div>
                    <div className="mt-4 rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66717F]">Recipe progress</p>
                      <p className="mt-2 text-sm font-semibold text-[#F4F7FA]">{build.recipeTemplate?.name ?? "Start from scratch"}</p>
                      <p className="mt-1 text-xs text-[#9BA8B5]">
                        {completedTimelineItems} completed / {plannedTimelineItems} planned items. Generic planning categories only, not fitment proof.
                      </p>
                    </div>
                    <div className="mt-4 rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#66717F]">
                            <Stethoscope className="h-4 w-4 text-[#35D3FF]" />
                            Maintenance Scanner
                          </p>
                          {build.latestMaintenanceScan ? (
                            <>
                              <p className="mt-2 text-sm font-semibold text-[#F4F7FA]">{maintenanceStatusLabel(build.latestMaintenanceScan.resultStatus)}</p>
                              <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">{build.latestMaintenanceScan.summary}</p>
                              <p className="mt-1 text-xs text-[#66717F]">Latest scan: {new Date(build.latestMaintenanceScan.createdAt).toLocaleString()}</p>
                            </>
                          ) : (
                            <p className="mt-2 text-sm text-[#9BA8B5]">No scan saved yet. Run one before choosing performance upgrades.</p>
                          )}
                        </div>
                        <PremiumButton href={`/builder?buildId=${build.id}&maintenance=1`} variant="secondary" className="shrink-0">
                          Run scan
                        </PremiumButton>
                      </div>
                    </div>
                    <p className="mt-4 inline-flex items-center gap-2 text-xs text-[#9BA8B5]">
                      <ShieldAlert className="h-4 w-4 text-[#F4B740]" />
                      Public vehicle data and validated uploads are not final engineering certification.
                    </p>
                  </div>
                  <aside className="space-y-3">
                    <ConfidenceScore score={build.overallConfidenceScore} compact explanation={[`${build.riskLevel} risk`, build.compatibilityStatus.replaceAll("_", " ")]} />
                    <PremiumButton href={`/builder?buildId=${build.id}`} variant="secondary" className="w-full">
                      <ExternalLink className="h-4 w-4" />
                      Open Builder
                    </PremiumButton>
                    <button type="button" onClick={() => duplicateBuild(build.id)} className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm font-semibold text-[#F4F7FA]">
                      <Copy className="h-4 w-4" />
                      Duplicate
                    </button>
                    <button type="button" onClick={() => renameBuild(build)} className="inline-flex min-h-10 w-full items-center justify-center rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm font-semibold text-[#F4F7FA]">
                      Rename
                    </button>
                    <ShareLinkControls buildId={build.id} />
                    <button type="button" onClick={() => archiveBuild(build.id)} className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md border border-[#FF4D4F]/35 bg-[#35171b] px-3 text-sm font-semibold text-[#ffb3b4]">
                      <Archive className="h-4 w-4" />
                      Archive
                    </button>
                    <p className="text-xs text-[#66717F]">Updated {new Date(build.updatedAt).toLocaleString()}</p>
                  </aside>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Link href="/builder" className="inline-flex text-sm font-semibold text-[#35D3FF]">
        Create another build
      </Link>
    </section>
  );
}
