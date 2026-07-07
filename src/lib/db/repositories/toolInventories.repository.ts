import { prisma } from "@/lib/db/client";
import { parseDbJson, stringifyJson } from "@/lib/db/json";
import { normalizeToolInventory } from "@/lib/toolAwareDifficulty";

export type ToolInventorySource = "BUILD" | "USER_DEFAULT" | "EMPTY";

export interface ToolInventoryDto {
  tools: string[];
  source: ToolInventorySource;
  buildId: string | null;
  ownerId: string;
  updatedAt: string | null;
}

function mapInventory(input: {
  toolsJson: string;
  ownerId: string;
  buildId?: string | null;
  updatedAt: Date;
}, source: ToolInventorySource): ToolInventoryDto {
  return {
    tools: normalizeToolInventory(parseDbJson<string[]>(input.toolsJson, [])),
    source,
    buildId: input.buildId ?? null,
    ownerId: input.ownerId,
    updatedAt: input.updatedAt.toISOString(),
  };
}

export async function getEffectiveToolInventory(buildId: string, ownerId: string): Promise<ToolInventoryDto | null> {
  const build = await prisma.build.findFirst({
    where: { id: buildId, ownerId },
    include: { toolInventory: true },
  });
  if (!build) return null;
  if (build.toolInventory) return mapInventory(build.toolInventory, "BUILD");

  const userInventory = await prisma.userToolInventory.findUnique({ where: { ownerId } });
  if (userInventory) return mapInventory(userInventory, "USER_DEFAULT");

  return {
    tools: [],
    source: "EMPTY",
    buildId,
    ownerId,
    updatedAt: null,
  };
}

export async function updateBuildToolInventory(input: {
  buildId: string;
  ownerId: string;
  tools: string[];
  saveAsDefault?: boolean;
}) {
  const build = await prisma.build.findFirst({ where: { id: input.buildId, ownerId: input.ownerId }, select: { id: true } });
  if (!build) return null;

  const tools = normalizeToolInventory(input.tools);
  const toolsJson = stringifyJson(tools);
  await prisma.buildToolInventory.upsert({
    where: { buildId: input.buildId },
    update: {
      ownerId: input.ownerId,
      toolsJson,
    },
    create: {
      buildId: input.buildId,
      ownerId: input.ownerId,
      toolsJson,
    },
  });

  if (input.saveAsDefault ?? true) {
    await prisma.userToolInventory.upsert({
      where: { ownerId: input.ownerId },
      update: { toolsJson },
      create: {
        ownerId: input.ownerId,
        toolsJson,
      },
    });
  }

  return getEffectiveToolInventory(input.buildId, input.ownerId);
}
