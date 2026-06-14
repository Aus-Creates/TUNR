import { NextResponse } from "next/server";
import { decodeVinFlat } from "@/lib/data-sources/nhtsa-vpic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { vin?: string; modelYear?: number };
  const vin = body.vin?.trim().toUpperCase();

  if (!vin || vin.length < 5) {
    return NextResponse.json({ error: "VIN is required." }, { status: 400 });
  }

  try {
    const result = await decodeVinFlat(vin, body.modelYear);
    return NextResponse.json({
      ...result,
      disclaimer: "NHTSA vPIC decodes vehicle identity attributes only. It is not aftermarket compatibility proof.",
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "NHTSA vPIC decode failed.",
        detail: error instanceof Error ? error.message : "Unknown error",
        fallback: true,
      },
      { status: 502 },
    );
  }
}
