import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth/session";
import { captureError, logEvent } from "@/lib/observability/logger";
import { updatePlanningWarning } from "@/lib/services/planningFindings.service";

export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ id: string; warningId: string }> }) {
  const { id, warningId } = await context.params;
  try {
    const user = await requireCurrentUser();
    const warning = await updatePlanningWarning(id, warningId, await request.json(), user.id);
    if (!warning) return NextResponse.json({ error: "Planning warning not found." }, { status: 404 });
    logEvent("info", "planning_warning.updated", { userId: user.id, buildId: id, warningId, status: warning.status });
    return NextResponse.json({ warning });
  } catch (error) {
    captureError("planning_warning.update_failed", error, { buildId: id, warningId });
    return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid warning update." }, { status: 400 });
  }
}
