import { NextResponse } from "next/server";
import { importAcesXml } from "@/lib/importers/importAcesXml";

export async function POST(request: Request) {
  const xml = await request.text();
  const result = await importAcesXml(xml || "<ACES></ACES>");
  return NextResponse.json(result);
}
