import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUserId } from "@/lib/auth";
import { ok, fail, parseBody } from "@/lib/api";

const followSchema = z.object({
  username: z.string().min(1),
  action: z.enum(["follow", "unfollow"]).default("follow"),
});

// POST /api/follow — follow or unfollow another reader.
export async function POST(request: Request) {
  const followerId = await getCurrentUserId();
  if (!followerId) return fail("Not signed in", 401);

  const parsed = await parseBody(request, followSchema);
  if ("error" in parsed) return parsed.error;

  const target = await prisma.user.findUnique({
    where: { username: parsed.data.username },
  });
  if (!target) return fail("User not found", 404);
  if (target.id === followerId) return fail("You cannot follow yourself", 400);

  if (parsed.data.action === "unfollow") {
    await prisma.follow.deleteMany({
      where: { followerId, followingId: target.id },
    });
    return ok({ following: false });
  }

  await prisma.follow.upsert({
    where: {
      followerId_followingId: { followerId, followingId: target.id },
    },
    create: { followerId, followingId: target.id },
    update: {},
  });
  return ok({ following: true });
}
