"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import type { Book } from "@/lib/api";
import { openCompanionOnArrival } from "@/lib/companion";
import { dayOf, db, live } from "@/lib/local-db";
import { byline, lookFor } from "@/lib/look";
import { roomsFor } from "@/lib/rooms";
import Cover from "./cover";
import Icon from "./icons";
import { RoomSkeleton } from "./loading";

const WORDS_PER_PAGE = 275;

function greeting(hour: number) {
  if (hour < 5) return "Up late";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

// The hour only matters in the browser; the server renders a neutral greeting.
const useHour = () =>
  useSyncExternalStore(
    () => () => {},
    () => new Date().getHours(),
    () => -1,
  );

// Today as a local date string; stable within the day, empty on the server.
const useToday = () =>
  useSyncExternalStore(
    () => () => {},
    () => dayOf(Date.now()),
    () => "",
  );

/** The 14 local days ending today, oldest first. */
function lastDays(today: string, n = 14): string[] {
  if (!today) return [];
  const [y, m, d] = today.split("-").map(Number);
  return Array.from({ length: n }, (_, i) => dayOf(new Date(y, m - 1, d - (n - 1 - i), 12).getTime()));
}

const ReadingRoom = ({ books }: { books: Book[] }) => {
  const hour = useHour();
  const today = useToday();
  const account = useLiveQuery(() => db.meta.get("account"));
  const places = useLiveQuery(() => db.places.orderBy("updatedAt").reverse().toArray());
  const notes = useLiveQuery(() => db.highlights.orderBy("updatedAt").reverse().filter(live).limit(3).toArray());
  const reads = useLiveQuery(() => db.reads.toArray());
  const labels = useLiveQuery(() => db.books.toArray());

  const name = account?.key === "account" ? account.value.name.split(" ")[0] : "";
  const current = places?.[0];
  const byId = new Map(books.map((b) => [b.id, b]));
  const currentBook = current ? byId.get(current.bookId) : undefined;

  // This month's reading log, from this device.
  const month = today.slice(0, 7);
  const monthReads = month ? (reads ?? []).filter((r) => r.day.startsWith(month)) : [];
  const monthBooks = new Set(monthReads.map((r) => r.bookId)).size;
  const pages = Math.round(monthReads.reduce((n, r) => n + r.words, 0) / WORDS_PER_PAGE);
  const readDays = new Set((reads ?? []).map((r) => r.day));
  const fortnight = lastDays(today);
  const daysRead = fortnight.filter((d) => readDays.has(d)).length;
  const monthName = today ? new Date(`${today}T12:00:00`).toLocaleString("en-GB", { month: "long" }) : "";

  const saved = useLiveQuery(() => db.saved.orderBy("addedAt").reverse().toArray());
  const started = (places ?? []).filter((p) => byId.has(p.bookId));
  const startedIds = new Set(started.map((p) => p.bookId));
  const wanted = (saved ?? []).filter((x) => byId.has(x.bookId) && !startedIds.has(x.bookId));
  const finishedCount = started.filter((p) => p.chapter >= p.chapterCount).length;
  const shelfRow = [
    ...started.map((p) => ({ bookId: p.bookId, chapter: p.chapter, chapterCount: p.chapterCount })),
    ...wanted.map((x) => ({ bookId: x.bookId, chapter: 0, chapterCount: byId.get(x.bookId)!.chapterCount })),
  ];
  const alsoReading = started.slice(1, 4);

  // Books from the same rooms as the one in hand, then the most-loved rest.
  const onShelf = new Set([...startedIds, ...wanted.map((x) => x.bookId)]);
  const currentRooms = currentBook ? roomsFor(currentBook.subjects).map((r) => r.id) : [];
  const picks = books
    .filter((b) => !onShelf.has(b.id))
    .map((b) => ({ b, score: roomsFor(b.subjects).filter((r) => currentRooms.includes(r.id)).length }))
    .sort((x, y) => y.score - x.score || x.b.id - y.b.id)
    .slice(0, 6)
    .map((x) => x.b);
  const newest = [...books]
    .sort((x, y) => Date.parse(y.importedAt) - Date.parse(x.importedAt))
    .filter((b) => !picks.includes(b))
    .slice(0, 6);

  // Streak: evenings in a row with some reading, ending today or yesterday.
  let streak = 0;
  for (let i = fortnight.length - 1; i >= 0; i--) {
    if (readDays.has(fortnight[i])) streak++;
    else if (i === fortnight.length - 1) continue;
    else break;
  }
  const minutesRead = Math.round(monthReads.reduce((n, r) => n + r.words, 0) / 250);
  const hoursLeft = current && currentBook ? Math.max(0, (currentBook.wordCount * (1 - (current.chapter - 1) / current.chapterCount)) / 250 / 60) : 0;
  const titleOf = (id: number) => labels?.find((l) => l.bookId === id)?.title ?? byId.get(id)?.title ?? "A book";

  // Until this device's bookmarks load, show the room's shape, not its empty state.
  if (places === undefined || saved === undefined) return <RoomSkeleton />;

  return (
    <div className="grid xl:grid-cols-[minmax(0,1fr)_320px] gap-7">
      <div className="min-w-0">
        <p className="text-sm text-muted">
          {hour < 0 ? "Welcome back" : greeting(hour)}
          {name && `, ${name}`}. Your chair is waiting.
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold mt-1">{current ? "Pick up where you left off" : "Choose your first book"}</h1>

        {current && currentBook ? (
          <div className="wall relative mt-5 rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row gap-6 overflow-hidden">
            <Cover book={currentBook} width={132} height={186} ribbon />
            <div className="flex-1 min-w-0">
              <p className="label !text-sky">
                Bookmarked at chapter {current.chapter} of {current.chapterCount}
              </p>
              <h2 className="font-serif text-3xl font-semibold mt-2 text-cream">{currentBook.title}</h2>
              <p className="text-sky mt-1">
                {byline(currentBook.authors)} · {current.chapterTitle}
              </p>
              <p className="text-sm text-sky/80 mt-3 flex flex-wrap gap-x-4 gap-y-1">
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="hourglass" size={15} />
                  {hoursLeft >= 1 ? `About ${Math.round(hoursLeft)} hours left in the book` : "Less than an hour left"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="calendar" size={15} />
                  Last read <Ago at={current.updatedAt} />
                </span>
              </p>
              <div className="flex items-center gap-3 mt-5 max-w-md">
                <div className="flex-1 h-1.5 rounded-full bg-white/15">
                  <div className="h-full rounded-full bg-amber" style={{ width: `${Math.round((current.chapter / current.chapterCount) * 100)}%` }} />
                </div>
                <span className="text-xs text-sky tabular-nums">{Math.round((current.chapter / current.chapterCount) * 100)}%</span>
              </div>
              <div className="flex flex-wrap gap-3 mt-6">
                <Link href={`/books/${current.bookId}/read/${current.chapter}`} className="inline-flex items-center gap-2 rounded-xl bg-amber text-ink font-medium px-5 py-3">
                  <Icon name="book-open" size={18} />
                  Open the book
                </Link>
                {current.chapter > 1 && (
                  <Link
                    href={`/books/${current.bookId}/read/${current.chapter}`}
                    onClick={() => openCompanionOnArrival("recap")}
                    className="inline-flex items-center gap-2 rounded-xl bg-white/10 text-cream px-5 py-3 hover:bg-white/15"
                  >
                    <Icon name="sparkles" size={18} />
                    Recap so far
                  </Link>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="paper-card mt-5 p-7 flex flex-col sm:flex-row items-start sm:items-center gap-5" data-empty>
            <span className="grid place-items-center w-14 h-14 rounded-2xl bg-amber-soft text-amber-ink">
              <Icon name="lamp" size={28} />
            </span>
            <div className="flex-1">
              <p className="font-serif text-xl font-semibold">The lamp is on and the shelves are full.</p>
              <p className="text-muted mt-1">Walk the stacks and pull out something that catches your eye.</p>
            </div>
            <Link href="/stacks" className="rounded-xl bg-ink text-cream font-medium px-5 py-3">
              Browse the stacks
            </Link>
          </div>
        )}

        {alsoReading.length > 0 && (
          <div className="mt-4 grid sm:grid-cols-3 gap-3">
            {alsoReading.map((p) => {
              const b = byId.get(p.bookId)!;
              const pct = Math.round((p.chapter / p.chapterCount) * 100);
              return (
                <Link key={p.bookId} href={`/books/${p.bookId}/read/${p.chapter}`} className="paper-card p-3 flex gap-3 items-center hover:border-amber">
                  <Cover book={b} width={44} height={62} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs text-muted">Also reading</span>
                    <span className="block font-serif font-semibold truncate">{b.title}</span>
                    <span className="mt-1.5 block h-1 rounded-full bg-line">
                      <span className="block h-full rounded-full bg-amber" style={{ width: `${pct}%` }} />
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        )}

        <div className="flex items-end justify-between mt-10 mb-3">
          <h2 className="font-serif text-xl font-semibold">On your shelf</h2>
          <Link href="/shelf" className="text-sm text-muted hover:text-ink inline-flex items-center gap-1">
            Whole bookcase <Icon name="arrow-right" size={16} />
          </Link>
        </div>
        <div className="case light">
          <div className="bay">
            <div className="flex items-end gap-1.5 min-h-[230px] overflow-x-auto pt-10 px-2">
              <span className="bookend mr-2" aria-hidden />
              {(shelfRow.length ? shelfRow : books.slice(0, 6).map((b) => ({ bookId: b.id, chapter: 0, chapterCount: b.chapterCount }))).map((p) => {
                const b = byId.get(p.bookId);
                if (!b) return null;
                const look = lookFor(b.id, b.wordCount);
                const pct = p.chapter ? Math.round((p.chapter / p.chapterCount) * 100) : 0;
                const long = b.title.length > 20;
                return (
                  <div key={b.id} className="relative">
                    {pct > 0 && <span className="badge">{pct >= 100 ? "✓" : `${pct}%`}</span>}
                    <Link
                      href={p.chapter ? `/books/${b.id}/read/${p.chapter}` : `/books/${b.id}`}
                      className="spine"
                      style={{ background: look.background, color: look.color, height: look.height - 20, width: long ? Math.max(look.width, 58) : look.width }}
                      aria-label={`${b.title}${pct ? `, ${pct}% read` : ""}`}
                    >
                      <span className={long ? "title wrap" : "title"} style={{ fontSize: long ? 12 : 13 }}>
                        {b.title}
                      </span>
                    </Link>
                  </div>
                );
              })}
              <div className="flex-1" />
              <span className="plant" aria-hidden />
            </div>
          </div>
          <div className="plank" />
        </div>
        {!shelfRow.length && <p className="text-sm text-muted mt-5">Books you start or save will stand here, with how far along you are.</p>}

        {picks.length > 0 && (
          <CoverRow
            title={currentBook && currentRooms.length ? `Because you’re reading ${currentBook.title}` : "Picked from the stacks for you"}
            books={picks}
          />
        )}
        {newest.length > 0 && <CoverRow title="New in the stacks" books={newest} />}
      </div>

      <aside className="space-y-5">
        <section className="paper-card p-5">
          <p className="label">Your reading log · {monthName}</p>
          <dl className="grid grid-cols-3 text-center mt-4">
            <Stat n={monthBooks} label={monthBooks === 1 ? "book" : "books"} />
            <Stat n={pages} label="pages" />
            <LinesKept month={month} />
          </dl>
          <div className="flex gap-1 mt-5" aria-label={`Read on ${daysRead} of the last 14 days`}>
            {fortnight.map((d) => (
              <span key={d} title={d} className={`flex-1 h-5 rounded ${readDays.has(d) ? "bg-amber" : "bg-line"}`} />
            ))}
          </div>
          <p className="text-xs text-muted mt-2">Read on {daysRead} of the last 14 days · on this device</p>
          <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-line text-sm">
            <p className="flex items-center gap-2">
              <Icon name="candle" size={18} className="text-amber-ink" />
              <span>
                <b className="font-semibold">{streak}</b> {streak === 1 ? "evening" : "evenings"} in a row
              </span>
            </p>
            <p className="flex items-center gap-2">
              <Icon name="hourglass" size={18} className="text-amber-ink" />
              <span>
                <b className="font-semibold">{minutesRead >= 60 ? `${Math.round(minutesRead / 6) / 10} h` : `${minutesRead} min`}</b> this month
              </span>
            </p>
          </div>
        </section>

        <section className="paper-card p-5">
          <div className="flex items-center justify-between">
            <p className="label">Your shelves</p>
            <Link href="/shelf" className="text-sm text-amber-ink font-medium">
              Open
            </Link>
          </div>
          <ul className="mt-3 space-y-2 text-sm">
            {[
              ["Reading now", started.length - finishedCount, "book-open"],
              ["Want to read", wanted.length, "bookmark"],
              ["Finished", finishedCount, "check"],
            ].map(([label, n, icon]) => (
              <li key={label as string} className="flex items-center gap-3">
                <Icon name={icon as "book-open"} size={17} className="text-muted" />
                <span className="flex-1">{label}</span>
                <b className="font-serif text-lg font-semibold tabular-nums">{n}</b>
              </li>
            ))}
          </ul>
        </section>

        <section className="paper-card overflow-hidden">
          <div className="flex items-center justify-between px-5 pt-4 pb-2">
            <p className="label">From your notebook</p>
            <Link href="/notebook" className="text-sm text-amber-ink font-medium">
              Open
            </Link>
          </div>
          {notes && notes.length > 0 ? (
            <ul className="ruled">
              {notes.map((h) => (
                <li key={h.id}>
                  <Link href={`/books/${h.bookId}/read/${h.chapter}#b${h.startBlock}`} className="block px-5 py-3 hover:bg-amber-soft/50">
                    <p className="font-serif italic text-[15px] leading-snug line-clamp-2">“{h.quote}”</p>
                    {h.note && <p className="text-sm mt-1 line-clamp-2">{h.note}</p>}
                    <p className="text-xs text-muted mt-1">{titleOf(h.bookId)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 pb-5 text-sm text-muted">Lines you highlight while reading will gather here.</p>
          )}
        </section>
      </aside>
    </div>
  );
};

const CoverRow = ({ title, books }: { title: string; books: Book[] }) => (
  <section className="mt-10">
    <div className="flex items-end justify-between mb-3 gap-4">
      <h2 className="font-serif text-xl font-semibold">{title}</h2>
      <Link href="/stacks" className="text-sm text-muted hover:text-ink inline-flex items-center gap-1 whitespace-nowrap">
        Browse the stacks <Icon name="arrow-right" size={16} />
      </Link>
    </div>
    <ul className="grid grid-cols-3 sm:grid-cols-6 gap-4">
      {books.map((b) => (
        <li key={b.id}>
          <Link href={`/books/${b.id}`} className="group block">
            <div className="aspect-[2/3] transition-transform group-hover:-translate-y-1">
              <Cover book={b} width={120} height={180} fluid />
            </div>
            <p className="mt-2 font-serif text-sm font-semibold leading-tight line-clamp-2">{b.title}</p>
            <p className="text-xs text-muted truncate">{byline(b.authors)}</p>
          </Link>
        </li>
      ))}
    </ul>
  </section>
);

/** "2 hours ago", in words, updated only on render. */
const Ago = ({ at }: { at: number }) => {
  const now = useSyncExternalStore(
    () => () => {},
    () => Math.floor(Date.now() / 60_000),
    () => 0,
  );
  if (!now) return <>recently</>;
  const mins = now - Math.floor(at / 60_000);
  if (mins < 2) return <>just now</>;
  if (mins < 60) return <>{mins} minutes ago</>;
  const hours = Math.round(mins / 60);
  if (hours < 24) return <>{hours === 1 ? "an hour" : `${hours} hours`} ago</>;
  const days = Math.round(hours / 24);
  return <>{days === 1 ? "yesterday" : `${days} days ago`}</>;
};

const Stat = ({ n, label }: { n: number; label: string }) => (
  <div>
    <dt className="sr-only">{label}</dt>
    <dd className="font-serif text-3xl font-semibold">{n}</dd>
    <p className="text-xs text-muted" aria-hidden>
      {label}
    </p>
  </div>
);

/** Highlights made this month. */
const LinesKept = ({ month }: { month: string }) => {
  const start = month ? new Date(`${month}-01T00:00:00`).getTime() : Number.MAX_SAFE_INTEGER;
  const n = useLiveQuery(() => db.highlights.where("updatedAt").aboveOrEqual(start).filter(live).count(), [start]) ?? 0;
  return <Stat n={n} label="lines kept" />;
};

export default ReadingRoom;
