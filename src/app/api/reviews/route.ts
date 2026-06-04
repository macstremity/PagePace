import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUserId } from "@/lib/auth";
import { ok, fail, parseBody } from "@/lib/api";

const upsertReviewSchema = z.object({
  bookId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  body: z.string().max(5000).optional(),
  recommend: z.boolean().default(false),
});

// POST /api/reviews — create or update the current user's review of a book.
export async function POST(request: Request) {
  const userId = await getCurrentUserId();
  if (!userId) return fail("Not signed in", 401);

  const parsed = await parseBody(request, upsertReviewSchema);
  if ("error" in parsed) return parsed.error;

  const book = await prisma.book.findUnique({ where: { id: parsed.data.bookId } });
  if (!book) return fail("Book not found", 404);

  const review = await prisma.review.upsert({
    where: { userId_bookId: { userId, bookId: parsed.data.bookId } },
    create: {
      userId,
      bookId: parsed.data.bookId,
      rating: parsed.data.rating,
      body: parsed.data.body,
      recommend: parsed.data.recommend,
    },
    update: {
      rating: parsed.data.rating,
      body: parsed.data.body,
      recommend: parsed.data.recommend,
    },
  });

  return ok({ review }, { status: 201 });
}
