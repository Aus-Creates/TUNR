import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth/session";
import { captureError, logEvent } from "@/lib/observability/logger";
import { getBudgetReality, updateBudgetSettings } from "@/lib/services/budgets.service";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const user = await requireCurrentUser();
    const budget = await getBudgetReality(id, user.id);
    if (!budget) return NextResponse.json({ error: "Build not found." }, { status: 404 });
    return NextResponse.json({ budget });
  } catch (error) {
    captureError("build_budget.get_failed", error, { buildId: id });
    return NextResponse.json({ error: "Failed to load budget estimate." }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const user = await requireCurrentUser();
    const budget = await updateBudgetSettings(id, await request.json(), user.id);
    if (!budget) return NextResponse.json({ error: "Build not found." }, { status: 404 });
    logEvent("info", "build_budget.settings_updated", { userId: user.id, buildId: id });
    return NextResponse.json({ budget });
  } catch (error) {
    captureError("build_budget.settings_failed", error, { buildId: id });
    return NextResponse.json({ error: "Invalid budget settings." }, { status: 400 });
  }
}
