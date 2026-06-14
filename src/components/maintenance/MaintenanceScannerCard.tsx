"use client";

import { AlertTriangle, ClipboardCheck, History, Save, ShieldAlert, Stethoscope, Wrench } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { PremiumButton } from "@/components/PremiumButton";
import {
  evaluateMaintenanceReadiness,
  maintenanceStatusLabel,
  type MaintenanceReadinessStatus,
  type MaintenanceScanAnswers,
  type MaintenanceScanEvaluation,
  type MaintenanceServiceStatus,
  type TireCondition,
} from "@/lib/maintenance/maintenanceScanner";

export interface MaintenanceScanDto extends MaintenanceScanAnswers {
  id: string;
  buildId: string;
  resultStatus: MaintenanceReadinessStatus;
  summary: string;
  keyIssues: string[];
  recommendedNextSteps: string[];
  answeredQuestionCount: number;
  skippedQuestionCount: number;
  createdAt: string;
  updatedAt: string;
}

type SaveState = "idle" | "loading" | "saving" | "saved" | "error";

const defaultAnswers: MaintenanceScanAnswers = {
  hasCheckEngineLight: null,
  hasOverheating: null,
  hasOilLeak: null,
  hasCoolantLeak: null,
  hasRoughIdle: null,
  hasMisfire: null,
  hasBrakeIssue: null,
  hasSuspensionNoise: null,
  hasTransmissionIssue: null,
  tireCondition: "UNSURE",
  lastOilChangeStatus: "UNKNOWN",
  lastBrakeServiceStatus: "UNKNOWN",
  lastCoolantServiceStatus: "UNKNOWN",
  hasRustConcern: null,
  hasElectricalIssue: null,
};

const booleanQuestions: Array<{ key: keyof MaintenanceScanAnswers; label: string; hint?: string }> = [
  { key: "hasCheckEngineLight", label: "Is there a check engine light?", hint: "Warning lights should be understood before upgrades." },
  { key: "hasOverheating", label: "Is the vehicle overheating?" },
  { key: "hasOilLeak", label: "Are there oil leaks?" },
  { key: "hasCoolantLeak", label: "Are there coolant leaks?" },
  { key: "hasRoughIdle", label: "Is there a rough idle?" },
  { key: "hasMisfire", label: "Are there misfires?" },
  { key: "hasBrakeIssue", label: "Are there brake issues?", hint: "Brake concerns are safety-critical." },
  { key: "hasSuspensionNoise", label: "Are there suspension clunks or noises?" },
  { key: "hasTransmissionIssue", label: "Are there transmission issues?" },
  { key: "hasRustConcern", label: "Any rust concerns?" },
  { key: "hasElectricalIssue", label: "Any known electrical problems?" },
];

const statusStyles: Record<MaintenanceReadinessStatus, string> = {
  READY_TO_MOD: "border-[#32D583]/35 bg-[#10281d] text-[#a7f3c8]",
  MAINTENANCE_FIRST: "border-[#F4B740]/35 bg-[#2a2112] text-[#ffd77a]",
  SAFETY_FIRST: "border-[#FF4D4F]/45 bg-[#35171b] text-[#ffb6b7]",
  DIAGNOSE_FIRST: "border-[#F4B740]/45 bg-[#2a2112] text-[#ffd77a]",
  UNKNOWN_NOT_ENOUGH_INFO: "border-[#788394]/45 bg-[#1d242d] text-[#c4ccd6]",
};

