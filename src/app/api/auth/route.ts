import { z } from "zod";
import { prisma } from "@/lib/db";
import { setCurrentUser, clearCurrentUser, getCurrentUser } from "@/lib/auth";
import { ok, fail, parseBody } from "@/lib/api";

const signInSchema = z.object({
  username: z.string().min(1).max(40),
});

// GET /api/auth — who am I?
export async function GET() {
  const user = await getCurrentUser();
  return ok({ user });
}

// POST /api/auth — sign in (passwordless, by username — MVP placeholder).
export async function POST(request: Request) {
  const parsed = await parseBody(request, signInSchema);
  if ("error" in parsed) return parsed.error;

  const user = await prisma.user.findUnique({
    where: { username: parsed.data.username },
  });
  if (!user) return fail("Unknown username", 404);

  await setCurrentUser(user.id);
  return ok({ user });
}

// DELETE /api/auth — sign out.
export async function DELETE() {
  await clearCurrentUser();
  return ok({ user: null });
}
