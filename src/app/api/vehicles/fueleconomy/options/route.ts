import { NextResponse } from "next/server";
import { getFuelEconomyOptions } from "@/lib/data-sources/fueleconomy";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const year = Number(searchParams.get("year"));
  const make = searchParams.get("make") || "";
  const model = searchParams.get("model") || "";

  if (!year || !make || !model) {
    return NextResponse.json({ error: "year, make, and model are required." }, { status: 400 });
  }

  try {
    const options = await getFuelEconomyOptions(year, make, model);
    return NextResponse.json({
      options,
      source: "FuelEconomy.gov",
      disclaimer: "FuelEconomy.gov enriches vehicle specs and emissions context only. It is not aftermarket fitment proof.",
    });
  } catch (error) {
    return NextResponse.json({
      options: [],
      fallback: true,
      error: error instanceof Error ? error.message : "FuelEconomy.gov failed",
      disclaimer: "The app falls back gracefully when public data sources are unavailable.",
    });
  }
}
