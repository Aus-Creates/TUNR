"use client";

import { create } from "zustand";
import { parts } from "@/data/mock/parts";
import { defaultVehicle, vehicles } from "@/data/mock/vehicles";
import type { BuildGoal, Part, Vehicle } from "@/types/domain";

interface SavedBuildHydration {
  id: string;
  name: string;
  description?: string | null;
  vehicle?: Vehicle | null;
  buildGoal: BuildGoal | string;
  recipeTemplate?: { id: string } | null;
  parts: Array<{ partId?: string | null; partSnapshot?: Part }>;
}

interface BuildState {
  currentBuildId: string | null;
  name: string;
  description: string;
  vehicle: Vehicle;
  goal: BuildGoal;
  recipeTemplateId: string | null;
  selectedPartIds: string[];
  missingPartSnapshots: Part[];
  isDirty: boolean;
  setBuildMeta: (input: { name?: string; description?: string }) => void;
  setVehicle: (id: string) => void;
  setGoal: (goal: BuildGoal) => void;
  setRecipeTemplate: (id: string | null) => void;
  addPart: (id: string) => void;
  removePart: (id: string) => void;
  markSaved: (id?: string, name?: string) => void;
  resetDemo: () => void;
  newBuild: () => void;
  hydrateFromSavedBuild: (build: SavedBuildHydration) => void;
  selectedParts: () => Part[];
}

const demo = ["part-ls-53", "part-4l80e"];
const defaultName = "Untitled C10 LS Swap Plan";

export const useBuildStore = create<BuildState>((set, get) => ({
  currentBuildId: null,
  name: defaultName,
  description: "",
  vehicle: defaultVehicle,
  goal: "Engine swap",
  recipeTemplateId: null,
  selectedPartIds: demo,
  missingPartSnapshots: [],
  isDirty: true,
  setBuildMeta: (input) => set({ ...input, isDirty: true }),
  setVehicle: (id) => set({ vehicle: vehicles.find((v) => v.id === id) || defaultVehicle, isDirty: true }),
  setGoal: (goal) => set({ goal, isDirty: true }),
  setRecipeTemplate: (id) => set({ recipeTemplateId: id, isDirty: true }),
  addPart: (id) =>
    set((state) => ({
      selectedPartIds: state.selectedPartIds.includes(id) ? state.selectedPartIds : [...state.selectedPartIds, id],
      isDirty: true,
    })),
  removePart: (id) =>
    set((state) => ({
      selectedPartIds: state.selectedPartIds.filter((partId) => partId !== id),
      missingPartSnapshots: state.missingPartSnapshots.filter((part) => part.id !== id),
      isDirty: true,
    })),
  markSaved: (id, name) => set((state) => ({ currentBuildId: id ?? state.currentBuildId, name: name ?? state.name, isDirty: false })),
  resetDemo: () =>
    set({
      currentBuildId: null,
      name: defaultName,
      description: "",
      vehicle: defaultVehicle,
      goal: "Engine swap",
      recipeTemplateId: null,
      selectedPartIds: demo,
      missingPartSnapshots: [],
      isDirty: true,
    }),
  newBuild: () =>
    set({
      currentBuildId: null,
      name: "New build plan",
      description: "",
      vehicle: defaultVehicle,
      goal: "Engine swap",
      recipeTemplateId: null,
      selectedPartIds: [],
      missingPartSnapshots: [],
      isDirty: true,
    }),
  hydrateFromSavedBuild: (build) => {
    const savedParts = build.parts
      .map((entry) => parts.find((part) => part.id === entry.partId) ?? entry.partSnapshot)
      .filter((part): part is Part => Boolean(part));
    const missingPartSnapshots = savedParts.filter((part) => !parts.some((catalogPart) => catalogPart.id === part.id));
    set({
      currentBuildId: build.id,
      name: build.name,
      description: build.description ?? "",
      vehicle: build.vehicle ?? defaultVehicle,
      goal: build.buildGoal as BuildGoal,
      recipeTemplateId: build.recipeTemplate?.id ?? null,
      selectedPartIds: savedParts.map((part) => part.id),
      missingPartSnapshots,
      isDirty: false,
    });
  },
  selectedParts: () => {
    const state = get();
    const catalogParts = parts.filter((part) => state.selectedPartIds.includes(part.id));
    const missing = state.missingPartSnapshots.filter((part) => state.selectedPartIds.includes(part.id));
    return [...catalogParts, ...missing];
  },
}));
