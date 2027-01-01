"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut } from "@/lib/account";
import { getAllowance } from "@/lib/companion";
import { clearDevice, db } from "@/lib/local-db";
import { type ReadingSize, setReadingSize, useReadingSize } from "@/lib/reading-size";
import Icon from "./icons";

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

  useEffect(() => {
    if (account) void getAllowance().then(setAllowance);
  }, [account]);

  return (
    <div className="max-w-2xl">
      <h1 className="font-serif text-3xl sm:text-4xl font-semibold">Settings</h1>

      <section className="paper-card p-6 mt-6">
        <h2 className="flex items-center gap-2 font-serif text-lg font-semibold">
          <Icon name="library-card" size={20} className="text-amber-ink" /> Your library card
        </h2>
        {account ? (
          <>
            <dl className="mt-4 grid grid-cols-[110px_1fr] gap-y-2 text-sm">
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
            </dl>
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
      </section>

      <section className="paper-card p-6 mt-5">
        <h2 className="flex items-center gap-2 font-serif text-lg font-semibold">
          <Icon name="type" size={20} className="text-amber-ink" /> Reading
        </h2>
        <p className="text-sm text-muted mt-1">Text size in the reader, on this device.</p>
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
      </section>

      <section className="paper-card p-6 mt-5">
        <h2 className="flex items-center gap-2 font-serif text-lg font-semibold">
          <Icon name="catalogue" size={20} className="text-amber-ink" /> Your data on this device
        </h2>
        {counts && (
          <p className="text-sm mt-2">
            {counts.highlights} highlights, {counts.places} bookmarks and {counts.saved} saved books are kept in this browser.
          </p>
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
      </section>
    </div>
  );
};

export default Settings;
