import { NextResponse } from "next/server";
import { getUploadBatch } from "@/lib/db/repositories/uploads.repository";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const upload = await getUploadBatch(id);
    if (!upload) return NextResponse.json({ error: "Upload not found." }, { status: 404 });
    return NextResponse.json({ issues: upload.issues });
  } catch (error) {
    console.error("Failed to load upload issues", error);
    return NextResponse.json({ error: "Failed to load upload issues." }, { status: 500 });
  }
}
