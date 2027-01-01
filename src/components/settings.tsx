"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { signOut } from "@/lib/account";
import { getAllowance } from "@/lib/companion";
import { clearDevice, db } from "@/lib/local-db";
import { readingMinutes } from "@/lib/look";
import { type ReadingSize, setReadingSize, useReadingSize } from "@/lib/reading-size";
import { getMyShare, type MyShare } from "@/lib/share";
import { onSyncState, type SyncState } from "@/lib/sync";
import Icon, { type IconName } from "./icons";
import ListenSettings from "./listen-settings";

const SECTIONS: { id: string; label: string; icon: IconName }[] = [
  { id: "card", label: "Library card", icon: "library-card" },
  { id: "reading", label: "Reading", icon: "type" },
  { id: "listen", label: "Listen", icon: "listen" },
  { id: "stats", label: "Your reading", icon: "hourglass" },
  { id: "data", label: "This device", icon: "catalogue" },
  { id: "about", label: "About", icon: "info" },
];

const Section = ({ id, icon, title, note, children }: { id: string; icon: IconName; title: string; note?: string; children: ReactNode }) => (
  <section id={id} className="paper-card p-6 scroll-mt-24">
    <h2 className="flex items-center gap-2 font-serif text-xl font-semibold">
      <Icon name={icon} size={20} className="text-amber-ink" /> {title}
    </h2>
    {note && <p className="text-sm text-muted mt-1">{note}</p>}
    {children}
  </section>
);

const Stat = ({ n, label, sub }: { n: ReactNode; label: string; sub?: string }) => (
  <div className="rounded-xl bg-paper border border-line p-4">
    <p className="font-serif text-2xl font-semibold tabular-nums">{n}</p>
    <p className="text-sm">{label}</p>
    {sub && <p className="text-xs text-muted mt-0.5">{sub}</p>}
  </div>
);

const SYNC_LABEL: Record<SyncState, string> = { idle: "Up to date", syncing: "Syncing…", offline: "Offline, will sync when you’re back", error: "Couldn’t sync, will retry" };

function ago(t: number, now: number): string {
  const m = Math.round((now - t) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.round(h / 24)} days ago`;
}

function bytes(n: number): string {
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.round(n / 1024 ** 3)} GB`;
}

const SIZES: { id: ReadingSize; label: string; px: number }[] = [
  { id: "s", label: "Smaller", px: 16 },
  { id: "m", label: "Standard", px: 18 },
  { id: "l", label: "Larger", px: 21 },
];

