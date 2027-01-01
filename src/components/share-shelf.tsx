"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { db } from "@/lib/local-db";
import { type MyShare, type ShelfSnapshot, getMyShare, shareShelves, shareUrl, stopSharing } from "@/lib/share";
import Icon from "./icons";
import { PageTurn } from "./loading";

/** "Share my shelf": a private link to a read-only copy of the bookcase. */
const ShareShelf = ({ shelves }: { shelves: ShelfSnapshot[] }) => {
  const row = useLiveQuery(() => db.meta.get("account"));
  const account = row?.key === "account" ? row.value : undefined;
  const [open, setOpen] = useState(false);
  const [share, setShare] = useState<MyShare | null | undefined>(undefined);
  const [name, setName] = useState("");
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const accountEmail = account?.email;
  useEffect(() => {
    if (!open || !accountEmail) return;
    let live = true;
    void getMyShare().then((s) => {
      if (!live) return;
      setShare(s);
      if (s) setName(s.displayName);
    });
    return () => {
      live = false;
    };
  }, [open, accountEmail]);

  // Close on Escape or a click outside.
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const click = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", key);
    document.addEventListener("mousedown", click);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("mousedown", click);
    };
  }, [open]);

  const displayName = name || account?.name.split(" ")[0] || "";
  const chosen = shelves.filter((s) => picked[s.label] ?? true);

  const publish = async () => {
    setBusy(true);
    setError(null);
    try {
      setShare(await shareShelves(displayName.trim(), chosen));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    }
    setBusy(false);
  };

  const unpublish = async () => {
    setBusy(true);
    setError(null);
    try {
      await stopSharing();
      setShare(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    }
    setBusy(false);
  };

  const copy = async (url: string) => {
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: `${displayName}’s bookcase`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // The reader closed the share sheet, or the clipboard is blocked: the link is on screen to copy by hand.
    }
  };

  return (
    <div className="relative" ref={box}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 rounded-xl border border-line bg-card px-4 py-2.5 text-sm hover:bg-amber-soft"
      >
        <Icon name="share" size={18} />
        Share my shelf
      </button>

      {open && (
        <div role="dialog" aria-label="Share my shelf" className="absolute right-0 top-full mt-2 z-30 w-[min(92vw,380px)] paper-card p-5 shadow-xl">
          {!account ? (
            <>
              <p className="font-serif text-lg font-semibold">Share your bookcase</p>
              <p className="text-sm text-muted mt-1">Sign in to get a link friends can open to see what you’re reading.</p>
              <Link href="/signin" className="inline-block mt-4 rounded-xl bg-ink text-cream text-sm font-medium px-4 py-2.5">
                Sign in
              </Link>
            </>
          ) : share === undefined ? (
            <div className="flex items-center gap-3 text-sm text-muted" role="status"><PageTurn size={36} /> Checking your link…</div>
          ) : (
            <>
              <p className="font-serif text-lg font-semibold">{share ? "Your shelf is shared" : "Share your bookcase"}</p>
              <p className="text-sm text-muted mt-1">
                Anyone with the link sees the books on the shelves you pick. Never your notes, progress or email.
              </p>

              <label className="block text-sm mt-4">
                <span className="text-muted">Shown as</span>
                <input
                  value={displayName}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={60}
                  className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2"
                />
              </label>

              <fieldset className="mt-3">
                <legend className="text-sm text-muted">Shelves to show</legend>
                <div className="mt-1 space-y-1">
                  {shelves.map((s) => (
                    <label key={s.label} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={picked[s.label] ?? true}
                        onChange={(e) => setPicked((p) => ({ ...p, [s.label]: e.target.checked }))}
                        className="accent-[#8c5f16]"
                      />
                      {s.label} <span className="text-muted">({s.bookIds.length})</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {share && (
                <div className="mt-4 flex items-center gap-2 rounded-lg border border-line bg-paper pl-3 pr-1 py-1">
                  <Icon name="link" size={16} className="text-muted shrink-0" />
                  <input readOnly value={shareUrl(share.token)} onFocus={(e) => e.target.select()} className="flex-1 min-w-0 bg-transparent text-sm" aria-label="Share link" />
                  <button type="button" onClick={() => void copy(shareUrl(share.token))} className="inline-flex items-center gap-1 rounded-md bg-ink text-cream text-xs px-2.5 py-1.5">
                    <Icon name={copied ? "check" : "copy"} size={14} />
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
              )}

              {error && (
                <p role="alert" className="mt-3 rounded-lg bg-[#fbe4df] text-[#8a2a1c] px-3 py-2 text-sm">
                  {error}
                </p>
              )}

              <div className="flex flex-wrap gap-2 mt-4">
                <button
                  type="button"
                  disabled={busy || !displayName.trim() || chosen.length === 0}
                  onClick={() => void publish()}
                  className="rounded-xl bg-amber text-ink text-sm font-medium px-4 py-2.5 disabled:opacity-50"
                >
                  {busy ? "Saving…" : share ? "Update the link" : "Create a link"}
                </button>
                {share && (
                  <>
                    <a href={`/shelves/${share.token}`} target="_blank" rel="noreferrer" className="rounded-xl border border-line px-4 py-2.5 text-sm hover:bg-amber-soft">
                      Preview
                    </a>
                    <button type="button" disabled={busy} onClick={() => void unpublish()} className="rounded-xl px-3 py-2.5 text-sm text-[#8a2a1c] hover:bg-[#fbe4df]">
                      Stop sharing
                    </button>
                  </>
                )}
              </div>
              {share && <p className="text-xs text-muted mt-3">The link shows your shelf as it was when you last updated it.</p>}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default ShareShelf;
