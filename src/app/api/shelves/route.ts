import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUserId } from "@/lib/auth";
import { ok, fail, parseBody } from "@/lib/api";

const upsertShelfSchema = z.object({
  bookId: z.string().min(1),
  status: z
    .enum(["WANT_TO_READ", "READING", "FINISHED", "DID_NOT_FINISH"])
    .default("WANT_TO_READ"),
});

// POST /api/shelves — add a book to the current user's shelf (or update status).
export async function POST(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) return fail("Not signed in", 401);

  const parsed = await parseBody(request, upsertShelfSchema);
  if ("error" in parsed) return parsed.error;

  const book = await prisma.book.findUnique({ where: { id: parsed.data.bookId } });
  if (!book) return fail("Book not found", 404);

  const shelf = await prisma.shelf.upsert({
    where: { userId_bookId: { userId, bookId: parsed.data.bookId } },
    create: {
      userId,
      bookId: parsed.data.bookId,
      status: parsed.data.status,
      startedAt: parsed.data.status === "READING" ? new Date() : undefined,
    },
    update: { status: parsed.data.status },
  });

  return ok({ shelf }, { status: 201 });
}
