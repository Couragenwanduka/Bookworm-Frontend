"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { db } from "@/lib/local-db";

/** New visitors get a library card offer; returning readers go back to their book. */
const HeroActions = () => {
  const account = useLiveQuery(() => db.meta.get("account"));
  const saved = useLiveQuery(() => db.places.orderBy("updatedAt").last());
  // A place kept from before signing out only counts once signed in again.
  const place = account ? saved : undefined;
  return (
    <div className="flex flex-wrap items-center gap-3 mt-8">
      {place ? (
        <Link
          href={`/books/${place.bookId}/read/${place.chapter}`}
          className="rounded-xl bg-amber text-ink font-medium px-5 py-3 hover:brightness-105"
        >
          Back to {place.bookTitle}
        </Link>
      ) : (
        <Link
          href="/stacks"
          className="rounded-xl bg-amber text-ink font-medium px-5 py-3 hover:brightness-105"
        >
          Open the library
        </Link>
      )}
      {place ? (
        <Link
          href="/room"
          className="rounded-xl border border-white/25 text-cream px-5 py-3 hover:bg-white/10"
        >
          Your reading room
        </Link>
      ) : account?.key !== "account" ? (
        <Link
          href="/signup"
          className="rounded-xl border border-white/25 text-cream px-5 py-3 hover:bg-white/10"
        >
          Get a library card
        </Link>
      ) : null}
    </div>
  );
};

export default HeroActions;
