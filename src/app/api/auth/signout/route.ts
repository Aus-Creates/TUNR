import { NextResponse } from "next/server";
import { sessionCookieName } from "@/lib/auth/constants";
import { destroyCurrentSession, expiredSessionCookieOptions } from "@/lib/auth/session";

export const runtime = "nodejs";

export async function POST() {
  await destroyCurrentSession();
  const response = NextResponse.json({ ok: true });
  response.cookies.set(sessionCookieName, "", expiredSessionCookieOptions());
  return response;
}
