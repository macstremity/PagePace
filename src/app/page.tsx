import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getFeed } from "@/lib/reading";
import { Cover } from "@/components/ui";
import { formatDuration, formatPace, pagesInSession } from "@/lib/pace";
import { timeAgo } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function FeedPage() {
  const user = await getCurrentUser();
  const sessions = await getFeed(user?.id ?? null);

  return (
    <>
      <section className="hero">
        <h1>Your reading feed</h1>
        <p className="muted">
          {user
            ? "Reading sessions from you and the readers you follow."
            : "Recent reading sessions from the PagePace community. Sign in to follow readers and track your own pace."}
        </p>
        {!user && (
          <Link href="/signin" className="btn" style={{ marginTop: "0.5rem" }}>
            Sign in to start tracking
          </Link>
        )}
      </section>

      {sessions.length === 0 ? (
        <div className="card">
          <p className="muted">
            No reading sessions yet. Head to{" "}
            <Link href="/books" style={{ color: "var(--accent)" }}>
              Books
            </Link>{" "}
            to add a title and log your first session.
          </p>
        </div>
      ) : (
        sessions.map((s) => {
          const pages = pagesInSession(s);
          const ppm = s.durationSeconds > 0 ? pages / (s.durationSeconds / 60) : 0;
          return (
            <article className="card" key={s.id}>
              <div className="spread" style={{ marginBottom: "0.6rem" }}>
                <Link
                  href={`/profile/${s.user.username}`}
                  style={{ fontWeight: 700 }}
                >
                  {s.user.name ?? `@${s.user.username}`}
                </Link>
                <span className="muted small">{timeAgo(s.readAt)}</span>
              </div>
              <div className="row">
                <Link href={`/books/${s.shelf.book.id}`}>
                  <Cover title={s.shelf.book.title} url={s.shelf.book.coverUrl} />
                </Link>
                <div style={{ flex: 1 }}>
                  <Link href={`/books/${s.shelf.book.id}`}>
                    <strong>{s.shelf.book.title}</strong>
                  </Link>
                  <div className="muted small">{s.shelf.book.author}</div>
                  <div className="muted small">
                    Pages {s.startPage}–{s.endPage}
                  </div>
                  {s.note && <p style={{ margin: "0.5rem 0 0" }}>{s.note}</p>}
                  <div className="stats" style={{ marginTop: "0.75rem" }}>
                    <div className="stat">
                      <div className="value">{pages}</div>
                      <div className="label">Pages</div>
                    </div>
                    <div className="stat">
                      <div className="value">{formatDuration(s.durationSeconds)}</div>
                      <div className="label">Time</div>
                    </div>
                    <div className="stat">
                      <div className="value">{formatPace(ppm)}</div>
                      <div className="label">Pace</div>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          );
        })
      )}
    </>
  );
}
