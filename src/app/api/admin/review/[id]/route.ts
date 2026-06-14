import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth/roles";
import { decideReviewItem } from "@/lib/services/adminReview.service";

export const runtime = "nodejs";

const schema = z.object({
  status: z.enum(["APPROVED", "REJECTED", "CONFLICTING", "NEEDS_MORE_INFO"]),
  adminNotes: z.string().max(2000).optional(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const user = await requireRole(["ADMIN"]);
    const input = schema.parse(await request.json());
    const item = await decideReviewItem(id, user.id, input.status, input.adminNotes);
    if (!item) return NextResponse.json({ error: "Review item not found." }, { status: 404 });
    return NextResponse.json({ item });
  } catch (error) {
    console.error("Review decision failed", error);
    return NextResponse.json({ error: "Review decision failed." }, { status: 400 });
  }
}
