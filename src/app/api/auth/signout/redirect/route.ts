import { NextResponse } from "next/server";
import { sessionCookieName } from "@/lib/auth/constants";
import { destroyCurrentSession, expiredSessionCookieOptions } from "@/lib/auth/session";

export const runtime = "nodejs";

export async function GET(request: Request) {
  await destroyCurrentSession();
  const response = NextResponse.redirect(new URL("/", request.url));
  response.cookies.set(sessionCookieName, "", expiredSessionCookieOptions());
  return response;
}
