/**
 * PagePace reading-pace engine.
 *
 * Pure, dependency-free functions that turn raw reading sessions into the
 * stats PagePace surfaces: pace (pages/min), time spent, and—most
 * importantly—projected time to finish a book based on a reader's own speed.
 *
 * Everything here is deliberately side-effect free so it can be unit tested
 * and reused by both the web app and a future mobile client.
 */

/** A single reading session, reduced to the fields the engine needs. */
export interface SessionInput {
  startPage: number;
  endPage: number;
  durationSeconds: number;
  readAt?: Date | string;
}

/** Stats describing a reader's pace, derived from one or more sessions. */
export interface PaceStats {
  /** Total pages read across all sessions (clamped at >= 0). */
  pagesRead: number;
  /** Total time spent reading, in seconds. */
  secondsSpent: number;
  /** Average pages per minute. 0 when no time has been recorded. */
  pagesPerMinute: number;
  /** Average seconds spent per page. 0 when no pages have been read. */
  secondsPerPage: number;
  /** Number of sessions counted. */
  sessionCount: number;
}

/** A projection of how long it will take a reader to finish a book. */
export interface FinishProjection {
  /** Pages remaining until the book is done (>= 0). */
  pagesRemaining: number;
  /** Estimated seconds to finish, or null if pace is unknown. */
  secondsRemaining: number | null;
  /** Estimated wall-clock completion date, or null if pace is unknown. */
  estimatedFinishDate: Date | null;
  /** The pages-per-minute used for the projection. */
  pagesPerMinute: number;
}

const MINUTE_SECONDS = 60;

/** Pages covered in a session, never negative. */
export function pagesInSession(session: SessionInput): number {
  return Math.max(0, session.endPage - session.startPage);
}

/**
 * Aggregate a reader's sessions into pace stats.
 *
 * Pace is computed from totals (total pages / total time) rather than
 * averaging per-session rates, so long sessions are weighted correctly.
 */
export function computePaceStats(sessions: SessionInput[]): PaceStats {
  let pagesRead = 0;
  let secondsSpent = 0;

  for (const session of sessions) {
    pagesRead += pagesInSession(session);
    secondsSpent += Math.max(0, session.durationSeconds);
  }

  const minutes = secondsSpent / MINUTE_SECONDS;
  const pagesPerMinute = minutes > 0 ? pagesRead / minutes : 0;
  const secondsPerPage = pagesRead > 0 ? secondsSpent / pagesRead : 0;

  return {
    pagesRead,
    secondsSpent,
    pagesPerMinute,
    secondsPerPage,
    sessionCount: sessions.length,
  };
}

/**
 * Project how long it will take to finish a book.
 *
 * @param pageCount   total pages in the book
 * @param currentPage the page the reader is currently on
 * @param pagesPerMinute the reader's pace (e.g. from {@link computePaceStats})
 * @param now         reference time for the completion-date estimate
 */
export function projectFinish(
  pageCount: number,
  currentPage: number,
  pagesPerMinute: number,
  now: Date = new Date(),
): FinishProjection {
  const clampedPage = Math.min(Math.max(0, currentPage), pageCount);
  const pagesRemaining = Math.max(0, pageCount - clampedPage);

  if (pagesPerMinute <= 0) {
    return {
      pagesRemaining,
      secondsRemaining: null,
      estimatedFinishDate: null,
      pagesPerMinute,
    };
  }

  const minutesRemaining = pagesRemaining / pagesPerMinute;
  const secondsRemaining = Math.round(minutesRemaining * MINUTE_SECONDS);
  const estimatedFinishDate = new Date(now.getTime() + secondsRemaining * 1000);

  return { pagesRemaining, secondsRemaining, estimatedFinishDate, pagesPerMinute };
}

/**
 * Convenience: derive pace from sessions and project the finish in one call.
 * The reader's current page is inferred from the furthest page reached when
 * not supplied explicitly.
 */
export function projectFinishFromSessions(
  pageCount: number,
  sessions: SessionInput[],
  options: { currentPage?: number; now?: Date } = {},
): FinishProjection {
  const stats = computePaceStats(sessions);
  const furthestPage = sessions.reduce(
    (max, s) => Math.max(max, s.endPage),
    0,
  );
  const currentPage = options.currentPage ?? furthestPage;
  return projectFinish(pageCount, currentPage, stats.pagesPerMinute, options.now);
}

/** Percentage (0..100) of a book completed. */
export function percentComplete(pageCount: number, currentPage: number): number {
  if (pageCount <= 0) return 0;
  const clamped = Math.min(Math.max(0, currentPage), pageCount);
  return Math.round((clamped / pageCount) * 1000) / 10;
}

/** Calendar days (inclusive) between starting and finishing a book. */
export function daysToComplete(startedAt: Date, finishedAt: Date): number {
  const ms = finishedAt.getTime() - startedAt.getTime();
  if (ms <= 0) return 1;
  return Math.max(1, Math.ceil(ms / (1000 * 60 * 60 * 24)));
}

/** Human-friendly duration, e.g. "2h 5m" or "45s". */
export function formatDuration(totalSeconds: number | null): string {
  if (totalSeconds === null || !Number.isFinite(totalSeconds) || totalSeconds <= 0) {
    return "—";
  }
  const seconds = Math.round(totalSeconds);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  return `${secs}s`;
}

/** Human-friendly pace, e.g. "1.4 pages/min" or "32 pages/hr" when slow. */
export function formatPace(pagesPerMinute: number): string {
  if (pagesPerMinute <= 0) return "—";
  if (pagesPerMinute >= 1) {
    return `${Math.round(pagesPerMinute * 10) / 10} pages/min`;
  }
  const perHour = Math.round(pagesPerMinute * 60);
  return `${perHour} pages/hr`;
}
