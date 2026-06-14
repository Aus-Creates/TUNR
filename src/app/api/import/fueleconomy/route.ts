import { NextResponse } from "next/server";
import { importFuelEconomyCsv } from "@/lib/importers/importFuelEconomyCsv";

export async function POST(request: Request) {
  const csv = await request.text();
  if (!csv.trim()) {
    return NextResponse.json({
      status: "placeholder",
      message: "Upload a FuelEconomy.gov vehicle CSV to preview normalized vehicle option records.",
    });
  }
  return NextResponse.json(importFuelEconomyCsv(csv));
}
