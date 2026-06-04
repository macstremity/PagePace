import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getUserPace } from "@/lib/reading";
import { Cover, StatusBadge } from "@/components/ui";
import { FollowButton } from "@/components/FollowButton";
import { formatDuration, formatPace, percentComplete } from "@/lib/pace";

export const dynamic = "force-dynamic";

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;

  const profile = await prisma.user.findUnique({
    where: { username },
    include: {
      shelves: {
        include: { book: true },
        orderBy: { updatedAt: "desc" },
      },
      _count: { select: { followers: true, following: true } },
    },
  });

  if (!profile) notFound();

  const [me, pace] = await Promise.all([
    getCurrentUser(),
    getUserPace(profile.id),
  ]);

  const isMe = me?.id === profile.id;
  const isFollowing = me
    ? (await prisma.follow.findUnique({
        where: {
          followerId_followingId: {
            followerId: me.id,
            followingId: profile.id,
          },
        },
      })) !== null
    : false;

  const finishedCount = profile.shelves.filter(
    (s) => s.status === "FINISHED",
  ).length;

  return (
    <>
      <section className="card">
        <div className="spread">
          <div>
            <h1 style={{ fontSize: "1.5rem", margin: "0 0 0.2rem" }}>
              {profile.name ?? `@${profile.username}`}
            </h1>
            <div className="muted">@{profile.username}</div>
            <div className="muted small" style={{ marginTop: "0.3rem" }}>
              {profile._count.followers} followers · {profile._count.following}{" "}
              following
            </div>
            {profile.bio && <p style={{ marginBottom: 0 }}>{profile.bio}</p>}
          </div>
          {me && !isMe && (
            <FollowButton username={profile.username} following={isFollowing} />
          )}
        </div>

        <div className="stats" style={{ marginTop: "1.25rem" }}>
          <div className="stat">
            <div className="value">{finishedCount}</div>
            <div className="label">Books finished</div>
          </div>
          <div className="stat">
            <div className="value">{pace.pagesRead}</div>
            <div className="label">Pages read</div>
          </div>
          <div className="stat">
            <div className="value">{formatDuration(pace.secondsSpent)}</div>
            <div className="label">Time read</div>
          </div>
        </div>
        <p className="muted small" style={{ textAlign: "center", marginBottom: 0 }}>
          Average pace: <strong>{formatPace(pace.pagesPerMinute)}</strong>
          {pace.sessionCount > 0 && <> across {pace.sessionCount} sessions</>}
        </p>
      </section>

      <h2 style={{ fontSize: "1.2rem" }}>Shelf</h2>
      {profile.shelves.length === 0 ? (
        <div className="card">
          <p className="muted" style={{ margin: 0 }}>
            {isMe ? "You haven’t" : `@${profile.username} hasn’t`} added any books
            yet.
          </p>
        </div>
      ) : (
        profile.shelves.map((shelf) => (
          <Link href={`/books/${shelf.book.id}`} key={shelf.id}>
            <article className="card">
              <div className="row">
                <Cover title={shelf.book.title} url={shelf.book.coverUrl} />
                <div style={{ flex: 1 }}>
                  <div className="spread">
                    <strong>{shelf.book.title}</strong>
                    <StatusBadge status={shelf.status} />
                  </div>
                  <div className="muted small">{shelf.book.author}</div>
                  {shelf.status === "READING" && (
                    <div className="muted small" style={{ marginTop: "0.3rem" }}>
                      {percentComplete(shelf.book.pageCount, shelf.currentPage)}%
                      · page {shelf.currentPage} of {shelf.book.pageCount}
                    </div>
                  )}
                </div>
              </div>
            </article>
          </Link>
        ))
      )}
    </>
  );
}
