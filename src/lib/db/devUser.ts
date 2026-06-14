import { prisma } from "@/lib/db/client";

export const demoUserEmail = "demo@buildfit.local";

export async function ensureDemoUser() {
  return prisma.user.upsert({
    where: { email: demoUserEmail },
    update: { name: "BuildFit Demo Admin", role: "ADMIN" },
    create: {
      email: demoUserEmail,
      name: "BuildFit Demo Admin",
      role: "ADMIN",
    },
  });
}

export async function getDemoUserId() {
  const user = await ensureDemoUser();
  return user.id;
}
