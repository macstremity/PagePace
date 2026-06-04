import { z } from "zod";
import { prisma } from "@/lib/db";
import { setCurrentUser } from "@/lib/auth";
import { ok, fail, parseBody } from "@/lib/api";

const createUserSchema = z.object({
  username: z
    .string()
    .min(2)
    .max(40)
    .regex(/^[a-zA-Z0-9_]+$/, "Letters, numbers and underscores only"),
  name: z.string().max(80).optional(),
  email: z.string().email(),
  bio: z.string().max(280).optional(),
});

// GET /api/users — list readers (used by the sign-in picker in the MVP).
export async function GET() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    select: { id: true, username: true, name: true },
  });
  return ok({ users });
}

// POST /api/users — create an account and sign in.
export async function POST(request: Request) {
  const parsed = await parseBody(request, createUserSchema);
  if ("error" in parsed) return parsed.error;

  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ username: parsed.data.username }, { email: parsed.data.email }],
    },
  });
  if (existing) return fail("Username or email already taken", 409);

  const user = await prisma.user.create({ data: parsed.data });
  await setCurrentUser(user.id);
  return ok({ user }, { status: 201 });
}
