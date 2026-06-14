import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCurrentUser } from "@/lib/auth/session";
import { createBuildShareLink, disableBuildShareLink, getBuildShareLinks, regenerateBuildShareLink } from "@/lib/services/shareLinks.service";

export const runtime = "nodejs";

const shareActionSchema = z.object({
  action: z.enum(["create", "disable", "regenerate"]).default("create"),
  shareId: z.string().optional(),
});

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const user = await requireCurrentUser();
    const links = await getBuildShareLinks(id, user.id);
    if (!links) return NextResponse.json({ error: "Build not found." }, { status: 404 });
    return NextResponse.json({ links });
  } catch {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const user = await requireCurrentUser();
    const body = shareActionSchema.parse(await request.json().catch(() => ({})));
    const result =
      body.action === "disable"
        ? await disableBuildShareLink(id, user.id, body.shareId)
        : body.action === "regenerate"
          ? await regenerateBuildShareLink(id, user.id)
          : await createBuildShareLink(id, user.id);
    if (!result) return NextResponse.json({ error: "Build not found." }, { status: 404 });
    return NextResponse.json({ result });
  } catch (error) {
    console.error("Share link action failed", error);
    return NextResponse.json({ error: "Share link action failed." }, { status: 400 });
  }
}
