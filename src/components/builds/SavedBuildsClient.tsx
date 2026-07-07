"use client";

import {
  Archive,
  AlertTriangle,
  CarFront,
  CheckCircle2,
  ClipboardList,
  Copy,
  DollarSign,
  ExternalLink,
  FileText,
  Gauge,
  RefreshCw,
  ShieldAlert,
  Stethoscope,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ConfidenceScore } from "@/components/ConfidenceScore";
import { PremiumButton } from "@/components/PremiumButton";
import { ShareLinkControls } from "@/components/builds/ShareLinkControls";
import { maintenanceStatusLabel, type MaintenanceReadinessStatus } from "@/lib/maintenance/maintenanceScanner";
import { formatCurrency } from "@/lib/utils/format";
import type { GarageBuildSummary, GarageShareLinkSummary } from "@/lib/garage/garageSummary";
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

interface GarageBuildDto {
  build: SavedBuildDto;
  garageSummary: GarageBuildSummary;
  shareLinks: GarageShareLinkSummary[];
}

function displayDate(value: string | null) {
  if (!value) return "Not available";
  return new Date(value).toLocaleString();
}

function statusClass(tone: "good" | "warn" | "danger" | "muted" | "info") {
  const classes = {
    good: "border-[#32D583]/35 bg-[#10281d] text-[#a7f3c8]",
    warn: "border-[#F4B740]/35 bg-[#2a2112] text-[#ffd77a]",
    danger: "border-[#FF4D4F]/35 bg-[#35171b] text-[#ffb3b4]",
    muted: "border-[#263241] bg-[#0B0F14] text-[#9BA8B5]",
    info: "border-[#2F8CFF]/40 bg-[#10233a] text-[#9fd0ff]",
  };
  return classes[tone];
}

function healthTone(status: MaintenanceReadinessStatus | null) {
  if (status === "READY_TO_MOD") return "good";
  if (status === "SAFETY_FIRST") return "danger";
  if (status === "DIAGNOSE_FIRST" || status === "MAINTENANCE_FIRST") return "warn";
  return "muted";
}

function reportLabel(summary: GarageBuildSummary) {
  if (summary.report.status === "SHARED") return "Shared report active";
  if (summary.report.status === "READY_PRIVATE") return "Private report ready";
  return "Report not ready yet";
}

function toolLabel(summary: GarageBuildSummary) {
  if (summary.tools.status === "NOT_ADDED") return "Tools not added yet";
  if (summary.tools.status === "NO_PLAN_ITEMS") return "No tool gaps yet";
  if (summary.tools.status === "READY") return "No required tools missing";
  return `${summary.tools.missingRequiredCount} required / ${summary.tools.missingRecommendedCount} recommended missing`;
}

function budgetLabel(summary: GarageBuildSummary) {
  if (summary.budget.status === "NOT_ESTIMATED") return "Budget not estimated yet";
  return `${formatCurrency(summary.budget.realisticTotalMin ?? 0)}-${formatCurrency(summary.budget.realisticTotalMax ?? 0)}`;
}

function warningTotal(summary: GarageBuildSummary) {
  return Math.max(
    summary.warnings.savedWarningCount + summary.warnings.missingRequiredCount,
    (summary.warnings.planningActiveWarnings ?? 0) + (summary.warnings.planningRequiredMissing ?? 0),
  );
}

function StatCard({
  label,
  value,
  detail,
  tone = "muted",
}: {
  label: string;
  value: string | number;
  detail: string;
  tone?: "good" | "warn" | "danger" | "muted" | "info";
}) {
  return (
    <div className={`rounded-lg border p-3 ${statusClass(tone)}`}>
      <p className="text-xs font-semibold uppercase tracking-[0.12em] opacity-80">{label}</p>
      <p className="mt-2 text-lg font-semibold">{value}</p>
      <p className="mt-1 text-xs leading-5 opacity-80">{detail}</p>
    </div>
  );
}

