"use client";

/** POST JSON to an API route and unwrap the `{ data }` / `{ error }` envelope. */
export async function postJSON<T = unknown>(
  url: string,
  body: unknown,
  method = "POST",
): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.error ?? `Request failed (${res.status})`);
  }
  return json.data as T;
}
