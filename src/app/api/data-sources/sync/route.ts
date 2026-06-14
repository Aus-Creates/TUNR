import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({
    status: "queued-prototype",
    message: "Public data sync scripts are available through npm scripts. This endpoint is a mock admin trigger for the MVP.",
  });
}
