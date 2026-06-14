import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth/session";
import { captureError, logEvent } from "@/lib/observability/logger";
import { updateTimelineItem } from "@/lib/services/buildRecipes.service";

export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ id: string; itemId: string }> }) {
  const { id, itemId } = await context.params;
  try {
    const user = await requireCurrentUser();
    const body = await request.json();
    const item = await updateTimelineItem(id, itemId, body, user.id);
    if (!item) return NextResponse.json({ error: "Timeline item not found." }, { status: 404 });
    logEvent("info", "build_timeline.update", { userId: user.id, buildId: id, itemId, status: item.status });
    return NextResponse.json({ item });
  } catch (error) {
    captureError("build_timeline.update_failed", error, { buildId: id, itemId });
    return NextResponse.json({ error: "Invalid timeline item update." }, { status: 400 });
  }
}
