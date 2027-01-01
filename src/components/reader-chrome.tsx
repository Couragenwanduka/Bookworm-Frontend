"use client";

// The reader's frame: a slim bar that slides away while you read and comes
// back when you scroll up, a thin line showing how far through the chapter
// you are, minutes left, focus mode, keyboard shortcuts, and the clock that
// counts real reading time toward the daily goal.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { holdAmbience } from "@/lib/ambience";
import type { Progress } from "@/lib/reader-nav";
import { useReaderPrefs } from "@/lib/reading-size";
import { trackReading, useMinutesToday } from "@/lib/reading-time";
import GoalRing from "./goal-ring";
import Icon from "./icons";
import ReaderLook from "./reader-look";
import SoundMenu from "./sound-menu";

type Props = {
  bookId: number;
  bookTitle: string;
  chapterTitle: string;
  position: number;
  chapterCount: number;
  words: number;
  prevHref: string | null;
  nextHref: string | null;
  actions: ReactNode;
};

const WPM = 230;

const ReaderChrome = ({ bookId, bookTitle, chapterTitle, position, chapterCount, words, prevHref, nextHref, actions }: Props) => {
  const router = useRouter();
  const { goal, layout } = useReaderPrefs();
  const paged = layout === "pages";
  const minutes = useMinutesToday();
  const [hidden, setHidden] = useState(false);
  const [focus, setFocus] = useState(false);
  const [done, setDone] = useState(0);

  useEffect(() => trackReading(), []);
  useEffect(() => holdAmbience(), []);

  useEffect(() => {
    const onProgress = (e: Event) => setDone((e as CustomEvent<Progress>).detail.done);
    const onToggle = () => setFocus((f) => !f);
    window.addEventListener("reader:progress", onProgress);
    window.addEventListener("reader:toggle-chrome", onToggle);
    return () => {
      window.removeEventListener("reader:progress", onProgress);
      window.removeEventListener("reader:toggle-chrome", onToggle);
    };
  }, []);

  useEffect(() => {
    if (paged) return;
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setDone(max > 0 ? Math.min(1, y / max) : 1);
      if (Math.abs(y - lastY) > 6) {
        setHidden(y > lastY && y > 120);
        lastY = y;
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [paged]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (!paged && e.key === "ArrowRight" && nextHref) router.push(nextHref);
      else if (!paged && e.key === "ArrowLeft" && prevHref) router.push(prevHref);
      else if (e.key === "f") setFocus((f) => !f);
      else if (e.key === "Escape") setFocus(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [nextHref, prevHref, router, paged]);

  const left = Math.max(0, Math.ceil((words * (1 - done)) / WPM));
  const away = (hidden && !paged) || focus;

  return (
    <>
      <div className="reader-progress" style={{ transform: `scaleX(${done})` }} aria-hidden />
      <header className={`reader-bar${away ? " away" : ""}`}>
        <div className="flex items-center gap-2 min-w-0">
          <Link href={`/books/${bookId}`} className="reader-btn wide" title="Contents">
            <Icon name="contents" size={17} />
            <span className="hidden md:inline">Contents</span>
          </Link>
        </div>
        <div className="min-w-0 text-left md:text-center leading-tight">
          <p className="text-sm font-semibold truncate">{bookTitle}</p>
          <p className="text-xs text-[var(--r-muted)] truncate">
            {chapterTitle.replace(/\.$/, "")} · {left > 0 ? `${left} min left` : "last page"}
            <span className="hidden sm:inline"> · {position} of {chapterCount}</span>
          </p>
        </div>
        <div className="flex items-center justify-end gap-1.5">
          <span className="hidden sm:inline-flex items-center gap-2 mr-1 text-xs text-[var(--r-muted)]" title={`${minutes} of ${goal} minutes today`}>
            <GoalRing size={30} stroke={3} />
          </span>
          <SoundMenu />
          <ReaderLook />
          {actions}
          <button type="button" onClick={() => setFocus(true)} className="reader-btn focus-btn" aria-label="Focus mode (F)" title="Focus mode (F)">
            <Icon name="expand" size={17} />
          </button>
        </div>
      </header>
      {focus && (
        <button type="button" onClick={() => setFocus(false)} className="focus-exit">
          <Icon name="close" size={14} /> Leave focus <kbd>Esc</kbd>
        </button>
      )}
    </>
  );
};

export default ReaderChrome;
