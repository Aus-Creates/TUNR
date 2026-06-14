import { NextResponse } from "next/server";
import { getDataSourceStatus } from "@/lib/datasets/dataSourceStatus";

export async function GET() {
  return NextResponse.json({
    sources: getDataSourceStatus(),
    disclaimer: "Public datasets and licensed/vendor data sources are separated by purpose and confidence.",
  });
}
