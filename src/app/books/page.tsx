import Link from "next/link";
import { prisma } from "@/lib/db";
import { getBookRating } from "@/lib/reading";
import { Cover, Stars } from "@/components/ui";
import { AddBookForm } from "@/components/AddBookForm";

export const dynamic = "force-dynamic";

export default async function BooksPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q?.trim();

  const books = await prisma.book.findMany({
    where: query
      ? {
          OR: [
            { title: { contains: query, mode: "insensitive" } },
            { author: { contains: query, mode: "insensitive" } },
          ],
        }
      : undefined,
    orderBy: { title: "asc" },
    take: 50,
  });

  const ratings = await Promise.all(books.map((b) => getBookRating(b.id)));

  return (
    <>
      <section className="hero">
        <h1>Books</h1>
        <p className="muted">Search the catalog or add a new title.</p>
      </section>

      <form method="get" className="card" style={{ display: "flex", gap: "0.5rem" }}>
        <input
          type="search"
          name="q"
          placeholder="Search by title or author…"
          defaultValue={query ?? ""}
        />
        <button className="btn" type="submit">
          Search
        </button>
      </form>

      {books.length === 0 ? (
        <div className="card">
          <p className="muted">
            {query
              ? `No books match “${query}”. Add it below.`
              : "No books yet — add the first one."}
          </p>
        </div>
      ) : (
        books.map((book, i) => (
          <Link href={`/books/${book.id}`} key={book.id}>
            <article className="card">
              <div className="row">
                <Cover title={book.title} url={book.coverUrl} />
                <div style={{ flex: 1 }}>
                  <strong>{book.title}</strong>
                  <div className="muted small">{book.author}</div>
                  <div className="muted small">{book.pageCount} pages</div>
                  <div style={{ marginTop: "0.4rem" }} className="small">
                    {ratings[i].average !== null ? (
                      <>
                        <Stars rating={ratings[i].average!} />{" "}
                        <span className="muted">
                          {ratings[i].average} · {ratings[i].count} review
                          {ratings[i].count === 1 ? "" : "s"}
                        </span>
                      </>
                    ) : (
                      <span className="muted">No reviews yet</span>
                    )}
                  </div>
                </div>
              </div>
            </article>
          </Link>
        ))
      )}

      <hr className="divider" />
      <AddBookForm />
    </>
  );
}
