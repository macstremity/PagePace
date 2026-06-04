"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { postJSON } from "@/lib/client";

/**
 * Logs a reading session for a shelf. Includes a live stopwatch (Strava-style
 * "record") as well as manual entry, and pre-fills the start page from the
 * reader's current progress.
 */
export function LogSessionForm({
  shelfId,
  currentPage,
  pageCount,
}: {
  shelfId: string;
  currentPage: number;
  pageCount: number;
}) {
  const router = useRouter();
  const [startPage, setStartPage] = useState(String(currentPage));
  const [endPage, setEndPage] = useState("");
  const [minutes, setMinutes] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Stopwatch state.
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0); // seconds
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      if (startRef.current !== null) {
        setElapsed(Math.floor((Date.now() - startRef.current) / 1000));
      }
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  function toggleTimer() {
    if (running) {
      setRunning(false);
      // Carry the elapsed time into the manual minutes field.
      setMinutes(((elapsed / 60) || 0).toFixed(1));
    } else {
      startRef.current = Date.now() - elapsed * 1000;
      setRunning(true);
    }
  }

  function resetTimer() {
    setRunning(false);
    setElapsed(0);
    startRef.current = null;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    // Prefer the running stopwatch; otherwise use the manual minutes field.
    const durationSeconds = running
      ? elapsed
      : Math.round(parseFloat(minutes || "0") * 60);

    try {
      await postJSON("/api/sessions", {
        shelfId,
        startPage: Number(startPage),
        endPage: Number(endPage),
        durationSeconds,
        note: note.trim() || undefined,
      });
      resetTimer();
      setEndPage("");
      setNote("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not log session");
    } finally {
      setBusy(false);
    }
  }

  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  return (
    <form className="card" onSubmit={submit}>
      <h3 style={{ marginTop: 0 }}>Log a reading session</h3>

      <div className="spread" style={{ marginBottom: "0.75rem" }}>
        <div style={{ fontVariantNumeric: "tabular-nums", fontSize: "1.6rem", fontWeight: 800 }}>
          {mm}:{ss}
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button type="button" className="btn" onClick={toggleTimer}>
            {running ? "Pause" : elapsed > 0 ? "Resume" : "Start timer"}
          </button>
          {elapsed > 0 && (
            <button type="button" className="btn btn-ghost" onClick={resetTimer}>
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="row">
        <div className="field" style={{ flex: 1 }}>
          <label htmlFor="startPage">Start page</label>
          <input
            id="startPage"
            type="number"
            min={0}
            max={pageCount}
            value={startPage}
            onChange={(e) => setStartPage(e.target.value)}
            required
          />
        </div>
        <div className="field" style={{ flex: 1 }}>
          <label htmlFor="endPage">End page</label>
          <input
            id="endPage"
            type="number"
            min={0}
            max={pageCount}
            value={endPage}
            onChange={(e) => setEndPage(e.target.value)}
            required
          />
        </div>
        <div className="field" style={{ flex: 1 }}>
          <label htmlFor="minutes">Minutes</label>
          <input
            id="minutes"
            type="number"
            min={0}
            step="0.5"
            placeholder={running ? "(timer)" : ""}
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            disabled={running}
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor="note">Note (optional)</label>
        <input
          id="note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="How was this stretch?"
        />
      </div>

      <button className="btn" type="submit" disabled={busy}>
        {busy ? "Saving…" : "Save session"}
      </button>
      {error && <div className="error">{error}</div>}
    </form>
  );
}
