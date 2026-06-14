import { NextResponse } from "next/server";
import { vehicles } from "@/data/mock/vehicles";
import { getRecallsByVehicle } from "@/lib/data-sources/nhtsa-recalls";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const vehicle = vehicles.find((item) => item.id === id);

  if (!vehicle) {
    return NextResponse.json({ error: "Vehicle not found." }, { status: 404 });
  }

  try {
    const recalls = await getRecallsByVehicle(vehicle.make, vehicle.model, vehicle.year);
    return NextResponse.json({
      recalls,
      source: "NHTSA Recalls",
      disclaimer: "Check official NHTSA/OEM VIN-level status before purchasing or modifying a vehicle.",
    });
  } catch (error) {
    return NextResponse.json({
      recalls: [],
      fallback: true,
      error: error instanceof Error ? error.message : "NHTSA Recalls failed",
      disclaimer: "Recall data is safety context and does not prove aftermarket compatibility.",
    });
  }
}
