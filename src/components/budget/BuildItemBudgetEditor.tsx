"use client";

import { CircleDollarSign, Save } from "lucide-react";
import { useState } from "react";
import { formatCurrency } from "@/lib/utils/format";

type BudgetCostStatus = "ESTIMATED" | "PURCHASED" | "INSTALLED" | "SKIPPED";

interface ItemBudget {
  id: string;
  estimatedPartCost: number | null;
  actualPartCost: number | null;
  costStatus: BudgetCostStatus;
  notes: string | null;
}

export function BuildItemBudgetEditor({
  buildId,
  itemId,
  budget,
  recipeCostMin,
  recipeCostMax,
  onUpdated,
}: {
  buildId: string;
  itemId: string;
  budget: ItemBudget | null;
  recipeCostMin: number | null;
  recipeCostMax: number | null;
  onUpdated: (budget: ItemBudget) => void;
}) {
  const [estimatedCost, setEstimatedCost] = useState(budget?.estimatedPartCost?.toString() ?? "");
  const [actualCost, setActualCost] = useState(budget?.actualPartCost?.toString() ?? "");
  const [costStatus, setCostStatus] = useState<BudgetCostStatus>(budget?.costStatus ?? "ESTIMATED");
  const [notes, setNotes] = useState(budget?.notes ?? "");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  function parseCost(value: string) {
    if (!value.trim()) return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? Math.max(0, Math.round(parsed)) : null;
  }

  async function saveBudget() {
    setSaveState("saving");
    try {
      const response = await fetch(`/api/builds/${buildId}/timeline/${itemId}/budget`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          estimatedPartCost: parseCost(estimatedCost),
          actualPartCost: parseCost(actualCost),
          costStatus,
          notes: notes.trim() || null,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Budget update failed.");
      onUpdated(data.budget);
      window.dispatchEvent(new CustomEvent("tunr:budget-updated"));
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  }

  const hasRecipeGuide = recipeCostMin !== null || recipeCostMax !== null;

  return (
    <div className="mt-3 border-t border-[#263241] pt-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#66717F]">
            <CircleDollarSign className="h-4 w-4 text-[#35D3FF]" aria-hidden="true" />
            Item budget
          </p>
          {hasRecipeGuide ? (
            <p className="mt-1 text-xs text-[#9BA8B5]">
              Generic recipe reference: {formatCurrency(recipeCostMin ?? 0)}-{formatCurrency(recipeCostMax ?? recipeCostMin ?? 0)}. Enter your own expected price.
            </p>
          ) : (
            <p className="mt-1 text-xs text-[#9BA8B5]">Enter your own expected or paid cost. TUNR does not fetch live pricing.</p>
          )}
        </div>
        <span className={`text-xs font-semibold ${saveState === "error" ? "text-[#FF4D4F]" : saveState === "saved" ? "text-[#32D583]" : "text-[#66717F]"}`}>
          {saveState === "saving" ? "Saving" : saveState === "saved" ? "Saved" : saveState === "error" ? "Save failed" : ""}
        </span>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <label className="text-xs font-medium text-[#9BA8B5]">
          Estimated part cost
          <input
            type="number"
            min="0"
            step="1"
            value={estimatedCost}
            onChange={(event) => {
              setEstimatedCost(event.target.value);
              setSaveState("idle");
            }}
            placeholder="0"
            className="mt-1 h-10 w-full rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm text-[#F4F7FA]"
          />
        </label>
        <label className="text-xs font-medium text-[#9BA8B5]">
          Actual paid cost
          <input
            type="number"
            min="0"
            step="1"
            value={actualCost}
            onChange={(event) => {
              setActualCost(event.target.value);
              setSaveState("idle");
            }}
            placeholder="Optional"
            className="mt-1 h-10 w-full rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm text-[#F4F7FA]"
          />
        </label>
        <label className="text-xs font-medium text-[#9BA8B5]">
          Cost status
          <select
            value={costStatus}
            onChange={(event) => {
              setCostStatus(event.target.value as BudgetCostStatus);
              setSaveState("idle");
            }}
            className="mt-1 h-10 w-full rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm text-[#F4F7FA]"
          >
            <option value="ESTIMATED">Estimated</option>
            <option value="PURCHASED">Purchased</option>
            <option value="INSTALLED">Installed</option>
            <option value="SKIPPED">Skipped</option>
          </select>
        </label>
      </div>

      <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_auto]">
        <input
          value={notes}
          onChange={(event) => {
            setNotes(event.target.value);
            setSaveState("idle");
          }}
          placeholder="Optional cost notes"
          className="h-10 rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm text-[#F4F7FA] placeholder:text-[#66717F]"
        />
        <button
          type="button"
          onClick={() => void saveBudget()}
          disabled={saveState === "saving"}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-[#2F8CFF]/50 bg-[#10233a] px-3 text-sm font-semibold text-[#9fd0ff] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          Save cost
        </button>
      </div>
    </div>
  );
}
