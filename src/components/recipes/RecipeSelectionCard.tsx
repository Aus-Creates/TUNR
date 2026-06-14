"use client";

import { Route } from "lucide-react";
import { buildRecipeTemplates } from "@/data/buildRecipeTemplates";
import { formatCurrency } from "@/lib/utils/format";

export function RecipeSelectionCard({ selectedRecipeId, onSelect }: { selectedRecipeId: string | null; onSelect: (id: string | null) => void }) {
  const selected = buildRecipeTemplates.find((recipe) => recipe.id === selectedRecipeId) ?? null;

  return (
    <section className="rounded-lg border border-[#263241] bg-[#111821] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66717F]">Build Recipe Mode</p>
          <h2 className="mt-1 text-sm font-semibold text-[#F4F7FA]">Start path</h2>
          <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">Choose a generic build path or start from scratch. Recipes use categories and tasks, not exact fitment.</p>
        </div>
        <Route className="h-5 w-5 text-[#35D3FF]" aria-hidden="true" />
      </div>

      <label className="mt-4 block">
        <span className="mb-1.5 block text-xs font-medium text-[#9BA8B5]">Recipe</span>
        <select value={selectedRecipeId ?? "scratch"} onChange={(event) => onSelect(event.target.value === "scratch" ? null : event.target.value)} className="h-11 w-full rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm text-[#F4F7FA]">
          <option value="scratch">Start from scratch</option>
          {buildRecipeTemplates.map((recipe) => (
            <option key={recipe.id} value={recipe.id}>{recipe.name}</option>
          ))}
        </select>
      </label>

      {selected ? (
        <div className="mt-3 rounded-md border border-[#263241] bg-[#0B0F14] p-3">
          <p className="text-sm font-semibold text-[#F4F7FA]">{selected.name}</p>
          <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">{selected.description}</p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-md border border-[#263241] bg-[#111821] p-2">
              <p className="text-[#66717F]">Difficulty</p>
              <p className="mt-1 font-semibold text-[#F4F7FA]">{selected.difficulty}</p>
            </div>
            <div className="rounded-md border border-[#263241] bg-[#111821] p-2">
              <p className="text-[#66717F]">Budget range</p>
              <p className="mt-1 font-semibold text-[#F4F7FA]">{formatCurrency(selected.estimatedBudgetMin)}-{formatCurrency(selected.estimatedBudgetMax)}</p>
            </div>
          </div>
          <p className="mt-3 text-xs leading-5 text-[#F4B740]">This creates an editable checklist after saving. It does not guarantee compatibility or recommend exact parts.</p>
        </div>
      ) : (
        <p className="mt-3 rounded-md border border-[#263241] bg-[#0B0F14] p-3 text-xs leading-5 text-[#9BA8B5]">
          Scratch builds stay flexible. You can still add custom timeline items after saving.
        </p>
      )}
    </section>
  );
}
