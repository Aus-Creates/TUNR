import { NextResponse } from "next/server";
import { vehicles } from "@/data/mock/vehicles";
import { getHondaPilotSearchContext } from "@/lib/hondaPilot/researchRepository";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") || "").toLowerCase();
  const results = vehicles.filter((vehicle) => [vehicle.year, vehicle.make, vehicle.model, vehicle.trim, vehicle.platform].join(" ").toLowerCase().includes(query));
  const hondaPilotContext = await getHondaPilotSearchContext(query);

  return NextResponse.json({
    results,
    messages: hondaPilotContext ? [hondaPilotContext.message] : [],
    hondaPilotContext,
    source: "Mock Demo Data with future vPIC/FuelEconomy enrichment",
    disclaimer: "Vehicle identity search does not imply aftermarket compatibility.",
  });
}
