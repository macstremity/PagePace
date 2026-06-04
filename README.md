# PagePace

**Track your reading like Strava tracks your runs.** PagePace combines the
social cataloging of GoodReads with the activity-tracking of Strava: log
reading sessions, watch your pace, get a projected finish date for every book,
review and recommend titles, and follow other readers' progress.

This repository is a **working MVP foundation** — a runnable Next.js app with a
Postgres-backed data model, the core pace/projection engine (unit tested), a
JSON API, and the key screens.

## Features in this MVP

- **Reading sessions** — log a page range and duration (with a built-in
  stopwatch), the Strava "activity" of PagePace. Sessions roll up into your
  progress automatically.
- **Pace & finish projections** — PagePace computes your pages/minute from your
  history and estimates *how long until you finish* and *what date* you'll get
  there. (`src/lib/pace.ts`)
- **Books & reviews** — add books, rate 1–5 stars, write reviews, and flag
  recommendations.
- **Social feed** — a chronological feed of reading sessions from you and the
  readers you follow.
- **Profiles** — per-reader stats: books finished, pages read, time read, and
  average pace.

## Tech stack

- **Next.js 15** (App Router) + **React 19** + **TypeScript** — one codebase for
  the web UI and the JSON API.
- **Prisma** + **PostgreSQL** — type-safe data layer.
- **Zod** — request validation.
- **Vitest** — unit tests for the pace engine.

The UI consumes the same `/api/*` routes a future **mobile client** would use,
so the app is structured "web + mobile-ready" from day one.

## Getting started

### 1. Prerequisites

- Node.js 20+ and a running PostgreSQL instance.

### 2. Configure the database

Copy the example env file and point it at your Postgres instance:

```bash
cp .env.example .env
# edit DATABASE_URL if needed
```

The default expects a database reachable at:

```
postgresql://pagepace:pagepace@localhost:5432/pagepace
```

To create that locally:

```bash
createuser pagepace --pwprompt --createdb   # password: pagepace
createdb pagepace -O pagepace
```

### 3. Install, migrate, seed

```bash
npm install
npm run db:push     # create tables from prisma/schema.prisma
npm run db:seed     # load sample readers, books, sessions, reviews
```

### 4. Run

```bash
npm run dev
# open http://localhost:3000
```

Sign in as a seeded reader (e.g. **@ada**) from the Sign in page, open a book,
and log a reading session to see your pace and projected finish update live.

## Useful scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` / `npm start` | Production build / serve |
| `npm test` | Run the pace-engine unit tests |
| `npm run typecheck` | Type-check without emitting |
| `npm run db:push` | Sync schema to the database |
| `npm run db:seed` | Reset + seed sample data |
| `npm run db:studio` | Open Prisma Studio |

## Project structure

```
prisma/
  schema.prisma        Data model: User, Book, Shelf, ReadingSession, Review, Follow
  seed.ts              Sample data
src/
  lib/
    pace.ts            Pure pace/projection engine (unit tested)
    pace.test.ts       Tests for the engine
    reading.ts         DB-backed services (pace, progress, feed, logging)
    db.ts              Prisma client singleton
    auth.ts            Cookie-based current-user (MVP placeholder for real auth)
    api.ts / client.ts API helpers (server / client)
    format.ts          Date/time formatting
  app/
    page.tsx           Reading feed (home)
    books/             Browse + book detail (progress, projection, sessions)
    profile/[username] Reader profile + stats
    signin/            Passwordless demo sign-in
    api/               JSON API routes
  components/          UI + interactive client components
```

## Data model

- **User** — a reader, with a self-referential **Follow** graph.
- **Book** — catalog entry (title, author, page count, cover).
- **Shelf** — a user's relationship to a book (want-to-read / reading /
  finished / DNF) plus aggregate progress (`currentPage`).
- **ReadingSession** — one logged session (page range + duration). The Strava
  "activity"; rolls up into its Shelf.
- **Review** — 1–5 star rating, body, and a `recommend` flag.

## How projections work

`computePaceStats` aggregates all of a reader's sessions into a pages-per-minute
rate (weighted by total time, so long sessions count correctly). `projectFinish`
applies that rate to the pages remaining in a book to estimate the time and date
of completion. A reader with no history yet falls back to their pace on the
current book. See `src/lib/pace.ts` and its tests.

## Notable MVP simplifications

These are intentional seams for the next iteration, not finished features:

- **Auth is passwordless** (a `pp_uid` cookie). Swap `src/lib/auth.ts` for
  NextAuth/Clerk/etc. without touching the rest of the app.
- **Books are added manually**; a real build would integrate the Open Library
  or Google Books API for search and metadata.
- **No pagination** on feeds/lists yet.

## License

MIT
