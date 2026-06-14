import { NextResponse } from "next/server";
import { importNhtsaRecalls } from "@/lib/importers/importNhtsaRecalls";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => [])) as unknown;
  const records = Array.isArray(body) ? body : [];
  return NextResponse.json(importNhtsaRecalls(records));
}
