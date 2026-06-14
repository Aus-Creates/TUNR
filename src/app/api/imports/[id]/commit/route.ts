import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { commitImport, validateAdminUploadToken } from "@/lib/services/uploads.service";
import { z } from "zod";

export const runtime = "nodejs";

const commitSchema = z.object({
  adminOverrideWarnings: z.boolean().optional().default(false),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  const devTokenOk = validateAdminUploadToken(request);
  if (!devTokenOk && user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin role required to commit imports." }, { status: 403 });
  }
  const { id } = await context.params;
  try {
    const body = await request.json().catch(() => ({}));
    const input = commitSchema.parse(body);
    const result = await commitImport(id, input.adminOverrideWarnings, user?.id ?? null);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Failed to commit import", error);
    const message = error instanceof Error ? error.message : "Import commit failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
