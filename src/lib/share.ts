export type ShelfSnapshot = { label: string; bookIds: number[] };
export type MyShare = { token: string; displayName: string; updatedAt: string };

const json = { "Content-Type": "application/json", Accept: "application/json" };

/** The reader's current share, null if not shared, or undefined when signed out or offline. */
export async function getMyShare(): Promise<MyShare | null | undefined> {
  const res = await fetch("/api/shelf/share", { credentials: "same-origin", headers: json }).catch(() => null);
  if (!res || res.status === 401) return undefined;
  if (res.status === 404) return null;
  return res.ok ? ((await res.json()) as MyShare) : undefined;
}

export async function shareShelves(displayName: string, shelves: ShelfSnapshot[]): Promise<MyShare> {
  const res = await fetch("/api/shelf/share", {
    method: "PUT",
    credentials: "same-origin",
    headers: json,
    body: JSON.stringify({ displayName, shelves }),
  }).catch(() => null);
  const data = res ? await res.json().catch(() => ({})) : {};
  if (!res?.ok) throw new Error(data.error ?? "We could not reach Bookworm. Check your connection and try again.");
  return data as MyShare;
}

export async function stopSharing(): Promise<void> {
  const res = await fetch("/api/shelf/share", { method: "DELETE", credentials: "same-origin", headers: json }).catch(() => null);
  if (!res?.ok) throw new Error("We could not stop sharing just now. Try again in a moment.");
}

export const shareUrl = (token: string) => `${window.location.origin}/shelves/${token}`;
