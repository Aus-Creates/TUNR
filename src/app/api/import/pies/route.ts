import { NextResponse } from "next/server";
import { importPiesXml } from "@/lib/importers/importPiesXml";

export async function POST(request: Request) {
  const xml = await request.text();
  const result = await importPiesXml(xml || "<PIES></PIES>");
  return NextResponse.json(result);
}
