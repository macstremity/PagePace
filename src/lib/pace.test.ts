import { describe, it, expect } from "vitest";
import {
  pagesInSession,
  computePaceStats,
  projectFinish,
  projectFinishFromSessions,
  percentComplete,
  daysToComplete,
  formatDuration,
  formatPace,
  type SessionInput,
} from "./pace";

describe("pagesInSession", () => {
  it("counts pages covered", () => {
    expect(pagesInSession({ startPage: 10, endPage: 35, durationSeconds: 600 })).toBe(25);
  });

  it("never returns negative pages", () => {
    expect(pagesInSession({ startPage: 50, endPage: 40, durationSeconds: 600 })).toBe(0);
  });
});

describe("computePaceStats", () => {
  it("returns zeroed stats for no sessions", () => {
    const stats = computePaceStats([]);
    expect(stats).toEqual({
      pagesRead: 0,
      secondsSpent: 0,
      pagesPerMinute: 0,
      secondsPerPage: 0,
      sessionCount: 0,
    });
  });

  it("computes pace from totals, weighting long sessions correctly", () => {
    // 30 pages in 30 min (1 ppm) + 10 pages in 30 min (0.33 ppm).
    // Total-based pace = 40 pages / 60 min = 0.667 ppm, NOT the 0.667 mean of rates.
    const sessions: SessionInput[] = [
      { startPage: 0, endPage: 30, durationSeconds: 1800 },
      { startPage: 30, endPage: 40, durationSeconds: 1800 },
    ];
    const stats = computePaceStats(sessions);
    expect(stats.pagesRead).toBe(40);
    expect(stats.secondsSpent).toBe(3600);
    expect(stats.pagesPerMinute).toBeCloseTo(40 / 60, 5);
    expect(stats.secondsPerPage).toBeCloseTo(90, 5);
    expect(stats.sessionCount).toBe(2);
  });

  it("ignores negative durations and backwards page ranges", () => {
    const stats = computePaceStats([
      { startPage: 0, endPage: 20, durationSeconds: 600 },
      { startPage: 20, endPage: 10, durationSeconds: -100 },
    ]);
    expect(stats.pagesRead).toBe(20);
    expect(stats.secondsSpent).toBe(600);
  });
});

describe("projectFinish", () => {
  it("projects remaining time from a known pace", () => {
    // 100 remaining pages at 1 page/min => 100 min => 6000s.
    const now = new Date("2026-06-04T12:00:00Z");
    const projection = projectFinish(300, 200, 1, now);
    expect(projection.pagesRemaining).toBe(100);
    expect(projection.secondsRemaining).toBe(6000);
    expect(projection.estimatedFinishDate).toEqual(new Date("2026-06-04T13:40:00Z"));
  });

  it("returns null estimates when pace is unknown", () => {
    const projection = projectFinish(300, 50, 0);
    expect(projection.pagesRemaining).toBe(250);
    expect(projection.secondsRemaining).toBeNull();
    expect(projection.estimatedFinishDate).toBeNull();
  });

  it("clamps current page to the book length", () => {
    const projection = projectFinish(300, 400, 2);
    expect(projection.pagesRemaining).toBe(0);
    expect(projection.secondsRemaining).toBe(0);
  });
});

describe("projectFinishFromSessions", () => {
  it("infers current page from furthest page reached", () => {
    const now = new Date("2026-06-04T12:00:00Z");
    const sessions: SessionInput[] = [
      { startPage: 0, endPage: 60, durationSeconds: 3600 }, // 60 pages / 60 min = 1 ppm
    ];
    const projection = projectFinishFromSessions(120, sessions, { now });
    expect(projection.pagesRemaining).toBe(60);
    expect(projection.secondsRemaining).toBe(3600);
  });

  it("respects an explicit current page", () => {
    const sessions: SessionInput[] = [
      { startPage: 0, endPage: 60, durationSeconds: 3600 },
    ];
    const projection = projectFinishFromSessions(120, sessions, { currentPage: 100 });
    expect(projection.pagesRemaining).toBe(20);
  });
});

describe("percentComplete", () => {
  it("computes a rounded percentage", () => {
    expect(percentComplete(200, 50)).toBe(25);
    expect(percentComplete(300, 100)).toBe(33.3);
  });

  it("handles edge cases", () => {
    expect(percentComplete(0, 10)).toBe(0);
    expect(percentComplete(200, 400)).toBe(100);
    expect(percentComplete(200, -5)).toBe(0);
  });
});

describe("daysToComplete", () => {
  it("counts inclusive days", () => {
    expect(
      daysToComplete(new Date("2026-06-01T00:00:00Z"), new Date("2026-06-04T00:00:00Z")),
    ).toBe(3);
  });

  it("returns at least one day", () => {
    expect(
      daysToComplete(new Date("2026-06-01T10:00:00Z"), new Date("2026-06-01T11:00:00Z")),
    ).toBe(1);
  });
});

describe("formatDuration", () => {
  it("formats hours, minutes, seconds", () => {
    expect(formatDuration(7500)).toBe("2h 5m");
    expect(formatDuration(150)).toBe("2m");
    expect(formatDuration(45)).toBe("45s");
  });

  it("handles null and non-positive values", () => {
    expect(formatDuration(null)).toBe("—");
    expect(formatDuration(0)).toBe("—");
  });
});

describe("formatPace", () => {
  it("uses pages/min when fast", () => {
    expect(formatPace(1.43)).toBe("1.4 pages/min");
  });

  it("switches to pages/hr when slow", () => {
    expect(formatPace(0.5)).toBe("30 pages/hr");
  });

  it("renders a dash for unknown pace", () => {
    expect(formatPace(0)).toBe("—");
  });
});
