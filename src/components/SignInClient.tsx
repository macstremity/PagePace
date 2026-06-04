"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { postJSON } from "@/lib/client";

type DemoUser = { username: string; name: string | null };

export function SignInClient({ users }: { users: DemoUser[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // New-account fields.
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  async function signIn(uname: string) {
    setBusy(true);
    setError(null);
    try {
      const { user } = await postJSON<{ user: { username: string } }>(
        "/api/auth",
        { username: uname },
      );
      router.push(`/profile/${user.username}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in");
      setBusy(false);
    }
  }

  async function createAccount(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { user } = await postJSON<{ user: { username: string } }>(
        "/api/users",
        {
          username: username.trim(),
          name: name.trim() || undefined,
          email: email.trim(),
        },
      );
      router.push(`/profile/${user.username}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create account");
      setBusy(false);
    }
  }

  return (
    <>
      {users.length > 0 && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Continue as</h3>
          <ul className="list-reset">
            {users.map((u) => (
              <li key={u.username} className="spread" style={{ padding: "0.35rem 0" }}>
                <span>
                  {u.name ?? `@${u.username}`}{" "}
                  <span className="muted small">@{u.username}</span>
                </span>
                <button
                  className="btn btn-ghost"
                  disabled={busy}
                  onClick={() => signIn(u.username)}
                >
                  Sign in
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <form className="card" onSubmit={createAccount}>
        <h3 style={{ marginTop: 0 }}>Create a new reader</h3>
        <div className="field">
          <label htmlFor="username">Username</label>
          <input
            id="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="name">Display name (optional)</label>
          <input id="name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <button className="btn" type="submit" disabled={busy}>
          {busy ? "Creating…" : "Create & sign in"}
        </button>
        {error && <div className="error">{error}</div>}
      </form>
    </>
  );
}
