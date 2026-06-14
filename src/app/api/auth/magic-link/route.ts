import { NextResponse } from "next/server";
import { z } from "zod";
import { createMagicLinkToken } from "@/lib/auth/magicLink";
import { prisma } from "@/lib/db/client";

export const runtime = "nodejs";

const schema = z.object({
  email: z.string().email().transform((value) => value.toLowerCase()),
});

export async function POST(request: Request) {
  try {
    const input = schema.parse(await request.json());
    const user = await prisma.user.findUnique({ where: { email: input.email } });
    const token = await createMagicLinkToken(input.email, user?.id);
    const url = new URL(request.url);
    const link = `${url.origin}/api/account/magic-link/consume?token=${token.token}`;
    return NextResponse.json({
      ok: true,
      devMagicLink: link,
      message: "Magic link generated. In production this should be sent through an email provider.",
      expiresAt: token.expiresAt.toISOString(),
    });
  } catch (error) {
    console.error("Magic link creation failed", error);
    return NextResponse.json({ error: "Magic link request failed." }, { status: 400 });
  }
}
