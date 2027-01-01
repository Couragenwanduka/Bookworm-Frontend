"use client";

// The last thing in a chapter: what you just did, where the daily goal
// stands, and a taste of what comes next, so turning the page is easy.

import Link from "next/link";
import { type ReactNode, useSyncExternalStore } from "react";
import { useReaderPrefs } from "@/lib/reading-size";
import { goalStreak, useMinutesToday } from "@/lib/reading-time";
import GoalRing from "./goal-ring";
import Icon from "./icons";

type Props = {
  bookId: number;
  chapterTitle: string;
  position: number;
  chapterCount: number;
  minutes: number;
  prevHref: string | null;
  next: { href: string; title: string; minutes: number } | null;
  teaser?: ReactNode;
};

const ChapterEnd = ({ bookId, chapterTitle, position, chapterCount, minutes, prevHref, next, teaser }: Props) => {
  const { goal, layout } = useReaderPrefs();
  const today = useMinutesToday();
  const streak = useSyncExternalStore(() => () => {}, () => goalStreak(goal), () => 0);
  const met = today >= goal;
  const bookDone = Math.round((position / chapterCount) * 100);
  const title = chapterTitle.replace(/\.$/, "");

  return (
    <section className="chapter-end" aria-label="End of chapter">
      <p className="text-center text-[var(--r-accent)] tracking-[0.5em] text-lg" aria-hidden>
        ❦
      </p>
      <p className="text-center text-xs uppercase tracking-[0.2em] text-[var(--r-muted)] mt-3">{next ? `End of ${title}` : "The end"}</p>

      <div className="end-card mt-5">
        <div className="flex items-center gap-4">
          <GoalRing size={64} stroke={6}>
            {met ? <Icon name="check" size={22} className="text-[#4f9a58]" /> : <span className="text-sm font-semibold tabular-nums">{today}′</span>}
          </GoalRing>
          <div className="min-w-0">
            <p className="font-serif text-lg font-semibold">{met ? (streak > 1 ? `Goal met, ${streak} days running` : "Today’s goal, met") : `${goal - today} min to today’s goal`}</p>
            <p className="text-sm text-[var(--r-muted)]">
              {today} of {goal} minutes today · {bookDone}% through the book
            </p>
          </div>
        </div>
        <div className="h-1.5 rounded-full bg-[var(--r-line)] mt-4 overflow-hidden" role="progressbar" aria-valuenow={bookDone} aria-valuemin={0} aria-valuemax={100} aria-label="Progress through the book">
          <div className="h-full rounded-full bg-[var(--r-accent)]" style={{ width: `${bookDone}%` }} />
        </div>
        <p className="text-xs text-[var(--r-muted)] mt-2">
          That chapter runs about {minutes} min · chapter {position} of {chapterCount} done.
        </p>
      </div>

      {next ? (
        <Link href={next.href} className="next-card group mt-4">
          <span className="text-xs uppercase tracking-[0.18em] opacity-75">Up next · {next.minutes} min</span>
          <span className="block font-serif text-2xl font-semibold mt-1">{next.title.replace(/\.$/, "")}</span>
          {teaser && <span className="block font-serif italic opacity-85 mt-2 leading-relaxed">{teaser}</span>}
          <span className="inline-flex items-center gap-2 mt-4 rounded-full bg-[var(--r-bg)] text-[var(--r-ink)] px-4 py-2 text-sm font-medium group-hover:gap-3 transition-all">
            Turn the page <Icon name="arrow-right" size={16} />
          </span>
        </Link>
      ) : (
        <div className="next-card mt-4 text-center">
          <p className="font-serif text-2xl font-semibold">You finished the book.</p>
          <p className="opacity-85 mt-1">Put it on your Finished shelf and pick the next one.</p>
          <Link href="/stacks" className="inline-flex items-center gap-2 mt-4 rounded-full bg-[var(--r-bg)] text-[var(--r-ink)] px-4 py-2 text-sm font-medium">
            Find another book <Icon name="arrow-right" size={16} />
          </Link>
        </div>
      )}

      <div className="flex justify-between mt-6 text-sm">
        {prevHref ? (
          <Link href={prevHref} className="inline-flex items-center gap-1.5 text-[var(--r-muted)] hover:text-[var(--r-ink)]">
            <Icon name="arrow-left" size={15} /> Previous chapter
          </Link>
        ) : (
          <span />
        )}
        <Link href={`/books/${bookId}`} className="text-[var(--r-muted)] hover:text-[var(--r-ink)]">
          All chapters
        </Link>
      </div>
      <p className="text-center text-xs text-[var(--r-muted)] mt-6 hidden sm:block">
        Tip: <kbd>←</kbd> <kbd>→</kbd> turn {layout === "pages" ? "pages" : "chapters"}, <kbd>F</kbd> for focus{layout === "pages" ? ", tap the middle to hide the bar" : ""}.
      </p>
    </section>
  );
};

export default ChapterEnd;
