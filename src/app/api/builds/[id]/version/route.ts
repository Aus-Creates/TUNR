import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth/session";
import { createBuildVersion, getBuild } from "@/lib/services/builds.service";
import { z } from "zod";

export const runtime = "nodejs";

const versionSchema = z.object({
  changeSummary: z.string().max(500).optional(),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const body = await request.json().catch(() => ({}));
    const user = await requireCurrentUser();
    const build = await getBuild(id, user.id);
    if (!build) return NextResponse.json({ error: "Build not found." }, { status: 404 });
    const input = versionSchema.parse(body);
    const version = await createBuildVersion(id, input.changeSummary);
    if (!version) return NextResponse.json({ error: "Build not found." }, { status: 404 });
    return NextResponse.json({ version }, { status: 201 });
  } catch (error) {
    console.error("Failed to create build version", error);
    return NextResponse.json({ error: "Failed to create build version." }, { status: 400 });
  }
}
