import { NextResponse } from "next/server";
import { z } from "zod";
import { sessionCookieName } from "@/lib/auth/constants";
import { createSession, sessionCookieOptions } from "@/lib/auth/session";
import { hashPassword } from "@/lib/auth/password";
import { prisma } from "@/lib/db/client";

export const runtime = "nodejs";

const schema = z.object({
  email: z.string().email().transform((value) => value.toLowerCase()),
  password: z.string().min(10).max(200),
  name: z.string().max(120).optional(),
});

export async function POST(request: Request) {
  try {
    const input = schema.parse(await request.json());
    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing?.passwordHash) {
      return NextResponse.json({ error: "An account already exists for this email." }, { status: 409 });
    }
    const user = await prisma.user.upsert({
      where: { email: input.email },
      update: {
        passwordHash: await hashPassword(input.password),
        name: input.name ?? existing?.name,
        emailVerifiedAt: existing?.emailVerifiedAt ?? new Date(),
        lastLoginAt: new Date(),
      },
      create: {
        email: input.email,
        name: input.name,
        passwordHash: await hashPassword(input.password),
        emailVerifiedAt: new Date(),
        lastLoginAt: new Date(),
      },
    });
    const session = await createSession(user.id);
    const response = NextResponse.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role } }, { status: 201 });
    response.cookies.set(sessionCookieName, session.token, sessionCookieOptions(session.expiresAt));
    return response;
  } catch (error) {
    console.error("Signup failed", error);
    return NextResponse.json({ error: "Signup failed." }, { status: 400 });
  }
}
