import { NextResponse, type NextRequest } from "next/server";
import { sessionCookieName } from "@/lib/auth/constants";

const protectedPrefixes = ["/builder", "/builds", "/manufacturer", "/admin"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const needsAuth = protectedPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  if (!needsAuth) return NextResponse.next();
  if (request.cookies.get(sessionCookieName)?.value) return NextResponse.next();
  const login = new URL("/login", request.url);
  login.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/builder/:path*", "/builds/:path*", "/manufacturer/:path*", "/admin/:path*"],
};
