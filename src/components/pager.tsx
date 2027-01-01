"use client";

// Paged reading. The chapter flows into CSS columns the size of the screen
// (two side by side on wide screens) and the reader turns them like pages:
// tap or click the edges, swipe, or use the arrow keys, space and Page Up /
// Page Down. Turning past the last page opens the next chapter; turning back
// from the first opens the previous chapter at its end.

import { useRouter } from "next/navigation";
import { type PointerEvent, type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { pageAt, pageCount, reportProgress, toggleChrome } from "@/lib/reader-nav";
import { useReaderPrefs } from "@/lib/reading-size";
import Icon from "./icons";

const GAP = 72;
const SPREAD_AT = 1100;

type Props = { children: ReactNode; prevHref: string | null; nextHref: string | null };

const Pager = ({ children, prevHref, nextHref }: Props) => {
  const prefs = useReaderPrefs();
  const router = useRouter();
  const flow = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(1);
  const [spread, setSpread] = useState(false);
  const [cols, setCols] = useState(1);
  const geo = useRef({ step: 1, total: 1 });
  const pageRef = useRef(0);
  const swipe = useRef<{ x: number; y: number; t: number } | null>(null);

  const smooth = () => !matchMedia("(prefers-reduced-motion: reduce)").matches;

  const go = useCallback((p: number, animate = true) => {
    const el = flow.current;
    if (!el) return;
    const clamped = Math.min(Math.max(0, p), geo.current.total - 1);
    pageRef.current = clamped;
    setPage(clamped);
    el.scrollTo({ left: clamped * geo.current.step, behavior: animate && smooth() ? "smooth" : "auto" });
    reportProgress({ done: geo.current.total > 1 ? clamped / (geo.current.total - 1) : 1, page: clamped, total: geo.current.total });
  }, []);

  /** Measures the pages, keeping the first visible paragraph in view. */
  const layout = useCallback(() => {
    const el = flow.current;
    if (!el) return;
    const anchor = [...el.querySelectorAll<HTMLElement>("[data-block], h1, .chapter-end")].find((b) => b.offsetLeft >= pageRef.current * geo.current.step - 2);
    const wide = el.clientWidth >= SPREAD_AT - 48;
    setSpread(wide);
    const colW = wide ? (el.clientWidth - GAP) / 2 : el.clientWidth;
    el.style.columnWidth = `${colW}px`;
    const step = el.clientWidth + GAP;
    const count = pageCount(el.scrollWidth, step, GAP);
    setCols(Math.max(1, Math.round((el.scrollWidth + GAP) / (colW + GAP))));
    geo.current = { step, total: count };
    setTotal(count);
    const to = anchor ? pageAt(anchor.offsetLeft, step, count) : 0;
    go(to, false);
  }, [go]);

  // Lay out on mount (jumping to the end or a linked paragraph), on resize,
  // when fonts load, and when the reader's look or the text changes.
  useLayoutEffect(() => {
    const el = flow.current;
    if (!el) return;
    layout();
    const hash = decodeURIComponent(location.hash.slice(1));
    if (hash === "end") go(geo.current.total - 1, false);
    else if (hash) {
      const target = document.getElementById(hash);
      if (target) go(pageAt(target.offsetLeft, geo.current.step, geo.current.total), false);
    }
    let raf = 0;
    const again = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(layout);
    };
    const ro = new ResizeObserver(again);
    ro.observe(el);
    const mo = new MutationObserver(again);
    mo.observe(el, { childList: true, subtree: true, characterData: true });
    void document.fonts?.ready.then(again);
    return () => {
      ro.disconnect();
      mo.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [layout, go]);

  useEffect(() => {
    const raf = requestAnimationFrame(layout);
    return () => cancelAnimationFrame(raf);
  }, [prefs.size, prefs.spacing, prefs.align, prefs.font, layout]);

  const next = useCallback(() => {
    if (pageRef.current < geo.current.total - 1) go(pageRef.current + 1);
    else if (nextHref) router.push(nextHref);
  }, [go, nextHref, router]);
  const prev = useCallback(() => {
    if (pageRef.current > 0) go(pageRef.current - 1);
    else if (prevHref) router.push(`${prevHref}#end`);
  }, [go, prevHref, router]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable], [role=dialog]") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight" || e.key === "PageDown" || (e.key === " " && !e.shiftKey)) {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft" || e.key === "PageUp" || (e.key === " " && e.shiftKey)) {
        e.preventDefault();
        prev();
      }
    };
    const showEl = (e: Event) => {
      const el = (e as CustomEvent<Element>).detail as HTMLElement;
      const p = pageAt(el.offsetLeft, geo.current.step, geo.current.total);
      if (p !== pageRef.current) go(p);
    };
    window.addEventListener("keydown", key);
    window.addEventListener("reader:reveal", showEl);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("reader:reveal", showEl);
    };
  }, [next, prev, go]);

  // Something else scrolled the flow (find in page, a focused link): settle on a page.
  const onScroll = () => {
    const el = flow.current;
    if (!el) return;
    const p = Math.round(el.scrollLeft / geo.current.step);
    if (Math.abs(el.scrollLeft - p * geo.current.step) < 2 && p !== pageRef.current) {
      pageRef.current = p;
      setPage(p);
      reportProgress({ done: geo.current.total > 1 ? p / (geo.current.total - 1) : 1, page: p, total: geo.current.total });
    }
  };

  const busy = (target: EventTarget) => {
    const sel = window.getSelection();
    return (sel && !sel.isCollapsed) || (target as HTMLElement).closest("a, button, mark, input, textarea, select, [role=button], [role=toolbar], [role=dialog]");
  };

  const onDown = (e: PointerEvent) => {
    swipe.current = { x: e.clientX, y: e.clientY, t: Date.now() };
  };
  const onUp = (e: PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || busy(e.target)) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - s.t < 600) {
      if (dx < 0) next();
      else prev();
      return;
    }
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) return; // a drag to select, not a tap
    const x = e.clientX / window.innerWidth;
    if (x > 0.7) next();
    else if (x < 0.3) prev();
    else toggleChrome();
  };

  const left = total - 1 - page;
  const first = spread ? page * 2 + 1 : page + 1;
  const last = spread ? Math.min(page * 2 + 2, cols) : first;

  return (
    <div className={`pager${spread ? " spread" : ""}`}>
      <div ref={flow} className="pager-flow" onScroll={onScroll} onPointerDown={onDown} onPointerUp={onUp} style={{ columnGap: GAP }}>
        {children}
      </div>
      <nav className="pager-foot" aria-label="Pages">
        <button type="button" onClick={prev} disabled={page === 0 && !prevHref} aria-label="Previous page" className="reader-btn">
          <Icon name="chevron-left" size={18} />
        </button>
        <div className="flex-1 max-w-sm mx-auto">
          <div className="pager-dots" aria-hidden>
            <span style={{ width: `${total > 1 ? ((page + 1) / total) * 100 : 100}%` }} />
          </div>
          <p className="text-xs text-[var(--r-muted)] text-center mt-1.5 tabular-nums" aria-live="polite">
            {last > first ? `Pages ${first}–${last}` : `Page ${first}`} of {cols}
            {left > 0 ? ` · ${left} ${left === 1 ? "turn" : "turns"} left in chapter` : " · last page"}
          </p>
        </div>
        <button type="button" onClick={next} disabled={page === total - 1 && !nextHref} aria-label="Next page" className="reader-btn">
          <Icon name="chevron-right" size={18} />
        </button>
      </nav>
    </div>
  );
};

export default Pager;
