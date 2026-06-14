import { NextResponse } from "next/server";
import { consumeMagicLinkToken } from "@/lib/auth/magicLink";
import { sessionCookieName } from "@/lib/auth/constants";
import { createSession, sessionCookieOptions } from "@/lib/auth/session";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  if (!token) return NextResponse.redirect(new URL("/login?error=missing-token", request.url));
  const user = await consumeMagicLinkToken(token);
  if (!user) return NextResponse.redirect(new URL("/login?error=invalid-token", request.url));
  const session = await createSession(user.id);
  const response = NextResponse.redirect(new URL("/builds", request.url));
  response.cookies.set(sessionCookieName, session.token, sessionCookieOptions(session.expiresAt));
  return response;
}
