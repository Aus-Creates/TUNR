import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth/session";
import { captureError, logEvent } from "@/lib/observability/logger";
import { createCustomTimelineItem, listBuildTimelineItems } from "@/lib/services/buildRecipes.service";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const user = await requireCurrentUser();
    const items = await listBuildTimelineItems(id, user.id);
    if (!items) return NextResponse.json({ error: "Build not found." }, { status: 404 });
    return NextResponse.json({ items });
  } catch (error) {
    captureError("build_timeline.list_failed", error, { buildId: id });
    return NextResponse.json({ error: "Failed to load build timeline." }, { status: 500 });
  }
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const user = await requireCurrentUser();
    const body = await request.json();
    const item = await createCustomTimelineItem(id, body, user.id);
    if (!item) return NextResponse.json({ error: "Build not found." }, { status: 404 });
    logEvent("info", "build_timeline.create_custom", { userId: user.id, buildId: id, itemId: item.id });
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    captureError("build_timeline.create_failed", error, { buildId: id });
    return NextResponse.json({ error: "Invalid timeline item payload." }, { status: 400 });
  }
}
