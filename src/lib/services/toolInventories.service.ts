import { z } from "zod";
import {
  getEffectiveToolInventory,
  updateBuildToolInventory,
} from "@/lib/db/repositories/toolInventories.repository";
import { normalizeToolInventory } from "@/lib/toolAwareDifficulty";

export const toolInventorySchema = z.object({
  tools: z.array(z.string().trim().min(1).max(80)).max(80),
  saveAsDefault: z.boolean().optional(),
});

export async function getToolInventoryForBuild(buildId: string, ownerId: string) {
  return getEffectiveToolInventory(buildId, ownerId);
}

export async function saveToolInventoryForBuild(buildId: string, ownerId: string, payload: unknown) {
  const input = toolInventorySchema.parse(payload);
  return updateBuildToolInventory({
    buildId,
    ownerId,
    tools: normalizeToolInventory(input.tools),
    saveAsDefault: input.saveAsDefault,
  });
}
