import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "PagePace — track your reading",
  description:
    "Track your reading like Strava tracks your runs. Review books, follow friends, and get projected finish times from your reading pace.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  return (
    <html lang="en">
      <body>
        <nav className="nav">
          <div className="nav-inner">
            <Link href="/" className="brand">
              Page<span className="dot">·</span>Pace
            </Link>
            <div className="nav-links">
              <Link href="/">Feed</Link>
              <Link href="/books">Books</Link>
              {user ? (
                <Link href={`/profile/${user.username}`}>
                  @{user.username}
                </Link>
              ) : (
                <Link href="/signin">Sign in</Link>
              )}
            </div>
          </div>
        </nav>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