export function SavedBuildsClient() {
  const [garageBuilds, setGarageBuilds] = useState<GarageBuildDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadBuilds() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/builds", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load your garage.");
      setGarageBuilds(data.garageBuilds ?? []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load your garage.");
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
        changeSummary: "Renamed from garage home",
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

  const overview = useMemo(() => {
    const warningCount = garageBuilds.reduce((sum, item) => sum + warningTotal(item.garageSummary), 0);
    const missingToolBuilds = garageBuilds.filter((item) => item.garageSummary.tools.status === "MISSING_TOOLS").length;
    const budgetedBuilds = garageBuilds.filter((item) => item.garageSummary.budget.status === "ESTIMATED").length;
    const sharedBuilds = garageBuilds.filter((item) => item.garageSummary.report.status === "SHARED").length;
    return { warningCount, missingToolBuilds, budgetedBuilds, sharedBuilds };
  }, [garageBuilds]);

  if (loading) {
    return (
      <section className="space-y-4">
        <div className="rounded-lg border border-[#263241] bg-[#111821] p-5">
          <div className="flex items-center gap-3 text-sm font-semibold text-[#F4F7FA]">
            <RefreshCw className="h-4 w-4 animate-spin text-[#35D3FF]" aria-hidden="true" />
            Loading your garage...
          </div>
          <p className="mt-2 text-sm text-[#9BA8B5]">Checking saved builds, reports, tools, warnings, and budget summaries.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-32 rounded-lg border border-[#263241] bg-[#111821] opacity-70" />
          ))}
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="rounded-lg border border-[#FF4D4F]/40 bg-[#35171b] p-5">
        <h2 className="text-sm font-semibold text-[#ffb3b4]">We could not load your garage.</h2>
        <p className="mt-2 text-sm leading-6 text-[#ffd0d1]">Refresh the page or try again. Your saved builds have not been changed.</p>
        <button
          type="button"
          onClick={() => void loadBuilds()}
          className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-md border border-[#FF4D4F]/35 bg-[#0B0F14] px-3 text-sm font-semibold text-[#ffb3b4]"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Retry
        </button>
      </section>
    );
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-[#F4F7FA]">Your Garage</h2>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-[#9BA8B5]">
            Saved builds, readiness checks, generic planning warnings, tool gaps, budget reality, and share status in one place.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void loadBuilds()}
            className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm font-semibold text-[#F4F7FA]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </button>
          <PremiumButton href="/builder">
            <CarFront className="h-4 w-4" aria-hidden="true" />
            Start Build
          </PremiumButton>
        </div>
      </div>

      {garageBuilds.length === 0 ? (
        <div className="rounded-lg border border-[#263241] bg-[#111821] p-6">
          <div className="flex max-w-3xl flex-col gap-4 md:flex-row md:items-start">
            <div className="rounded-lg border border-[#2F8CFF]/35 bg-[#10233a] p-3 text-[#9fd0ff]">
              <CarFront className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-[#F4F7FA]">No builds yet.</h3>
              <p className="mt-2 text-sm leading-6 text-[#9BA8B5]">
                Start your first garage build to track your vehicle, tools, maintenance readiness, planned stages, install difficulty, budget reality, and report status.
              </p>
              <PremiumButton href="/builder" className="mt-4">Create your first build</PremiumButton>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-3 md:grid-cols-4">
            <StatCard label="Builds" value={garageBuilds.length} detail="Active saved plans" tone="info" />
            <StatCard label="Attention" value={overview.warningCount} detail="Warnings or missing items" tone={overview.warningCount ? "warn" : "good"} />
            <StatCard label="Tool gaps" value={overview.missingToolBuilds} detail="Builds missing tools" tone={overview.missingToolBuilds ? "warn" : "muted"} />
            <StatCard label="Reports" value={overview.sharedBuilds} detail={`${overview.budgetedBuilds} with budget estimates`} tone={overview.sharedBuilds ? "good" : "muted"} />
          </div>

          <div className="grid gap-4">
            {garageBuilds.map(({ build, garageSummary, shareLinks }) => {
              const healthStatus = garageSummary.health.latestStatus;
              const currentStepTone = garageSummary.progress.currentStepStatus === "complete" ? "good" : garageSummary.progress.currentStepStatus === "in-progress" ? "info" : "muted";
              const warningCount = warningTotal(garageSummary);
              const reportHref = garageSummary.report.href;
              return (
                <article key={build.id} className="rounded-lg border border-[#263241] bg-[#111821] p-5">
                  <div className="grid gap-5 xl:grid-cols-[1fr_280px]">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-md border px-2 py-1 text-xs font-semibold ${statusClass(currentStepTone)}`}>
                          {garageSummary.progress.currentStepLabel}
                        </span>
                        <span className="rounded-md border border-[#263241] bg-[#0B0F14] px-2 py-1 text-xs text-[#9BA8B5]">{garageSummary.identity.stateLabel}</span>
                        <span className="rounded-md border border-[#263241] bg-[#0B0F14] px-2 py-1 text-xs text-[#9BA8B5]">{garageSummary.plan.recipeName}</span>
                        <span className="rounded-md border border-[#263241] bg-[#0B0F14] px-2 py-1 text-xs text-[#9BA8B5]">v{build.versionCount}</span>
                      </div>

                      <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                        <div>
                          <h3 className="text-2xl font-semibold text-[#F4F7FA]">{build.name}</h3>
                          <p className="mt-2 text-sm text-[#9BA8B5]">{garageSummary.identity.vehicleLabel}</p>
                          <p className="mt-1 text-xs text-[#66717F]">{build.buildGoal} / updated {displayDate(build.updatedAt)}</p>
                        </div>
                        <div className="min-w-44">
                          <div className="h-2 overflow-hidden rounded-full bg-[#0B0F14]">
                            <div
                              className="h-full rounded-full bg-[#2F8CFF]"
                              style={{ width: `${Math.round((garageSummary.progress.completedSteps / garageSummary.progress.totalSteps) * 100)}%` }}
                            />
                          </div>
                          <p className="mt-2 text-xs text-[#9BA8B5]">
                            {garageSummary.progress.completedSteps}/{garageSummary.progress.totalSteps} beta loop steps complete
                          </p>
                        </div>
                      </div>

                      {build.description ? <p className="mt-3 max-w-3xl text-sm leading-6 text-[#c7d0dc]">{build.description}</p> : null}

                      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                        <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#66717F]">
                            <Gauge className="h-4 w-4 text-[#35D3FF]" aria-hidden="true" />
                            Current stage
                          </p>
                          <p className="mt-2 text-sm font-semibold text-[#F4F7FA]">{garageSummary.plan.currentStage}</p>
                          <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">{garageSummary.progress.nextAction}</p>
                        </div>

                        <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#66717F]">
                            <Stethoscope className="h-4 w-4 text-[#35D3FF]" aria-hidden="true" />
                            Health
                          </p>
                          <span className={`mt-2 inline-flex rounded-md border px-2 py-1 text-xs font-semibold ${statusClass(healthTone(healthStatus))}`}>
                            {healthStatus ? maintenanceStatusLabel(healthStatus) : "No scan saved"}
                          </span>
                          <p className="mt-2 text-xs leading-5 text-[#9BA8B5]">
                            {garageSummary.health.latestSummary ?? "Run a Maintenance Scanner before prioritizing performance upgrades."}
                          </p>
                        </div>

                        <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#66717F]">
                            <ClipboardList className="h-4 w-4 text-[#35D3FF]" aria-hidden="true" />
                            Plan
                          </p>
                          <p className="mt-2 text-sm font-semibold text-[#F4F7FA]">
                            {garageSummary.plan.completedItems}/{garageSummary.plan.plannedItems} items complete
                          </p>
                          <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">
                            {garageSummary.plan.totalItems ? `${garageSummary.plan.selectedPartCount} selected parts / ${garageSummary.plan.skippedItems} skipped items` : "No plan items yet."}
                          </p>
                        </div>

                        <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#66717F]">
                            <AlertTriangle className="h-4 w-4 text-[#F4B740]" aria-hidden="true" />
                            Warnings
                          </p>
                          <p className={`mt-2 text-lg font-semibold ${warningCount ? "text-[#F4B740]" : "text-[#32D583]"}`}>{warningCount}</p>
                          <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">
                            {garageSummary.warnings.unknownCount} unknowns / {garageSummary.warnings.unreviewedClaimCount} claims need review
                          </p>
                        </div>

                        <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#66717F]">
                            <Wrench className="h-4 w-4 text-[#35D3FF]" aria-hidden="true" />
                            Tools
                          </p>
                          <p className="mt-2 text-sm font-semibold text-[#F4F7FA]">{toolLabel(garageSummary)}</p>
                          <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">
                            {garageSummary.tools.selectedToolCount} saved tools / {formatCurrency(garageSummary.tools.estimatedMissingToolsMin)}-{formatCurrency(garageSummary.tools.estimatedMissingToolsMax)} tool buffer
                          </p>
                        </div>

                        <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#66717F]">
                            <DollarSign className="h-4 w-4 text-[#35D3FF]" aria-hidden="true" />
                            Budget
                          </p>
                          <p className="mt-2 text-sm font-semibold text-[#F4F7FA]">{budgetLabel(garageSummary)}</p>
                          <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">
                            {garageSummary.budget.status === "ESTIMATED"
                              ? `${garageSummary.budget.missingCostCount} budget inputs need review`
                              : garageSummary.budget.savedPartsEstimate
                                ? `Saved part snapshot basis: ${formatCurrency(garageSummary.budget.savedPartsEstimate)}`
                                : "Add item costs to estimate a realistic range."}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                          <div>
                            <p className="inline-flex items-center gap-2 text-sm font-semibold text-[#F4F7FA]">
                              <FileText className="h-4 w-4 text-[#35D3FF]" aria-hidden="true" />
                              {reportLabel(garageSummary)}
                            </p>
                            <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">
                              Report data is beta planning guidance. It does not certify fitment, safety, legality, or repair procedure accuracy.
                            </p>
                          </div>
                          <Link
                            href={reportHref}
                            className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-3 text-sm font-semibold ${
                              garageSummary.report.isReady
                                ? "border border-[#2F8CFF]/50 bg-[#10233a] text-[#9fd0ff]"
                                : "border border-[#263241] bg-[#111821] text-[#9BA8B5]"
                            }`}
                          >
                            <ExternalLink className="h-4 w-4" aria-hidden="true" />
                            {garageSummary.report.label}
                          </Link>
                        </div>
                      </div>

                      <p className="mt-4 inline-flex items-start gap-2 text-xs leading-5 text-[#9BA8B5]">
                        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#F4B740]" aria-hidden="true" />
                        TUNR is showing generic build-planning signals where exact evidence is missing. Do not treat this as verified fitment or engineering certification.
                      </p>
                    </div>

                    <aside className="space-y-3">
                      <ConfidenceScore
                        score={build.overallConfidenceScore}
                        compact
                        explanation={[`${build.riskLevel} risk`, build.compatibilityStatus.replaceAll("_", " "), "Needs verification where evidence is missing"]}
                      />
                      <PremiumButton href={`/builder?buildId=${build.id}`} variant="secondary" className="w-full">
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                        Continue build
                      </PremiumButton>
                      <PremiumButton href={`/builder?buildId=${build.id}&maintenance=1`} variant="secondary" className="w-full">
                        <Stethoscope className="h-4 w-4" aria-hidden="true" />
                        Run health scan
                      </PremiumButton>
                      <button
                        type="button"
                        onClick={() => void duplicateBuild(build.id)}
                        className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm font-semibold text-[#F4F7FA]"
                      >
                        <Copy className="h-4 w-4" aria-hidden="true" />
                        Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => void renameBuild(build)}
                        className="inline-flex min-h-10 w-full items-center justify-center rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm font-semibold text-[#F4F7FA]"
                      >
                        Rename
                      </button>
                      <ShareLinkControls buildId={build.id} initialLinks={shareLinks} />
                      <button
                        type="button"
                        onClick={() => void archiveBuild(build.id)}
                        className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md border border-[#FF4D4F]/35 bg-[#35171b] px-3 text-sm font-semibold text-[#ffb3b4]"
                      >
                        <Archive className="h-4 w-4" aria-hidden="true" />
                        Archive
                      </button>
                      <p className="flex items-center gap-2 text-xs text-[#66717F]">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Last updated {displayDate(build.updatedAt)}
                      </p>
                    </aside>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <Link href="/builder" className="inline-flex text-sm font-semibold text-[#35D3FF]">
        Create another build
      </Link>
    </section>
  );
}