function BoolQuestion({ question, value, onChange }: { question: (typeof booleanQuestions)[number]; value: boolean | null | undefined; onChange: (value: boolean | null) => void }) {
  const options = [
    { label: "No", value: false },
    { label: "Yes", value: true },
    { label: "Not sure", value: null },
  ];

  return (
    <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
      <p className="text-sm font-medium text-[#F4F7FA]">{question.label}</p>
      {question.hint ? <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">{question.hint}</p> : null}
      <div className="mt-3 grid grid-cols-3 gap-2">
        {options.map((option) => (
          <button
            key={option.label}
            type="button"
            onClick={() => onChange(option.value)}
            className={`min-h-9 rounded-md border px-2 text-xs font-semibold ${value === option.value ? "border-[#2F8CFF] bg-[#10233a] text-[#F4F7FA]" : "border-[#263241] bg-[#111821] text-[#9BA8B5]"}`}
            aria-pressed={value === option.value}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function ResultPreview({ result }: { result: MaintenanceScanEvaluation | MaintenanceScanDto }) {
  return (
    <div className={`rounded-md border p-3 ${statusStyles[result.resultStatus]}`}>
      <div className="flex items-start gap-3">
        {result.resultStatus === "SAFETY_FIRST" ? <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" /> : result.resultStatus === "READY_TO_MOD" ? <ClipboardCheck className="mt-0.5 h-5 w-5 shrink-0" /> : <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />}
        <div className="min-w-0">
          <p className="text-sm font-semibold">{maintenanceStatusLabel(result.resultStatus)}</p>
          <p className="mt-1 text-xs leading-5">{result.summary}</p>
        </div>
      </div>
      {result.keyIssues.length ? (
        <div className="mt-3">
          <p className="text-xs font-semibold">Key issues found</p>
          <ul className="mt-1 space-y-1 text-xs leading-5">
            {result.keyIssues.map((issue) => (
              <li key={issue}>- {issue}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="mt-3">
        <p className="text-xs font-semibold">Recommended next steps</p>
        <ul className="mt-1 space-y-1 text-xs leading-5">
          {result.recommendedNextSteps.map((step) => (
            <li key={step}>- {step}</li>
          ))}
        </ul>
      </div>
      <p className="mt-3 border-t border-current/20 pt-2 text-xs leading-5">
        This scanner is planning assistance only. It is not a mechanic inspection, diagnosis, fitment confirmation, or safety certification.
      </p>
    </div>
  );
}

export function MaintenanceScannerCard({ buildId, initialScans = [] }: { buildId?: string | null; initialScans?: MaintenanceScanDto[] }) {
  const [answers, setAnswers] = useState<MaintenanceScanAnswers>(defaultAnswers);
  const [scans, setScans] = useState<MaintenanceScanDto[]>(initialScans);
  const [preview, setPreview] = useState<MaintenanceScanEvaluation | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [error, setError] = useState<string | null>(null);
  const latestScan = scans[0] ?? null;

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      if (new URLSearchParams(window.location.search).get("maintenance") === "1") setIsOpen(true);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (!buildId) return;
    let cancelled = false;
    const timeout = window.setTimeout(() => {
      setSaveState("loading");
      fetch(`/api/builds/${buildId}/maintenance-scans`, { cache: "no-store" })
        .then((response) => {
          if (!response.ok) throw new Error("Could not load maintenance scans.");
          return response.json();
        })
        .then((data) => {
          if (!cancelled) {
            setScans(data.scans ?? []);
            setSaveState("idle");
          }
        })
        .catch((loadError) => {
          if (!cancelled) {
            setError(loadError instanceof Error ? loadError.message : "Could not load maintenance scans.");
            setSaveState("error");
          }
        });
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [buildId]);

  const resultCopy = useMemo(() => {
    if (!latestScan) return "No maintenance scan saved yet.";
    return `${maintenanceStatusLabel(latestScan.resultStatus)} - saved ${new Date(latestScan.createdAt).toLocaleDateString()}`;
  }, [latestScan]);

  function updateAnswer<K extends keyof MaintenanceScanAnswers>(key: K, value: MaintenanceScanAnswers[K]) {
    setAnswers((current) => ({ ...current, [key]: value }));
    setPreview(null);
  }

  function reviewAnswers() {
    setPreview(evaluateMaintenanceReadiness(answers));
  }

  async function saveScan() {
    if (!buildId) return;
    setSaveState("saving");
    setError(null);
    try {
      const response = await fetch(`/api/builds/${buildId}/maintenance-scans`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(answers),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save maintenance scan.");
      setScans((current) => [data.scan, ...current]);
      setPreview(null);
      setAnswers(defaultAnswers);
      setSaveState("saved");
      setIsOpen(false);
      window.dispatchEvent(new CustomEvent("tunr:maintenance-updated"));
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save maintenance scan.");
      setSaveState("error");
    }
  }

  return (
    <section className="rounded-lg border border-[#263241] bg-[#111821] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66717F]">Maintenance Scanner</p>
          <h2 className="mt-1 text-sm font-semibold text-[#F4F7FA]">Mod-readiness check</h2>
          <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">{resultCopy}</p>
        </div>
        <Stethoscope className="h-5 w-5 text-[#35D3FF]" aria-hidden="true" />
      </div>

      {latestScan ? (
        <div className={`mt-4 rounded-md border px-3 py-2 text-xs font-semibold ${statusStyles[latestScan.resultStatus]}`}>
          {maintenanceStatusLabel(latestScan.resultStatus)}
        </div>
      ) : (
        <p className="mt-4 rounded-md border border-[#263241] bg-[#0B0F14] p-3 text-xs leading-5 text-[#9BA8B5]">
          Save the build first, then run a quick health scan before adding performance parts.
        </p>
      )}

      {error ? <p className="mt-3 rounded-md border border-[#FF4D4F]/40 bg-[#35171b] p-2 text-xs text-[#ffb3b4]">{error}</p> : null}

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button type="button" onClick={() => setIsOpen((value) => !value)} disabled={!buildId} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-[#2F8CFF]/45 bg-[#10233a] px-3 text-sm font-semibold text-[#d6ebff] disabled:cursor-not-allowed disabled:opacity-55">
          <Wrench className="h-4 w-4" />
          Run new scan
        </button>
        <button type="button" onClick={() => setShowHistory((value) => !value)} disabled={scans.length === 0} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm font-semibold text-[#F4F7FA] disabled:cursor-not-allowed disabled:opacity-55">
          <History className="h-4 w-4" />
          Previous scans
        </button>
      </div>

      {isOpen ? (
        <div className="mt-4 space-y-4">
          <div className="rounded-md border border-[#F4B740]/35 bg-[#2a2112] p-3 text-xs leading-5 text-[#ffd77a]">
            Answer honestly from what you know. TUNR is not diagnosing the vehicle and will not block the build, but it will warn you when maintenance or safety should come first.
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {booleanQuestions.map((question) => (
              <BoolQuestion key={question.key} question={question} value={answers[question.key] as boolean | null | undefined} onChange={(value) => updateAnswer(question.key, value as never)} />
            ))}
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <label className="block rounded-md border border-[#263241] bg-[#0B0F14] p-3">
              <span className="text-sm font-medium text-[#F4F7FA]">Tire condition</span>
              <select value={answers.tireCondition} onChange={(event) => updateAnswer("tireCondition", event.target.value as TireCondition)} className="mt-3 h-10 w-full rounded-md border border-[#263241] bg-[#111821] px-3 text-sm text-[#F4F7FA]">
                <option value="GOOD">Good</option>
                <option value="WORN">Worn</option>
                <option value="BAD">Bad / unsafe</option>
                <option value="UNSURE">Not sure</option>
              </select>
            </label>
            {[
              ["lastOilChangeStatus", "Last oil change"],
              ["lastBrakeServiceStatus", "Last brake service"],
              ["lastCoolantServiceStatus", "Last coolant service"],
            ].map(([key, label]) => (
              <label key={key} className="block rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                <span className="text-sm font-medium text-[#F4F7FA]">{label}</span>
                <select value={answers[key as keyof MaintenanceScanAnswers] as string} onChange={(event) => updateAnswer(key as keyof MaintenanceScanAnswers, event.target.value as MaintenanceServiceStatus as never)} className="mt-3 h-10 w-full rounded-md border border-[#263241] bg-[#111821] px-3 text-sm text-[#F4F7FA]">
                  <option value="CURRENT">Current</option>
                  <option value="DUE_SOON">Due soon</option>
                  <option value="OVERDUE">Overdue</option>
                  <option value="UNKNOWN">Not sure</option>
                </select>
              </label>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <PremiumButton type="button" variant="secondary" onClick={reviewAnswers}>
              Review readiness
            </PremiumButton>
            <PremiumButton type="button" onClick={saveScan} disabled={!preview || saveState === "saving"}>
              <Save className="h-4 w-4" />
              {saveState === "saving" ? "Saving" : "Save scan to build"}
            </PremiumButton>
          </div>

          {preview ? <ResultPreview result={preview} /> : null}
        </div>
      ) : null}

      {showHistory ? (
        <div className="mt-4 space-y-3">
          {scans.map((scan) => (
            <ResultPreview key={scan.id} result={scan} />
          ))}
        </div>
      ) : null}
    </section>
  );
}
