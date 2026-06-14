import { NextResponse } from "next/server";
import { vehicles } from "@/data/mock/vehicles";
import { getSafetyRatingByVehicleId, getSafetyVariants } from "@/lib/data-sources/nhtsa-safety";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const vehicle = vehicles.find((item) => item.id === id);
  const { searchParams } = new URL(request.url);
  const nhtsaVehicleId = searchParams.get("nhtsaVehicleId");

  if (!vehicle) {
    return NextResponse.json({ error: "Vehicle not found." }, { status: 404 });
  }

  try {
    const ratings = nhtsaVehicleId
      ? await getSafetyRatingByVehicleId(nhtsaVehicleId)
      : await getSafetyVariants(vehicle.year, vehicle.make, vehicle.model);

    return NextResponse.json({
      ratings,
      source: "NHTSA Safety Ratings",
      disclaimer: "Safety ratings apply to tested stock configurations and do not certify modifications.",
    });
  } catch (error) {
    return NextResponse.json({
      ratings: [],
      fallback: true,
      error: error instanceof Error ? error.message : "NHTSA Safety Ratings failed",
      disclaimer: "Safety ratings are context only. They do not certify modification safety.",
    });
  }
}
