import { NextResponse } from "next/server";
import { captureError } from "@/lib/observability/logger";
import { listBuildRecipeTemplates } from "@/lib/services/buildRecipes.service";

export const runtime = "nodejs";

export async function GET() {
  try {
    const recipes = await listBuildRecipeTemplates();
    return NextResponse.json({ recipes });
  } catch (error) {
    captureError("build_recipes.list_failed", error);
    return NextResponse.json({ error: "Failed to load build recipes." }, { status: 500 });
  }
}
