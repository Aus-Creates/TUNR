import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { rejectImport, validateAdminUploadToken } from "@/lib/services/uploads.service";

export const runtime = "nodejs";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  const devTokenOk = validateAdminUploadToken(request);
  if (!devTokenOk && user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin role required to reject imports." }, { status: 403 });
  }
  const { id } = await context.params;
  try {
    const upload = await rejectImport(id, user?.id ?? null);
    return NextResponse.json({ upload });
  } catch (error) {
    console.error("Failed to reject import", error);
    return NextResponse.json({ error: "Import rejection failed." }, { status: 400 });
  }
}
