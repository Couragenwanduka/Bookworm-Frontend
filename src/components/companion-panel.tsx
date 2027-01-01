"use client";

import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { type Answer, askCompanion, closeCompanion, getAllowance, openCompanion, takeArrival, useCompanionPanel } from "@/lib/companion";
import { db } from "@/lib/local-db";
import { PageTurn } from "./loading";

type Props = {
  book: { id: number; title: string };
  chapter: { position: number; title: string; isFirst: boolean };
};

type Entry =
  | { id: number; kind: "recap"; status: "loading" | "done" | "error"; answer?: Answer; message?: string }
  | { id: number; kind: "ask"; question: string; passage: string; status: "loading" | "done" | "error"; answer?: Answer; message?: string };

const SLOW_AFTER_MS = 12000;

const CompanionPanel = ({ book, chapter }: Props) => {
  const { open, passage: offered, nonce } = useCompanionPanel();
  const account = useLiveQuery(() => db.meta.get("account"));
  const signedIn = account?.key === "account";
  const [entries, setEntries] = useState<Entry[]>([]);
  const [question, setQuestion] = useState("");
  const [passage, setPassage] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  const [slowId, setSlowId] = useState<number | null>(null);
  const [seenNonce, setSeenNonce] = useState(0);
  const input = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const nextId = useRef(1);
  const pending = entries.find((e) => e.status === "loading");
  const busy = pending !== undefined;
  const slow = pending !== undefined && pending.id === slowId;

  // A new "Ask" from the highlight toolbar brings its passage along.
  if (nonce !== seenNonce) {
    setSeenNonce(nonce);
    if (offered) setPassage(offered);
  }

  useEffect(() => {
    if (open) input.current?.focus();
  }, [open, nonce]);

  useEffect(() => {
    if (open && signedIn && remaining === null) void getAllowance().then((a) => a && setRemaining(a.remaining));
  }, [open, signedIn, remaining]);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && closeCompanion();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open]);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [entries]);

  useEffect(() => {
    if (!pending) return;
    const id = pending.id;
    const t = setTimeout(() => setSlowId(id), SLOW_AFTER_MS);
    return () => clearTimeout(t);
  }, [pending?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (entry: Entry) => {
    setEntries((all) => [...all, entry]);
    const res = await askCompanion(
      book.id,
      chapter.position,
      entry.kind === "recap" ? { kind: "recap" } : { kind: "ask", question: entry.question, passage: entry.passage || undefined },
    );
    setEntries((all) =>
      all.map((e) =>
        e.id !== entry.id ? e : res.ok ? { ...e, status: "done", answer: res.answer } : { ...e, status: "error", message: res.message },
      ),
    );
    if (res.ok) setRemaining(res.remaining);
  };

  // Arriving from "Recap so far" in the reading room.
  const arrivalChecked = useRef(false);
  useEffect(() => {
    if (arrivalChecked.current || !signedIn) return;
    arrivalChecked.current = true;
    if (takeArrival() === "recap" && !chapter.isFirst) {
      openCompanion();
      queueMicrotask(() => void run({ id: nextId.current++, kind: "recap", status: "loading" }));
    }
  }, [signedIn]); // eslint-disable-line react-hooks/exhaustive-deps

  const ask = (e: FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    if (!q || busy) return;
    setQuestion("");
    const p = passage;
    setPassage("");
    void run({ id: nextId.current++, kind: "ask", question: q, passage: p, status: "loading" });
  };

  if (!open) return null;

  return (
    <aside className="companion" role="dialog" aria-label="Reading companion">
      <header className="flex items-start gap-3 px-5 pt-5 pb-3 border-b border-[#e6d8bb]">
        <div className="flex-1">
          <h2 className="font-serif text-xl font-semibold">Reading companion</h2>
          <p className="text-xs text-muted mt-1">
            Knows only the chapters up to this one, so it will not spoil what comes next.
          </p>
        </div>
        <button type="button" onClick={closeCompanion} className="rounded-lg px-2 py-1 text-muted hover:bg-amber-soft" aria-label="Close the companion">
          ✕
        </button>
      </header>

      {!signedIn ? (
        <div className="p-5 text-sm">
          <p>The companion uses your account, so your questions stay with you.</p>
          <p className="mt-3">
            <Link href="/signin" className="text-amber-ink font-medium underline">
              Sign in
            </Link>{" "}
            or{" "}
            <Link href="/signup" className="text-amber-ink font-medium underline">
              create an account
            </Link>{" "}
            to use it.
          </p>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5" aria-live="polite">
            {entries.length === 0 && (
              <div className="text-sm text-[#5b4a33] space-y-3">
                <p>Lost the thread? Ask for the story so far, or ask about anything on this page.</p>
                <p className="text-muted">Tip: select a passage and choose Ask to ask about just those lines.</p>
              </div>
            )}
            {entries.map((e) => (
              <section key={e.id}>
                {e.kind === "ask" ? (
                  <div className="mb-2">
                    {e.passage && <p className="font-serif italic text-[13px] text-muted line-clamp-2">“{e.passage}”</p>}
                    <p className="font-medium text-[15px]">{e.question}</p>
                  </div>
                ) : (
                  <p className="font-medium text-[15px] mb-2">The story so far</p>
                )}
                {e.status === "loading" && (
                  <p className="flex items-center gap-3 text-sm text-muted" role="status">
                    <PageTurn size={30} />
                    {slow ? "Still reading. Long books take a little longer." : "Reading back through the chapters…"}
                  </p>
                )}
                {e.status === "error" && (
                  <p role="alert" className="rounded-lg bg-[#fbe4df] text-[#8a2a1c] px-3 py-2 text-sm">
                    {e.message}
                  </p>
                )}
                {e.status === "done" && e.answer && <AnswerView answer={e.answer} bookId={book.id} />}
              </section>
            ))}
            <div ref={end} />
          </div>

          <form onSubmit={ask} className="border-t border-[#e6d8bb] p-4 space-y-2">
            {!chapter.isFirst && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void run({ id: nextId.current++, kind: "recap", status: "loading" })}
                className="w-full rounded-xl border border-[#d9c7a2] px-3 py-2 text-sm font-medium hover:bg-amber-soft disabled:opacity-60"
              >
                The story so far
              </button>
            )}
            {passage && (
              <div className="flex items-start gap-2 rounded-lg bg-amber-soft/60 px-3 py-2">
                <p className="flex-1 font-serif italic text-[13px] text-[#5b4a33] line-clamp-3">“{passage}”</p>
                <button type="button" onClick={() => setPassage("")} className="text-muted text-xs" aria-label="Remove the selected passage">
                  ✕
                </button>
              </div>
            )}
            <label className="sr-only" htmlFor="companion-question">
              Your question
            </label>
            <textarea
              id="companion-question"
              ref={input}
              rows={2}
              maxLength={500}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) ask(e);
              }}
              placeholder={passage ? "What do you want to know about these lines?" : "Ask about this chapter…"}
              className="w-full resize-none rounded-xl border border-line bg-white px-3 py-2 text-[15px] focus:outline-none focus:ring-2 focus:ring-amber"
            />
            <div className="flex items-center gap-3">
              <span className="flex-1 text-xs text-muted">{remaining !== null && `${remaining} left today`}</span>
              <button
                type="submit"
                disabled={busy || !question.trim()}
                className="rounded-xl bg-ink text-cream text-sm font-medium px-4 py-2 hover:brightness-125 disabled:opacity-50"
              >
                Ask
              </button>
            </div>
          </form>
        </>
      )}
    </aside>
  );
};

