import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/db/client";
import { hashMagicToken } from "@/lib/auth/session";

export async function createMagicLinkToken(email: string, userId?: string | null) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
  await prisma.magicLinkToken.create({
    data: {
      email: email.toLowerCase(),
      userId: userId ?? null,
      tokenHash: hashMagicToken(token),
      expiresAt,
    },
  });
  return { token, expiresAt };
}

export async function consumeMagicLinkToken(token: string) {
  const tokenHash = hashMagicToken(token);
  const record = await prisma.magicLinkToken.findUnique({ where: { tokenHash } });
  if (!record || record.consumedAt || record.expiresAt <= new Date()) return null;
  const user = await prisma.user.upsert({
    where: { email: record.email },
    update: { emailVerifiedAt: new Date(), lastLoginAt: new Date() },
    create: { email: record.email, emailVerifiedAt: new Date(), lastLoginAt: new Date() },
  });
  await prisma.magicLinkToken.update({ where: { id: record.id }, data: { consumedAt: new Date(), userId: user.id } });
  return user;
}
