import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth/session";
import { captureError, logEvent } from "@/lib/observability/logger";
import { saveBudgetSnapshot } from "@/lib/services/budgets.service";

export const runtime = "nodejs";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const user = await requireCurrentUser();
    const snapshot = await saveBudgetSnapshot(id, user.id);
    if (!snapshot) return NextResponse.json({ error: "Build not found." }, { status: 404 });
    logEvent("info", "build_budget.snapshot_created", { userId: user.id, buildId: id, snapshotId: snapshot.id });
    return NextResponse.json({ snapshot }, { status: 201 });
  } catch (error) {
    captureError("build_budget.snapshot_failed", error, { buildId: id });
    return NextResponse.json({ error: "Failed to save budget snapshot." }, { status: 500 });
  }
}
