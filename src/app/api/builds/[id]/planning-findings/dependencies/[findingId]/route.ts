import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth/session";
import { captureError, logEvent } from "@/lib/observability/logger";
import { updateDependencyFinding } from "@/lib/services/planningFindings.service";

export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ id: string; findingId: string }> }) {
  const { id, findingId } = await context.params;
  try {
    const user = await requireCurrentUser();
    const finding = await updateDependencyFinding(id, findingId, await request.json(), user.id);
    if (!finding) return NextResponse.json({ error: "Dependency finding not found." }, { status: 404 });
    logEvent("info", "planning_dependency.updated", { userId: user.id, buildId: id, findingId, status: finding.status });
    return NextResponse.json({ finding });
  } catch (error) {
    captureError("planning_dependency.update_failed", error, { buildId: id, findingId });
    return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid dependency update." }, { status: 400 });
  }
}
