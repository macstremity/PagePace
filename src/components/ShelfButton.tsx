"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { postJSON } from "@/lib/client";

type Status = "WANT_TO_READ" | "READING" | "FINISHED" | "DID_NOT_FINISH";

const OPTIONS: { value: Status; label: string }[] = [
  { value: "WANT_TO_READ", label: "Want to read" },
  { value: "READING", label: "Currently reading" },
  { value: "FINISHED", label: "Finished" },
  { value: "DID_NOT_FINISH", label: "Did not finish" },
];

export function ShelfButton({
  bookId,
  current,
}: {
  bookId: string;
  current?: Status | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function setStatus(status: Status) {
    setBusy(true);
    setError(null);
    try {
      await postJSON("/api/shelves", { bookId, status });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <label htmlFor="shelf-status">On your shelf</label>
      <select
        id="shelf-status"
        value={current ?? ""}
        disabled={busy}
        onChange={(e) => setStatus(e.target.value as Status)}
      >
        <option value="" disabled>
          Add to shelf…
        </option>
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error && <div className="error">{error}</div>}
    </div>
  );
}
