import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth/session";
import { captureError, logEvent } from "@/lib/observability/logger";
import { archiveBuild, getBuild, savedBuildInputSchema, updateBuild } from "@/lib/services/builds.service";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const user = await requireCurrentUser();
    const build = await getBuild(id, user.id);
    if (!build) return NextResponse.json({ error: "Build not found." }, { status: 404 });
    return NextResponse.json({ build });
  } catch (error) {
    captureError("builds.load_failed", error, { id });
    return NextResponse.json({ error: "Failed to load saved build." }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const body = await request.json();
    const user = await requireCurrentUser();
    const input = savedBuildInputSchema.parse(body);
    const build = await updateBuild(id, input, user.id);
    if (!build) return NextResponse.json({ error: "Build not found." }, { status: 404 });
    logEvent("info", "builds.update", { userId: user.id, buildId: id, warningCount: build.warnings.length });
    return NextResponse.json({ build });
  } catch (error) {
    captureError("builds.update_failed", error, { id });
    return NextResponse.json({ error: "Invalid saved build update payload." }, { status: 400 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const user = await requireCurrentUser();
    const result = await archiveBuild(id, user.id);
    if (!result.ok) return NextResponse.json({ error: "Build not found." }, { status: 404 });
    logEvent("info", "builds.archive", { userId: user.id, buildId: id });
    return NextResponse.json(result);
  } catch (error) {
    captureError("builds.archive_failed", error, { id });
    return NextResponse.json({ error: "Failed to archive saved build." }, { status: 500 });
  }
}
