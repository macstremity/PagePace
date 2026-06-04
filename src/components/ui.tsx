import type { ShelfStatus } from "@prisma/client";

/** Book cover with a graceful placeholder when no image is available. */
export function Cover({
  title,
  url,
  large = false,
}: {
  title: string;
  url?: string | null;
  large?: boolean;
}) {
  const className = large ? "cover cover-lg" : "cover";
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={className} src={url} alt={`Cover of ${title}`} />;
  }
  return <div className={className}>{title}</div>;
}

/** Five-star rating display. */
export function Stars({ rating }: { rating: number }) {
  const full = Math.round(rating);
  return (
    <span className="stars" aria-label={`${rating} out of 5 stars`}>
      {"★".repeat(full)}
      <span className="muted">{"★".repeat(Math.max(0, 5 - full))}</span>
    </span>
  );
}

const STATUS_LABELS: Record<ShelfStatus, string> = {
  WANT_TO_READ: "Want to read",
  READING: "Reading",
  FINISHED: "Finished",
  DID_NOT_FINISH: "Did not finish",
};

export function StatusBadge({ status }: { status: ShelfStatus }) {
  const cls =
    status === "READING" ? "reading" : status === "FINISHED" ? "finished" : "";
  return <span className={`badge ${cls}`}>{STATUS_LABELS[status]}</span>;
}

export function ProgressBar({ percent }: { percent: number }) {
  return (
    <div className="progress" role="progressbar" aria-valuenow={percent}>
      <span style={{ width: `${Math.min(100, Math.max(0, percent))}%` }} />
    </div>
  );
}