const Settings = () => {
  const router = useRouter();
  const row = useLiveQuery(() => db.meta.get("account"));
  const account = row?.key === "account" ? row.value : undefined;
  const size = useReadingSize();
  const [allowance, setAllowance] = useState<{ remaining: number; allowance: number } | null>(null);
  const [confirming, setConfirming] = useState(false);
  const counts = useLiveQuery(async () => ({ highlights: await db.highlights.count(), places: await db.places.count(), saved: await db.saved.count() }));
  const pushed = useLiveQuery(() => db.meta.get("pushedAt"));
  const pushedAt = pushed?.key === "pushedAt" ? pushed.value : undefined;
  const [sync, setSync] = useState<SyncState>("idle");
  const [share, setShare] = useState<MyShare | null | undefined>(undefined);
  const [storage, setStorage] = useState<{ usage: number; quota: number } | null>(null);
  const [now, setNow] = useState(0);
  const stats = useLiveQuery(async () => {
    const reads = await db.reads.toArray();
    const places = await db.places.toArray();
    const chapters = new Set(reads.map((r) => `${r.bookId}:${r.chapter}`));
    const words = reads.reduce((n, r) => n + r.words, 0);
    const days = new Set(reads.map((r) => r.day));
    const books = new Set(reads.map((r) => r.bookId));
    const finished = places.filter((p) => p.chapter >= p.chapterCount).length;
    return { chapters: chapters.size, minutes: words ? readingMinutes(words) : 0, days: days.size, books: books.size, finished };
  });

  useEffect(() => {
    if (account) void getAllowance().then(setAllowance);
    if (account) void getMyShare().then(setShare);
  }, [account]);
  useEffect(() => onSyncState(setSync), []);
  useEffect(() => {
    void navigator.storage?.estimate?.().then((e) => setStorage({ usage: e.usage ?? 0, quota: e.quota ?? 0 }));
    const tick = () => setNow(Date.now());
    const t = setTimeout(tick, 0);
    const i = setInterval(tick, 60_000);
    return () => {
      clearTimeout(t);
      clearInterval(i);
    };
  }, []);

  return (
    <div className="max-w-5xl">
      <h1 className="font-serif text-3xl sm:text-4xl font-semibold">Settings</h1>
      <p className="text-muted mt-2">How Bookworm reads to you, what it keeps, and where.</p>

      <div className="grid lg:grid-cols-[200px_minmax(0,1fr)] gap-8 mt-7 items-start">
        <nav aria-label="Settings sections" className="lg:sticky lg:top-24 flex lg:flex-col gap-1 overflow-x-auto -mx-1 px-1 pb-1">
          {SECTIONS.map((sec) => (
            <a key={sec.id} href={`#${sec.id}`} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted hover:text-ink hover:bg-amber-soft/60 whitespace-nowrap">
              <Icon name={sec.icon} size={17} /> {sec.label}
            </a>
          ))}
        </nav>

        <div className="space-y-5 min-w-0">
      <Section id="card" icon="library-card" title="Your library card">
        {account ? (
          <>
            <dl className="mt-4 grid grid-cols-[130px_1fr] gap-y-2.5 text-sm">
              <dt className="text-muted">Name</dt>
              <dd>{account.name || "Not given"}</dd>
              <dt className="text-muted">Email</dt>
              <dd>{account.email}</dd>
              {allowance && (
                <>
                  <dt className="text-muted">Companion</dt>
                  <dd>
                    {allowance.remaining} of {allowance.allowance} questions left today
                  </dd>
                </>
              )}
              <dt className="text-muted">Sync</dt>
              <dd className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${sync === "idle" ? "bg-[#3f9a4a]" : sync === "syncing" ? "bg-amber" : "bg-[#c0513a]"}`} aria-hidden />
                {SYNC_LABEL[sync]}
                {pushedAt && now > 0 && sync === "idle" && <span className="text-muted">· last sent {ago(pushedAt, now)}</span>}
              </dd>
              <dt className="text-muted">Shared shelf</dt>
              <dd>
                {share === undefined ? (
                  <span className="text-muted">Checking…</span>
                ) : share ? (
                  <Link href={`/shelves/${share.token}`} className="text-amber-ink underline">
                    Shared as “{share.displayName}”
                  </Link>
                ) : (
                  <>
                    Not shared ·{" "}
                    <Link href="/shelf" className="text-amber-ink underline">
                      Share from My shelf
                    </Link>
                  </>
                )}
              </dd>
            </dl>
            <p className="text-xs text-muted mt-4">Highlights, notes and bookmarks sync to your account. Your shelf and reading log stay on each device.</p>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                router.push("/");
                router.refresh();
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2.5 text-sm hover:bg-amber-soft"
            >
              <Icon name="sign-out" size={18} /> Sign out
            </button>
          </>
        ) : (
          <p className="mt-3 text-sm">
            You are reading without an account. Notes stay on this device.{" "}
            <Link href="/signup" className="text-amber-ink font-medium underline">
              Get a library card
            </Link>{" "}
            to keep them everywhere.
          </p>
        )}
      </Section>

      <Section id="reading" icon="type" title="Reading" note="Text size in the reader, on this device.">
        <div className="grid grid-cols-3 gap-3 mt-4" role="radiogroup" aria-label="Text size">
          {SIZES.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={size === s.id}
              onClick={() => setReadingSize(s.id)}
              className={`rounded-xl border p-4 text-left ${size === s.id ? "border-amber bg-amber-soft" : "border-line bg-card hover:bg-amber-soft/50"}`}
            >
              <span className="block font-serif" style={{ fontSize: s.px }}>
                Aa
              </span>
              <span className="block text-sm mt-1">{s.label}</span>
            </button>
          ))}
        </div>
        <p className="font-serif mt-5 leading-[1.8] text-[#2a2118]" style={{ fontSize: SIZES.find((s) => s.id === size)?.px }}>
          It is a truth universally acknowledged, that a single man in possession of a good fortune must be in want of a wife.
        </p>
      </Section>

      <Section id="listen" icon="listen" title="Listen" note="The voice that reads chapters aloud. Tap play to hear one; tap its name to choose it.">
        <ListenSettings />
      </Section>

      <Section id="stats" icon="hourglass" title="Your reading" note="Counted on this device.">
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
            <Stat n={stats.minutes >= 60 ? `${Math.round(stats.minutes / 6) / 10} h` : `${stats.minutes} min`} label="spent reading" />
            <Stat n={stats.chapters} label={stats.chapters === 1 ? "chapter read" : "chapters read"} />
            <Stat n={stats.books} label={stats.books === 1 ? "book opened" : "books opened"} sub={stats.finished ? `${stats.finished} reached the end` : undefined} />
            <Stat n={stats.days} label={stats.days === 1 ? "day with reading" : "days with reading"} />
            <Stat n={counts?.highlights ?? 0} label="highlights kept" />
            <Stat n={counts?.saved ?? 0} label="on Want to read" />
          </div>
        )}
      </Section>

      <Section id="data" icon="catalogue" title="Your data on this device">
        {counts && (
          <p className="text-sm mt-3">
            {counts.highlights} highlights, {counts.places} bookmarks and {counts.saved} saved books are kept in this browser.
          </p>
        )}
        {storage && storage.quota > 0 && (
          <div className="mt-4 max-w-md">
            <div className="flex justify-between text-xs text-muted">
              <span>Using {bytes(storage.usage)}</span>
              <span>{bytes(storage.quota)} available</span>
            </div>
            <div className="mt-1.5 h-1.5 rounded-full bg-line">
              <div className="h-full rounded-full bg-amber" style={{ width: `${Math.max(1, (storage.usage / storage.quota) * 100)}%` }} />
            </div>
          </div>
        )}
        <div className="flex flex-wrap gap-3 mt-4">
          <Link href="/notebook" className="inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2.5 text-sm hover:bg-amber-soft">
            <Icon name="download" size={18} /> Export your notebook
          </Link>
          {!confirming ? (
            <button type="button" onClick={() => setConfirming(true)} className="rounded-xl border border-line px-4 py-2.5 text-sm hover:bg-[#fbe4df]">
              Clear this device
            </button>
          ) : (
            <div role="alertdialog" aria-label="Clear this device" className="w-full rounded-xl bg-[#fbe4df] p-4 text-sm text-[#8a2a1c]">
              <p>
                {account
                  ? "This removes your notes, bookmarks and shelf from this browser and signs you out here. Notes already synced stay in your account."
                  : "This deletes your notes, bookmarks and shelf from this browser. Without an account they cannot be brought back."}
              </p>
              <div className="flex gap-2 mt-3">
                <button
                  type="button"
                  onClick={async () => {
                    if (account) await signOut();
                    await clearDevice();
                    setConfirming(false);
                    router.refresh();
                  }}
                  className="rounded-lg bg-[#8a2a1c] text-white px-3 py-2"
                >
                  Clear it
                </button>
                <button type="button" onClick={() => setConfirming(false)} className="rounded-lg border border-[#8a2a1c]/30 px-3 py-2">
                  Keep everything
                </button>
              </div>
            </div>
          )}
        </div>
      </Section>

      <Section id="about" icon="info" title="About Bookworm">
        <p className="text-sm mt-3 leading-relaxed">
          Every book here is a free public-domain edition from{" "}
          <a href="https://www.gutenberg.org" target="_blank" rel="noreferrer" className="text-amber-ink underline">
            Project Gutenberg
          </a>
          , with covers from their catalogue. Reading works offline once a chapter has been opened, and your notes live on your device first.
        </p>
        <dl className="mt-4 grid grid-cols-[130px_1fr] gap-y-2 text-sm">
          <dt className="text-muted">Read aloud</dt>
          <dd>Your device’s own voices, free and private</dd>
          <dt className="text-muted">Companion</dt>
          <dd>Claude, answering only from chapters you’ve reached</dd>
        </dl>
      </Section>
        </div>
      </div>
    </div>
  );
};

export default Settings;
