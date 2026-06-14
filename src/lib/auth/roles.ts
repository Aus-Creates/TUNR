import type { UserRole } from "@/generated/prisma/enums";
import { requireCurrentUser } from "@/lib/auth/session";

const roleRank: Record<UserRole, number> = {
  USER: 1,
  SHOP: 2,
  MANUFACTURER: 2,
  ADMIN: 3,
};

export async function requireRole(roles: UserRole[]) {
  const user = await requireCurrentUser();
  if (!roles.includes(user.role)) throw new Error("ROLE_REQUIRED");
  return user;
}

export function canReview(role: UserRole) {
  return roleRank[role] >= roleRank.ADMIN;
}
