"use client";

import { AlertTriangle, CheckCircle2, Info, Plus, ShieldQuestion } from "lucide-react";
import { useState } from "react";

type DependencyStatus = "MISSING" | "ADDED_TO_BUILD" | "SATISFIED" | "DISMISSED";
type WarningStatus = "ACTIVE" | "ACKNOWLEDGED" | "DISMISSED" | "RESOLVED";
type DismissReason = "ALREADY_OWN" | "DOES_NOT_APPLY" | "UNDERSTAND_RISK" | "VERIFY_LATER" | "OTHER";

export interface PlanningDependencyFinding {
  id: string;
  status: DependencyStatus;
  userDismissReason: DismissReason | null;
  rule: {
    dependencyTitle: string;
    dependencyCategory: string;
    dependencyType: string;
    requirementLevel: string;
    conditionText: string | null;
    reason: string;
    confidence: number;
  };
}

export interface PlanningWarningFinding {
  id: string;
  status: WarningStatus;
  userDismissReason: DismissReason | null;
  rule: {
    warningType: string;
    severity: "INFO" | "CAUTION" | "WARNING" | "CRITICAL";
    title: string;
    message: string;
    whatToCheck: string;
    confidence: number;
  };
}

export interface ItemPlanningFindings {
  itemId: string;
  category: string | null;
  dependencies: PlanningDependencyFinding[];
  warnings: PlanningWarningFinding[];
}

const reasonLabels: Record<DismissReason, string> = {
  ALREADY_OWN: "Already own",
  DOES_NOT_APPLY: "Does not apply",
  UNDERSTAND_RISK: "Understand risk",
  VERIFY_LATER: "Verify later",
  OTHER: "Other",
};

const dependencyStatusStyles: Record<DependencyStatus, string> = {
  MISSING: "border-[#F4B740]/35 bg-[#2a2112] text-[#ffd77a]",
  ADDED_TO_BUILD: "border-[#35D3FF]/35 bg-[#10233a] text-[#8de8ff]",
  SATISFIED: "border-[#32D583]/35 bg-[#10281d] text-[#a7f3c8]",
  DISMISSED: "border-[#263241] bg-[#0B0F14] text-[#9BA8B5]",
};

const severityStyles: Record<PlanningWarningFinding["rule"]["severity"], string> = {
  INFO: "border-[#35D3FF]/35 bg-[#10233a] text-[#8de8ff]",
  CAUTION: "border-[#F4B740]/35 bg-[#2a2112] text-[#ffd77a]",
  WARNING: "border-[#F4B740]/45 bg-[#2a2112] text-[#ffd77a]",
  CRITICAL: "border-[#FF4D4F]/45 bg-[#35171b] text-[#ffb3b4]",
};

const warningStatusStyles: Record<WarningStatus, string> = {
  ACTIVE: "text-[#F4F7FA]",
  ACKNOWLEDGED: "text-[#9BA8B5]",
  DISMISSED: "text-[#66717F]",
  RESOLVED: "text-[#66717F]",
};

function label(value: string) {
  return value.toLowerCase().replaceAll("_", " ");
}

async function patchJson(url: string, body: unknown) {
  const response = await fetch(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || "Update failed.");
  }
  return response.json();
}

