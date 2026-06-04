import { prisma } from "@/lib/db";
import { SignInClient } from "@/components/SignInClient";

export const dynamic = "force-dynamic";

export default async function SignInPage() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    select: { username: true, name: true },
    take: 50,
  });

  return (
    <>
      <section className="hero">
        <h1>Sign in to PagePace</h1>
        <p className="muted">
          This MVP uses passwordless, demo-style accounts. Pick an existing
          reader or create a new one.
        </p>
      </section>
      <SignInClient users={users} />
    </>
  );
}
