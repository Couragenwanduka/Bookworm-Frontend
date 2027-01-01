"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signOut } from "@/lib/account";
import { db } from "@/lib/local-db";
import { type SyncState, onSyncState } from "@/lib/sync";

const STATE_TEXT: Record<SyncState, string> = {
  idle: "Notes saved to your account",
  syncing: "Saving notes…",
  offline: "Offline. Notes will sync when you are back.",
  error: "Could not sync just now. We will try again.",
};

const AccountMenu = ({ tone = "dark" }: { tone?: "dark" | "light" }) => {
  const light = tone === "light";
  const row = useLiveQuery(() => db.meta.get("account"));
  const account = row?.key === "account" ? row.value : undefined;
  const [open, setOpen] = useState(false);
  const [sync, setSync] = useState<SyncState>("idle");
  const [leaving, setLeaving] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => onSyncState(setSync), []);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  if (row === undefined && account === undefined) {
    // Still reading IndexedDB, or signed out.
    return (
      <Link
        href="/signin"
        className={`text-sm rounded-lg border px-3 py-1.5 ${light ? "border-line text-ink bg-card hover:bg-amber-soft" : "border-white/20 text-cream hover:bg-white/10"}`}
      >
        Sign in
      </Link>
    );
  }
  if (!account) return null;

  const words = (account.name || account.email.split("@")[0]).trim().split(/\s+/);
  const initial = (words.length > 1 ? words[0][0] + words[words.length - 1][0] : words[0].slice(0, 1)).toUpperCase() || "?";

  return (
    <div className="relative" ref={box}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-2 rounded-full pl-1 pr-3 py-1 ${light ? "hover:bg-amber-soft" : "hover:bg-white/10"}`}
      >
        <span className="grid place-items-center w-9 h-9 rounded-full bg-amber-soft text-amber-ink text-sm font-semibold">{initial}</span>
        <span className={`acct-name hidden sm:inline text-sm max-w-40 truncate ${light ? "text-ink" : "text-cream"}`}>{account.name || account.email}</span>
        {sync === "syncing" && <span className="w-1.5 h-1.5 rounded-full bg-amber animate-pulse" aria-hidden />}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-72 rounded-xl bg-card text-ink shadow-[0_16px_36px_rgba(0,0,0,0.4)] p-2 z-50">
          <div className="px-3 py-2">
            <p className="text-sm font-medium truncate">{account.email}</p>
            <p className="text-xs text-muted mt-0.5" role="status">
              {STATE_TEXT[sync]}
            </p>
          </div>
          <Link role="menuitem" href="/room" className="block rounded-lg px-3 py-2 text-sm hover:bg-amber-soft" onClick={() => setOpen(false)}>
            Reading room
          </Link>
          <Link role="menuitem" href="/settings" className="block rounded-lg px-3 py-2 text-sm hover:bg-amber-soft" onClick={() => setOpen(false)}>
            Settings
          </Link>
          <Link role="menuitem" href="/notebook" className="block rounded-lg px-3 py-2 text-sm hover:bg-amber-soft" onClick={() => setOpen(false)}>
            Notebook
          </Link>
          <button
            role="menuitem"
            type="button"
            disabled={leaving}
            className="w-full text-left rounded-lg px-3 py-2 text-sm hover:bg-amber-soft disabled:opacity-60"
            onClick={async () => {
              setLeaving(true);
              const { unsent } = await signOut();
              setLeaving(false);
              setOpen(false);
              if (unsent) {
                window.alert("Some notes could not be sent before signing out. They are still on this device.");
              }
              router.refresh();
            }}
          >
            {leaving ? "Signing out…" : "Sign out"}
          </button>
          <p className="px-3 pt-1 pb-2 text-xs text-muted">Signing out clears your notes from this device. They stay in your account.</p>
        </div>
      )}
    </div>
  );
};

export default AccountMenu;
