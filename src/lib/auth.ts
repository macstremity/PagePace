import { cookies } from "next/headers";
import { prisma } from "./db";

/**
 * Minimal session handling for the MVP.
 *
 * The signed-in user's id is stored in the `pp_uid` cookie. There are no
 * passwords yet — this is a placeholder that keeps the app demoable and gives
 * real auth (NextAuth, Clerk, etc.) a single seam to replace later.
 */
const COOKIE_NAME = "pp_uid";

export async function getCurrentUserId(): Promise<string | null> {
  const store = await cookies();
  return store.get(COOKIE_NAME)?.value ?? null;
}

export async function getCurrentUser() {
  const id = await getCurrentUserId();
  if (!id) return null;
  return prisma.user.findUnique({ where: { id } });
}

export async function setCurrentUser(userId: string): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, userId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

export async function clearCurrentUser(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export const SESSION_COOKIE = COOKIE_NAME;
