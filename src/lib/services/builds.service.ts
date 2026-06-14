import { z } from "zod";
import { parts as mockParts } from "@/data/mock/parts";
import { vehicles as mockVehicles } from "@/data/mock/vehicles";
import {
  archiveBuild as archiveBuildRecord,
  createBuild as createBuildRecord,
  createBuildVersion as createBuildVersionRecord,
  duplicateBuild as duplicateBuildRecord,
  getBuild as getBuildRecord,
  listBuilds as listBuildRecords,
  updateBuild as updateBuildRecord,
  type SavedBuildDto,
} from "@/lib/db/repositories/builds.repository";
import { evaluateCompatibility } from "@/lib/compatibilityEngine";
import type { BuildGoal, Part, Vehicle } from "@/types/domain";

export const savedBuildPartSchema = z.object({
  partId: z.string().nullable().optional(),
  partSnapshot: z.custom<Part>().optional(),
  quantity: z.number().int().positive().max(99).optional(),
  installStatus: z.enum(["PLANNED", "ORDERED", "INSTALLED", "ISSUE", "REMOVED"]).optional(),
  notes: z.string().max(2000).nullable().optional(),
});

export const savedBuildInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().max(2000).nullable().optional(),
  vehicleId: z.string().nullable().optional(),
  vehicleSnapshot: z.custom<Vehicle>().nullable().optional(),
  buildGoal: z.string().min(1).max(80),
  recipeTemplateId: z.string().nullable().optional(),
  status: z.enum(["DRAFT", "ACTIVE", "NEEDS_REVIEW", "HAS_WARNINGS", "READY", "ARCHIVED", "COMPLETED"]).optional(),
  selectedPartIds: z.array(z.string()).optional(),
  parts: z.array(savedBuildPartSchema).optional(),
  changeSummary: z.string().max(500).optional(),
});

export type SavedBuildInputPayload = z.infer<typeof savedBuildInputSchema>;

function catalogPart(id?: string | null) {
  return id ? mockParts.find((part) => part.id === id) : undefined;
}

function catalogVehicle(id?: string | null) {
  return id ? mockVehicles.find((vehicle) => vehicle.id === id) : undefined;
}

export function prepareSavedBuildInput(payload: SavedBuildInputPayload, ownerId: string, recipeTemplateId = payload.recipeTemplateId ?? null) {
  const vehicle = payload.vehicleSnapshot ?? catalogVehicle(payload.vehicleId) ?? mockVehicles[0];
  const explicitParts = (payload.parts ?? [])
    .map((entry) => {
      const part = catalogPart(entry.partId) ?? entry.partSnapshot;
      return part
        ? {
            part,
            quantity: entry.quantity ?? 1,
            installStatus: entry.installStatus ?? "PLANNED",
            notes: entry.notes ?? null,
          }
        : null;
    })
    .filter((entry): entry is { part: Part; quantity: number; installStatus: "PLANNED" | "ORDERED" | "INSTALLED" | "ISSUE" | "REMOVED"; notes: string | null } => Boolean(entry));

  const idsFromPayload = payload.selectedPartIds ?? [];
  const idParts = idsFromPayload
    .filter((id) => !explicitParts.some((entry) => entry.part.id === id))
    .map(catalogPart)
    .filter((part): part is Part => Boolean(part))
    .map((part) => ({ part, quantity: 1, installStatus: "PLANNED" as const, notes: null }));

  const selected = [...explicitParts, ...idParts];
  const selectedParts = selected.map((entry) => entry.part);
  const compatibilityResult = evaluateCompatibility(vehicle, selectedParts);

  return {
    ownerId,
    name: payload.name,
    description: payload.description ?? null,
    vehicleId: vehicle.id,
    vehicleSnapshot: vehicle,
    buildGoal: payload.buildGoal as BuildGoal,
    recipeTemplateId,
    status: payload.status ?? "DRAFT",
    compatibilityResult,
    sourceSummary: compatibilityResult.verificationSummary,
    parts: selected.map((entry) => ({
      partId: entry.part.id,
      partSnapshot: entry.part,
      category: entry.part.category,
      quantity: entry.quantity,
      installStatus: entry.installStatus,
      compatibilityStatus: entry.part.compatibilityStatus,
      confidenceScore: entry.part.confidenceScore,
      notes: entry.notes,
    })),
  };
}

export async function listBuilds(ownerId: string) {
  return listBuildRecords(ownerId);
}

export async function getBuild(id: string, ownerId?: string): Promise<SavedBuildDto | null> {
  const build = await getBuildRecord(id);
  if (ownerId && build?.ownerId !== ownerId) return null;
  return build;
}

export async function createBuild(payload: SavedBuildInputPayload, ownerId: string) {
  const input = prepareSavedBuildInput(payload, ownerId);
  return createBuildRecord(input);
}

export async function updateBuild(id: string, payload: SavedBuildInputPayload, ownerId: string) {
  const existing = await getBuild(id, ownerId);
  if (!existing) return null;
  const recipeTemplateId = payload.recipeTemplateId === undefined ? existing.recipeTemplate?.id ?? null : payload.recipeTemplateId;
  const input = prepareSavedBuildInput(payload, ownerId, recipeTemplateId);
  return updateBuildRecord(id, input, payload.changeSummary ?? "Manual save");
}

export async function duplicateBuild(id: string, ownerId: string) {
  const existing = await getBuild(id, ownerId);
  if (!existing) return null;
  return duplicateBuildRecord(id, ownerId);
}

export async function archiveBuild(id: string, ownerId: string) {
  const existing = await getBuild(id, ownerId);
  if (!existing) return { ok: false };
  return archiveBuildRecord(id);
}

export async function createBuildVersion(id: string, changeSummary?: string | null) {
  return createBuildVersionRecord(id, changeSummary ?? "Manual version");
}
