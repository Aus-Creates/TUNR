import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth/session";
import { captureError } from "@/lib/observability/logger";
import { getBuildPlanningFindings } from "@/lib/services/planningFindings.service";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const user = await requireCurrentUser();
    const findings = await getBuildPlanningFindings(id, user.id);
    if (!findings) return NextResponse.json({ error: "Build not found." }, { status: 404 });
    return NextResponse.json(findings);
  } catch (error) {
    captureError("planning_findings.list_failed", error, { buildId: id });
    return NextResponse.json({ error: "Failed to load dependency findings." }, { status: 500 });
  }
}
