import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getBookRating, getShelfProgress } from "@/lib/reading";
import { Cover, Stars, StatusBadge, ProgressBar } from "@/components/ui";
import { ShelfButton } from "@/components/ShelfButton";
import { LogSessionForm } from "@/components/LogSessionForm";
import { ReviewForm } from "@/components/ReviewForm";
import { formatDuration, formatPace } from "@/lib/pace";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function BookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [book, user] = await Promise.all([
    prisma.book.findUnique({
      where: { id },
      include: {
        reviews: {
          orderBy: { createdAt: "desc" },
          include: { user: { select: { username: true, name: true } } },
        },
      },
    }),
    getCurrentUser(),
  ]);

  if (!book) notFound();

  const rating = await getBookRating(book.id);

  // The current user's shelf entry for this book, if any.
  const shelf = user
    ? await prisma.shelf.findUnique({
        where: { userId_bookId: { userId: user.id, bookId: book.id } },
        include: { sessions: { orderBy: { readAt: "desc" } } },
      })
    : null;

  const progress =
    shelf && user
      ? await getShelfProgress(shelf.id, book.pageCount, shelf.currentPage, user.id)
      : null;

  const myReview = user
    ? book.reviews.find((r) => r.user.username === user.username) ?? null
    : null;

  const totalTime = shelf
    ? shelf.sessions.reduce((sum, s) => sum + s.durationSeconds, 0)
    : 0;

  return (
    <>
      <article className="card">
        <div className="row">
          <Cover title={book.title} url={book.coverUrl} large />
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: "1.5rem", margin: "0 0 0.25rem" }}>{book.title}</h1>
            <div className="muted">{book.author}</div>
            <div className="muted small">{book.pageCount} pages</div>
            <div style={{ marginTop: "0.5rem" }}>
              {rating.average !== null ? (
                <span className="small">
                  <Stars rating={rating.average} /> {rating.average} ·{" "}
                  {rating.count} review{rating.count === 1 ? "" : "s"}
                  {rating.recommendCount > 0 && (
                    <> · 👍 {rating.recommendCount} recommend</>
                  )}
                </span>
              ) : (
                <span className="muted small">No reviews yet</span>
              )}
            </div>
            {shelf && (
              <div style={{ marginTop: "0.6rem" }}>
                <StatusBadge status={shelf.status} />
              </div>
            )}
          </div>
        </div>
        {book.description && (
          <p className="small" style={{ marginBottom: 0 }}>
            {book.description}
          </p>
        )}
      </article>

      {user ? (
        <div className="card">
          <ShelfButton bookId={book.id} current={shelf?.status} />
        </div>
      ) : (
        <div className="card">
          <p className="muted" style={{ margin: 0 }}>
            <Link href="/signin" style={{ color: "var(--accent)" }}>
              Sign in
            </Link>{" "}
            to track your reading and review this book.
          </p>
        </div>
      )}

      {/* Progress + projection — the PagePace differentiator. */}
      {shelf && progress && (
        <div className="card">
          <div className="spread" style={{ marginBottom: "0.5rem" }}>
            <strong>Your progress</strong>
            <span className="muted small">
              Page {shelf.currentPage} of {book.pageCount}
            </span>
          </div>
          <ProgressBar percent={progress.percentComplete} />
          <div className="stats" style={{ marginTop: "1rem" }}>
            <div className="stat">
              <div className="value">{progress.percentComplete}%</div>
              <div className="label">Complete</div>
            </div>
            <div className="stat">
              <div className="value">{formatDuration(totalTime)}</div>
              <div className="label">Time read</div>
            </div>
            <div className="stat">
              <div className="value">
                {shelf.status === "FINISHED"
                  ? "Done 🎉"
                  : formatDuration(progress.projection.secondsRemaining)}
              </div>
              <div className="label">
                {shelf.status === "FINISHED" ? "Status" : "Est. to finish"}
              </div>
            </div>
          </div>
          {shelf.status !== "FINISHED" &&
            progress.projection.estimatedFinishDate && (
              <p className="muted small" style={{ marginBottom: 0 }}>
                At your pace of {formatPace(progress.projection.pagesPerMinute)},
                you’ll finish around{" "}
                <strong>
                  {formatDate(progress.projection.estimatedFinishDate)}
                </strong>
                .
              </p>
            )}
        </div>
      )}

      {/* Log a session */}
      {shelf && shelf.status !== "FINISHED" && (
        <LogSessionForm
          shelfId={shelf.id}
          currentPage={shelf.currentPage}
          pageCount={book.pageCount}
        />
      )}

      {/* Session history */}
      {shelf && shelf.sessions.length > 0 && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Your sessions</h3>
          <ul className="list-reset">
            {shelf.sessions.map((s) => (
              <li key={s.id} className="spread" style={{ padding: "0.4rem 0" }}>
                <span className="small">
                  Pages {s.startPage}–{s.endPage}
                  {s.note ? ` · ${s.note}` : ""}
                </span>
                <span className="muted small">
                  {formatDuration(s.durationSeconds)} · {formatDate(s.readAt)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Review form */}
      {user && <ReviewForm bookId={book.id} initial={myReview} />}

      {/* Reviews */}
      <h2 style={{ fontSize: "1.2rem", marginTop: "1.5rem" }}>
        Reviews {rating.count > 0 && <span className="muted">({rating.count})</span>}
      </h2>
      {book.reviews.length === 0 ? (
        <div className="card">
          <p className="muted" style={{ margin: 0 }}>
            Be the first to review this book.
          </p>
        </div>
      ) : (
        book.reviews.map((r) => (
          <article className="card" key={r.id}>
            <div className="spread">
              <Link href={`/profile/${r.user.username}`} style={{ fontWeight: 700 }}>
                {r.user.name ?? `@${r.user.username}`}
              </Link>
              <Stars rating={r.rating} />
            </div>
            {r.recommend && (
              <span className="badge finished" style={{ marginTop: "0.4rem" }}>
                👍 Recommends
              </span>
            )}
            {r.body && <p style={{ marginBottom: 0 }}>{r.body}</p>}
          </article>
        ))
      )}
    </>
  );
}
