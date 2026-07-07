import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth/session";
import { captureError, logEvent } from "@/lib/observability/logger";
import { createBuild, savedBuildInputSchema } from "@/lib/services/builds.service";
import { listGarageBuilds } from "@/lib/services/garage.service";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await requireCurrentUser();
    const garageBuilds = await listGarageBuilds(user.id);
    return NextResponse.json({
      builds: garageBuilds.map((item) => item.build),
      garageBuilds,
    });
  } catch (error) {
    captureError("builds.list_failed", error);
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const user = await requireCurrentUser();
    const input = savedBuildInputSchema.parse(body);
    const build = await createBuild(input, user.id);
    logEvent("info", "builds.create", { userId: user.id, buildId: build.id, warningCount: build.warnings.length });
    return NextResponse.json({ build }, { status: 201 });
  } catch (error) {
    captureError("builds.create_failed", error);
    return NextResponse.json({ error: "Invalid saved build payload." }, { status: 400 });
  }
}
