"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { postJSON } from "@/lib/client";

export function ReviewForm({
  bookId,
  initial,
}: {
  bookId: string;
  initial?: { rating: number; body: string | null; recommend: boolean } | null;
}) {
  const router = useRouter();
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [body, setBody] = useState(initial?.body ?? "");
  const [recommend, setRecommend] = useState(initial?.recommend ?? false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (rating < 1) {
      setError("Pick a star rating first");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await postJSON("/api/reviews", {
        bookId,
        rating,
        body: body.trim() || undefined,
        recommend,
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save review");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h3 style={{ marginTop: 0 }}>{initial ? "Edit your review" : "Write a review"}</h3>

      <div className="field">
        <label>Rating</label>
        <div style={{ fontSize: "1.6rem", cursor: "pointer", color: "var(--gold)" }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <span
              key={n}
              onClick={() => setRating(n)}
              onMouseEnter={() => setHover(n)}
              onMouseLeave={() => setHover(0)}
              role="button"
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
            >
              {(hover || rating) >= n ? "★" : "☆"}
            </span>
          ))}
        </div>
      </div>

      <div className="field">
        <label htmlFor="body">Review</label>
        <textarea
          id="body"
          rows={4}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="What did you think?"
        />
      </div>

      <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
        <input
          type="checkbox"
          style={{ width: "auto" }}
          checked={recommend}
          onChange={(e) => setRecommend(e.target.checked)}
        />
        Recommend this book to people who follow me
      </label>

      <button className="btn" type="submit" disabled={busy} style={{ marginTop: "0.75rem" }}>
        {busy ? "Saving…" : initial ? "Update review" : "Post review"}
      </button>
      {error && <div className="error">{error}</div>}
    </form>
  );
}