/** The answer with numbered citations, and the cited lines listed underneath. */
const AnswerView = ({ answer, bookId }: { answer: Answer; bookId: number }) => {
  const sources: { n: number; chapter: number; chapterTitle: string; block: number; quote: string }[] = [];
  const numberFor = (c: { chapter: number; block: number; quote: string; chapterTitle: string }) => {
    const found = sources.find((s) => s.chapter === c.chapter && s.quote === c.quote);
    if (found) return found.n;
    const n = sources.length + 1;
    sources.push({ n, ...c });
    return n;
  };
  const text = answer.parts.map((p, i) => (
    <span key={i}>
      {p.text}
      {p.cites?.map((c) => {
        const n = numberFor(c);
        return (
          <a key={`${i}-${n}`} href={`/books/${bookId}/read/${c.chapter}#b${c.block}`} className="cite" title={c.quote}>
            {n}
          </a>
        );
      })}
    </span>
  ));

  return (
    <div>
      <p className="font-serif text-[15.5px] leading-relaxed whitespace-pre-line">{text}</p>
      {sources.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-muted">
            {sources.length} {sources.length === 1 ? "passage" : "passages"} cited
          </summary>
          <ol className="mt-2 space-y-2">
            {sources.map((s) => (
              <li key={s.n} className="flex gap-2">
                <span className="cite static">{s.n}</span>
                <a href={`/books/${bookId}/read/${s.chapter}#b${s.block}`} className="flex-1 hover:underline">
                  <span className="font-serif italic text-[#5b4a33]">“{s.quote}”</span>
                  <span className="block text-xs text-muted mt-0.5">{s.chapterTitle}</span>
                </a>
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
};

export default CompanionPanel;
