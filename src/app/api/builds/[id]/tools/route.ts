import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth/session";
import { captureError, logEvent } from "@/lib/observability/logger";
import { getToolInventoryForBuild, saveToolInventoryForBuild } from "@/lib/services/toolInventories.service";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const user = await requireCurrentUser();
    const inventory = await getToolInventoryForBuild(id, user.id);
    if (!inventory) return NextResponse.json({ error: "Build not found." }, { status: 404 });
    return NextResponse.json({ inventory });
  } catch (error) {
    captureError("build_tools.get_failed", error, { buildId: id });
    return NextResponse.json({ error: "Failed to load tool inventory." }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const user = await requireCurrentUser();
    const inventory = await saveToolInventoryForBuild(id, user.id, await request.json());
    if (!inventory) return NextResponse.json({ error: "Build not found." }, { status: 404 });
    logEvent("info", "build_tools.updated", { userId: user.id, buildId: id, toolCount: inventory.tools.length });
    return NextResponse.json({ inventory });
  } catch (error) {
    captureError("build_tools.update_failed", error, { buildId: id });
    return NextResponse.json({ error: "Invalid tool inventory payload." }, { status: 400 });
  }
}
