import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth/session";
import { captureError, logEvent } from "@/lib/observability/logger";
import { updateItemBudget } from "@/lib/services/budgets.service";

export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ id: string; itemId: string }> }) {
  const { id, itemId } = await context.params;
  try {
    const user = await requireCurrentUser();
    const budget = await updateItemBudget(id, itemId, await request.json(), user.id);
    if (!budget) return NextResponse.json({ error: "Build item not found." }, { status: 404 });
    logEvent("info", "build_item_budget.updated", { userId: user.id, buildId: id, itemId });
    return NextResponse.json({ budget });
  } catch (error) {
    captureError("build_item_budget.update_failed", error, { buildId: id, itemId });
    return NextResponse.json({ error: "Invalid item budget." }, { status: 400 });
  }
}
