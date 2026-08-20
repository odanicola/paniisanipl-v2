import "server-only";

import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth-options";

export async function getCurrentUser() {
  const session = await getServerSession(authOptions);

  return session?.user ?? null;
}

export async function requireAuth() {
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("UNAUTHORIZED");
  }

  return user;
}

export async function requireRole(
  ...allowedRoles: Array<"user" | "officer" | "administrator">
) {
  const user = await requireAuth();

  if (!allowedRoles.includes(user.role)) {
    throw new Error("FORBIDDEN");
  }

  return user;
}

export async function requireAdministrator() {
  const user = await getCurrentUser();

  if (!user) {
    return null;
  }

  if (user.role !== "administrator") {
    return null;
  }

  return user;
}