export function BuildItemPlanningFindings({
  buildId,
  findings,
  onChanged,
}: {
  buildId: string;
  findings?: ItemPlanningFindings | null;
  onChanged: (reloadTimeline?: boolean) => void;
}) {
  const [dependencyReason, setDependencyReason] = useState<DismissReason>("VERIFY_LATER");
  const [warningReason, setWarningReason] = useState<DismissReason>("UNDERSTAND_RISK");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!findings || (findings.dependencies.length === 0 && findings.warnings.length === 0)) return null;

  const activeDependencies = findings.dependencies.filter((finding) => finding.status !== "DISMISSED");
  const visibleWarnings = findings.warnings.filter((finding) => finding.status !== "RESOLVED");
  const fitmentNotice = visibleWarnings.find((finding) => finding.rule.warningType === "FITMENT_UNKNOWN");

  async function markDependency(findingId: string, status: DependencyStatus, reason?: DismissReason) {
    setBusyId(findingId);
    setError(null);
    try {
      await patchJson(`/api/builds/${buildId}/planning-findings/dependencies/${findingId}`, {
        status,
        userDismissReason: reason ?? null,
      });
      window.dispatchEvent(new CustomEvent("tunr:budget-updated"));
      onChanged();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not update dependency.");
    } finally {
      setBusyId(null);
    }
  }

  async function addDependency(findingId: string) {
    setBusyId(findingId);
    setError(null);
    try {
      const response = await fetch(`/api/builds/${buildId}/planning-findings/dependencies/${findingId}/add`, { method: "POST" });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Could not add dependency.");
      }
      window.dispatchEvent(new CustomEvent("tunr:budget-updated"));
      onChanged(true);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not add dependency.");
    } finally {
      setBusyId(null);
    }
  }

  async function markWarning(warningId: string, status: WarningStatus, reason?: DismissReason) {
    setBusyId(warningId);
    setError(null);
    try {
      await patchJson(`/api/builds/${buildId}/planning-findings/warnings/${warningId}`, {
        status,
        userDismissReason: reason ?? null,
      });
      onChanged();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not update warning.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mt-3 rounded-md border border-[#263241] bg-[#0B0F14] p-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#66717F]">Dependency Engine</p>
          <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">
            Generic category logic for {findings.category ?? "this item"}. This is planning guidance, not exact fitment confirmation.
          </p>
        </div>
        <ShieldQuestion className="h-4 w-4 text-[#35D3FF]" aria-hidden="true" />
      </div>

      {fitmentNotice ? (
        <div className="mt-3 rounded-md border border-[#788394]/35 bg-[#111821] p-3 text-xs leading-5 text-[#c4ccd6]">
          <div className="flex items-start gap-2">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#788394]" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[#F4F7FA]">Unknown Fitment Notice</p>
              <p className="mt-1">{fitmentNotice.rule.message}</p>
              <p className="mt-1 text-[#9BA8B5]">{fitmentNotice.rule.whatToCheck}</p>
            </div>
          </div>
        </div>
      ) : null}

      {activeDependencies.length ? (
        <div className="mt-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#66717F]">What Else You May Need</p>
          <div className="mt-2 space-y-2">
            {activeDependencies.map((finding) => (
              <div key={finding.id} className="rounded-md border border-[#263241] bg-[#111821] p-3">
                <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#F4F7FA]">{finding.rule.dependencyTitle}</p>
                      <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${dependencyStatusStyles[finding.status]}`}>
                        {label(finding.status)}
                      </span>
                      <span className="rounded-full border border-[#263241] bg-[#0B0F14] px-2 py-0.5 text-[11px] text-[#c4ccd6]">
                        {label(finding.rule.dependencyType)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">{finding.rule.reason}</p>
                    {finding.rule.conditionText ? <p className="mt-1 text-xs leading-5 text-[#ffd77a]">Conditional: {finding.rule.conditionText}</p> : null}
                  </div>
                  {finding.status === "MISSING" ? (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyId === finding.id}
                        onClick={() => void addDependency(finding.id)}
                        className="inline-flex min-h-8 items-center gap-1 rounded-md bg-[#2F8CFF] px-2 text-xs font-semibold text-white disabled:opacity-60"
                      >
                        <Plus className="h-3 w-3" />
                        Add
                      </button>
                      <button
                        type="button"
                        disabled={busyId === finding.id}
                        onClick={() => void markDependency(finding.id, "SATISFIED")}
                        className="inline-flex min-h-8 items-center gap-1 rounded-md border border-[#32D583]/35 bg-[#10281d] px-2 text-xs font-semibold text-[#a7f3c8] disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Satisfied
                      </button>
                    </div>
                  ) : null}
                </div>
                {finding.status === "MISSING" ? (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <select value={dependencyReason} onChange={(event) => setDependencyReason(event.target.value as DismissReason)} className="h-8 rounded-md border border-[#263241] bg-[#0B0F14] px-2 text-xs text-[#F4F7FA]">
                      {Object.entries(reasonLabels).map(([value, reasonLabel]) => (
                        <option key={value} value={value}>{reasonLabel}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={busyId === finding.id}
                      onClick={() => void markDependency(finding.id, "DISMISSED", dependencyReason)}
                      className="min-h-8 rounded-md border border-[#263241] bg-[#0B0F14] px-2 text-xs font-semibold text-[#c4ccd6] disabled:opacity-60"
                    >
                      Dismiss
                    </button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {visibleWarnings.length ? (
        <div className="mt-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#66717F]">Before You Buy Warnings</p>
          <div className="mt-2 space-y-2">
            {visibleWarnings.map((warning) => (
              <div key={warning.id} className="rounded-md border border-[#263241] bg-[#111821] p-3">
                <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${severityStyles[warning.rule.severity]}`}>
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        {label(warning.rule.severity)}
                      </span>
                      <span className={`text-[11px] font-semibold ${warningStatusStyles[warning.status]}`}>{label(warning.status)}</span>
                    </div>
                    <p className="mt-2 text-sm font-semibold text-[#F4F7FA]">{warning.rule.title}</p>
                    <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">{warning.rule.message}</p>
                    <p className="mt-1 text-xs leading-5 text-[#c4ccd6]">Check: {warning.rule.whatToCheck}</p>
                  </div>
                  {warning.status === "ACTIVE" ? (
                    <button
                      type="button"
                      disabled={busyId === warning.id}
                      onClick={() => void markWarning(warning.id, "ACKNOWLEDGED")}
                      className="min-h-8 rounded-md border border-[#263241] bg-[#0B0F14] px-2 text-xs font-semibold text-[#F4F7FA] disabled:opacity-60"
                    >
                      Acknowledge
                    </button>
                  ) : null}
                </div>
                {warning.status !== "DISMISSED" ? (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <select value={warningReason} onChange={(event) => setWarningReason(event.target.value as DismissReason)} className="h-8 rounded-md border border-[#263241] bg-[#0B0F14] px-2 text-xs text-[#F4F7FA]">
                      {Object.entries(reasonLabels).map(([value, reasonLabel]) => (
                        <option key={value} value={value}>{reasonLabel}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={busyId === warning.id}
                      onClick={() => void markWarning(warning.id, "DISMISSED", warningReason)}
                      className="min-h-8 rounded-md border border-[#263241] bg-[#0B0F14] px-2 text-xs font-semibold text-[#c4ccd6] disabled:opacity-60"
                    >
                      Dismiss
                    </button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {error ? <p className="mt-3 rounded-md border border-[#FF4D4F]/40 bg-[#35171b] p-2 text-xs text-[#ffb3b4]">{error}</p> : null}
    </div>
  );
}
