import { z } from "zod";
import { prisma } from "@/lib/db";
import { ok, parseBody } from "@/lib/api";

const createBookSchema = z.object({
  title: z.string().min(1).max(300),
  author: z.string().min(1).max(200),
  pageCount: z.number().int().positive().max(100_000),
  isbn: z.string().max(20).optional(),
  coverUrl: z.string().url().max(2000).optional(),
  description: z.string().max(5000).optional(),
});

// GET /api/books?q=search — list/search the catalog.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim();

  const books = await prisma.book.findMany({
    where: q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { author: { contains: q, mode: "insensitive" } },
          ],
        }
      : undefined,
    orderBy: { title: "asc" },
    take: 50,
  });

  return ok({ books });
}

// POST /api/books — add a book to the catalog.
export async function POST(request: Request) {
  const parsed = await parseBody(request, createBookSchema);
  if ("error" in parsed) return parsed.error;

  const book = await prisma.book.create({ data: parsed.data });
  return ok({ book }, { status: 201 });
}
