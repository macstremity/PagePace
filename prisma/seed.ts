/**
 * Seeds PagePace with sample readers, books, reading sessions and reviews so
 * the app is immediately explorable. Safe to re-run: it clears existing data
 * first.
 */
import { PrismaClient } from "@prisma/client";
import { logSession } from "../src/lib/reading";

const prisma = new PrismaClient();

async function main() {
  console.log("Clearing existing data…");
  await prisma.readingSession.deleteMany();
  await prisma.review.deleteMany();
  await prisma.follow.deleteMany();
  await prisma.shelf.deleteMany();
  await prisma.book.deleteMany();
  await prisma.user.deleteMany();

  console.log("Creating readers…");
  const ada = await prisma.user.create({
    data: {
      username: "ada",
      email: "ada@example.com",
      name: "Ada Reads",
      bio: "Sci-fi and systems. 60 books/year goal.",
    },
  });
  const milo = await prisma.user.create({
    data: {
      username: "milo",
      email: "milo@example.com",
      name: "Milo",
      bio: "Slow reader, deep notes.",
    },
  });
  const june = await prisma.user.create({
    data: {
      username: "june",
      email: "june@example.com",
      name: "June P.",
      bio: "Literary fiction & long walks.",
    },
  });

  console.log("Creating books…");
  const dune = await prisma.book.create({
    data: {
      title: "Dune",
      author: "Frank Herbert",
      pageCount: 412,
      description: "Paul Atreides and the desert planet Arrakis.",
    },
  });
  const pragmatic = await prisma.book.create({
    data: {
      title: "The Pragmatic Programmer",
      author: "Hunt & Thomas",
      pageCount: 352,
      description: "Your journey to mastery.",
    },
  });
  const cleanCode = await prisma.book.create({
    data: {
      title: "Project Hail Mary",
      author: "Andy Weir",
      pageCount: 496,
      description: "A lone astronaut must save the earth.",
    },
  });

  console.log("Building shelves…");
  // Ada is reading Dune.
  const adaDune = await prisma.shelf.create({
    data: { userId: ada.id, bookId: dune.id, status: "READING" },
  });
  // Ada finished Project Hail Mary.
  const adaHail = await prisma.shelf.create({
    data: { userId: ada.id, bookId: cleanCode.id, status: "READING" },
  });
  // Milo is reading The Pragmatic Programmer.
  const miloPrag = await prisma.shelf.create({
    data: { userId: milo.id, bookId: pragmatic.id, status: "READING" },
  });
  // June wants to read Dune.
  await prisma.shelf.create({
    data: { userId: june.id, bookId: dune.id, status: "WANT_TO_READ" },
  });

  console.log("Logging reading sessions…");
  // Ada's pace on Dune: brisk.
  await logSession({ userId: ada.id, shelfId: adaDune.id, startPage: 0, endPage: 42, durationSeconds: 1800 });
  await logSession({ userId: ada.id, shelfId: adaDune.id, startPage: 42, endPage: 95, durationSeconds: 2400, note: "Couldn't put it down." });
  // Ada powers through Project Hail Mary.
  await logSession({ userId: ada.id, shelfId: adaHail.id, startPage: 0, endPage: 120, durationSeconds: 3900, note: "What a hook." });
  // Milo reads slowly and takes notes.
  await logSession({ userId: milo.id, shelfId: miloPrag.id, startPage: 0, endPage: 18, durationSeconds: 2700, note: "Tip 1–6, lots of margin notes." });

  console.log("Adding reviews…");
  await prisma.review.create({
    data: { userId: ada.id, bookId: cleanCode.id, rating: 5, recommend: true, body: "Best page-turner I’ve read this year." },
  });
  await prisma.review.create({
    data: { userId: milo.id, bookId: pragmatic.id, rating: 4, recommend: true, body: "Timeless advice, still relevant." },
  });

  console.log("Wiring up follows…");
  await prisma.follow.createMany({
    data: [
      { followerId: june.id, followingId: ada.id },
      { followerId: milo.id, followingId: ada.id },
      { followerId: ada.id, followingId: milo.id },
    ],
  });

  console.log("✅ Seed complete. Try signing in as @ada.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
