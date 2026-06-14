import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth/session";
import { captureError, logEvent } from "@/lib/observability/logger";
import { addDependencyToBuild } from "@/lib/services/planningFindings.service";

export const runtime = "nodejs";

export async function POST(_request: Request, context: { params: Promise<{ id: string; findingId: string }> }) {
  const { id, findingId } = await context.params;
  try {
    const user = await requireCurrentUser();
    const result = await addDependencyToBuild(id, findingId, user.id);
    if (!result) return NextResponse.json({ error: "Dependency finding not found." }, { status: 404 });
    logEvent("info", "planning_dependency.added_to_build", {
      userId: user.id,
      buildId: id,
      findingId,
      timelineItemId: result.timelineItemId,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    captureError("planning_dependency.add_failed", error, { buildId: id, findingId });
    return NextResponse.json({ error: "Could not add dependency to the build." }, { status: 400 });
  }
}
