/**
 * Database-backed reading services.
 *
 * These wrap the pure functions in `pace.ts` with Prisma queries so the API
 * routes and server components share one source of truth for stats.
 */
import { prisma } from "./db";
import {
  computePaceStats,
  projectFinish,
  percentComplete,
  type PaceStats,
  type FinishProjection,
} from "./pace";
import type { ShelfStatus } from "@prisma/client";

/**
 * A reader's overall pace, computed from every session they've logged.
 * This is the pace PagePace uses to project finish times for in-progress books.
 */
export async function getUserPace(userId: string): Promise<PaceStats> {
  const sessions = await prisma.readingSession.findMany({
    where: { userId },
    select: { startPage: true, endPage: true, durationSeconds: true },
  });
  return computePaceStats(sessions);
}

export interface ShelfProgress {
  percentComplete: number;
  projection: FinishProjection;
}

/**
 * Progress for a single shelf entry, projecting the finish from the reader's
 * overall pace (falling back to their pace on this specific book if they have
 * no broader history yet).
 */
export async function getShelfProgress(
  shelfId: string,
  pageCount: number,
  currentPage: number,
  userId: string,
): Promise<ShelfProgress> {
  const overall = await getUserPace(userId);
  let pace = overall.pagesPerMinute;

  if (pace <= 0) {
    const onThisBook = await prisma.readingSession.findMany({
      where: { shelfId },
      select: { startPage: true, endPage: true, durationSeconds: true },
    });
    pace = computePaceStats(onThisBook).pagesPerMinute;
  }

  return {
    percentComplete: percentComplete(pageCount, currentPage),
    projection: projectFinish(pageCount, currentPage, pace),
  };
}

/**
 * Record a reading session and roll its progress up into the shelf:
 * advance the current page, flip WANT_TO_READ -> READING, and stamp
 * startedAt / finishedAt as milestones are crossed.
 */
export async function logSession(params: {
  userId: string;
  shelfId: string;
  startPage: number;
  endPage: number;
  durationSeconds: number;
  note?: string;
  readAt?: Date;
}) {
  const shelf = await prisma.shelf.findUnique({
    where: { id: params.shelfId },
    include: { book: true },
  });
  if (!shelf || shelf.userId !== params.userId) {
    throw new Error("Shelf not found");
  }

  const readAt = params.readAt ?? new Date();
  const newCurrentPage = Math.min(
    Math.max(shelf.currentPage, params.endPage),
    shelf.book.pageCount,
  );
  const finished = newCurrentPage >= shelf.book.pageCount;

  const status: ShelfStatus = finished ? "FINISHED" : "READING";

  const [session] = await prisma.$transaction([
    prisma.readingSession.create({
      data: {
        userId: params.userId,
        shelfId: params.shelfId,
        startPage: params.startPage,
        endPage: params.endPage,
        durationSeconds: params.durationSeconds,
        note: params.note,
        readAt,
      },
    }),
    prisma.shelf.update({
      where: { id: params.shelfId },
      data: {
        currentPage: newCurrentPage,
        status,
        startedAt: shelf.startedAt ?? readAt,
        finishedAt: finished ? (shelf.finishedAt ?? readAt) : null,
      },
    }),
  ]);

  return session;
}

export interface BookRatingSummary {
  average: number | null;
  count: number;
  recommendCount: number;
}

export async function getBookRating(bookId: string): Promise<BookRatingSummary> {
  const [agg, recommendCount] = await Promise.all([
    prisma.review.aggregate({
      where: { bookId },
      _avg: { rating: true },
      _count: { _all: true },
    }),
    prisma.review.count({ where: { bookId, recommend: true } }),
  ]);

  return {
    average: agg._avg.rating ? Math.round(agg._avg.rating * 10) / 10 : null,
    count: agg._count._all,
    recommendCount,
  };
}

/**
 * The Strava-style activity feed: recent sessions from a set of users
 * (the people `userId` follows, plus themselves). When `userId` is null or
 * follows nobody, falls back to a global feed so the app is never empty.
 */
export async function getFeed(userId: string | null, limit = 30) {
  let authorIds: string[] | undefined;

  if (userId) {
    const follows = await prisma.follow.findMany({
      where: { followerId: userId },
      select: { followingId: true },
    });
    if (follows.length > 0) {
      authorIds = [...follows.map((f) => f.followingId), userId];
    }
  }

  return prisma.readingSession.findMany({
    where: authorIds ? { userId: { in: authorIds } } : {},
    orderBy: { readAt: "desc" },
    take: limit,
    include: {
      user: { select: { username: true, name: true, avatarUrl: true } },
      shelf: { include: { book: true } },
    },
  });
}
