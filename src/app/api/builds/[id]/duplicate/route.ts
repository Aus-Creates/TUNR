import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth/session";
import { duplicateBuild } from "@/lib/services/builds.service";

export const runtime = "nodejs";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const user = await requireCurrentUser();
    const build = await duplicateBuild(id, user.id);
    if (!build) return NextResponse.json({ error: "Build not found." }, { status: 404 });
    return NextResponse.json({ build }, { status: 201 });
  } catch (error) {
    console.error("Failed to duplicate build", error);
    return NextResponse.json({ error: "Failed to duplicate saved build." }, { status: 500 });
  }
}
