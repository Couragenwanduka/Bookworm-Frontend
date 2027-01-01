"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { db } from "@/lib/local-db";

/** The book the reader last had open on this device, if any. */
const ContinueReading = () => {
  const place = useLiveQuery(() => db.places.orderBy("updatedAt").last());
  if (!place) return null;
  const progress = Math.round((place.chapter / place.chapterCount) * 100);
  return (
    <Link
      href={`/books/${place.bookId}/read/${place.chapter}`}
      className="group mt-10 flex items-center gap-5 rounded-2xl bg-card text-ink p-5 pr-6 max-w-xl shadow-[0_14px_30px_rgba(0,0,0,0.35)] relative overflow-hidden"
    >
      <span className="absolute left-6 top-0 w-3.5 h-10 bg-[#b3261e] [clip-path:polygon(0_0,100%_0,100%_100%,50%_80%,0_100%)]" aria-hidden />
      <div className="flex-1 min-w-0 pl-6">
        <p className="text-xs uppercase tracking-[0.2em] text-amber-ink">Continue reading</p>
        <p className="font-serif text-xl font-semibold mt-1 truncate">{place.bookTitle}</p>
        <p className="text-sm text-muted truncate">{place.chapterTitle}</p>
        <div className="mt-3 h-1.5 rounded-full bg-line">
          <div className="h-full rounded-full bg-amber" style={{ width: `${progress}%` }} />
        </div>
      </div>
      <span className="rounded-xl bg-ink text-cream text-sm font-medium px-4 py-2.5 group-hover:brightness-125">Open</span>
    </Link>
  );
};

export default ContinueReading;
