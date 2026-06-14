import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth/session";
import { captureError, logEvent } from "@/lib/observability/logger";
import { createMaintenanceScan, listMaintenanceScans, maintenanceScanInputSchema } from "@/lib/services/maintenanceScans.service";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const user = await requireCurrentUser();
    const scans = await listMaintenanceScans(id, user.id);
    if (!scans) return NextResponse.json({ error: "Build not found." }, { status: 404 });
    return NextResponse.json({ scans });
  } catch (error) {
    captureError("maintenance_scans.list_failed", error, { buildId: id });
    return NextResponse.json({ error: "Failed to load maintenance scans." }, { status: 500 });
  }
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try {
    const body = await request.json();
    const user = await requireCurrentUser();
    const input = maintenanceScanInputSchema.parse(body);
    const scan = await createMaintenanceScan(id, input, user.id);
    if (!scan) return NextResponse.json({ error: "Build not found." }, { status: 404 });
    logEvent("info", "maintenance_scans.create", { userId: user.id, buildId: id, resultStatus: scan.resultStatus });
    return NextResponse.json({ scan }, { status: 201 });
  } catch (error) {
    captureError("maintenance_scans.create_failed", error, { buildId: id });
    return NextResponse.json({ error: "Invalid maintenance scan payload." }, { status: 400 });
  }
}
