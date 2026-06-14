import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/roles";
import { listReviewItems } from "@/lib/services/adminReview.service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    await requireRole(["ADMIN"]);
    const status = new URL(request.url).searchParams.get("status") ?? "PENDING";
    const items = await listReviewItems(status === "ALL" ? "ALL" : status === "APPROVED" || status === "REJECTED" || status === "CONFLICTING" || status === "NEEDS_MORE_INFO" || status === "PENDING" ? status : "PENDING");
    return NextResponse.json({ items });
  } catch (error) {
    console.error("Review list failed", error);
    return NextResponse.json({ error: "Admin role required." }, { status: 403 });
  }
}
