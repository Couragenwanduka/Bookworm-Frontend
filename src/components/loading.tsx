// Bookworm's loading states. Each screen gets a skeleton in its own shape
// (covers on a shelf, spines in a bookcase, lines on a page) with a slow warm
// shimmer, and short waits get a little book turning its pages. Everything
// fades in after a quarter second, so fast loads show nothing at all, and a
// calm note appears if a wait runs past eight seconds. Motion stops for people
// who ask for reduced motion.

import type { CSSProperties, ReactNode } from "react";

type Tone = "paper" | "wall";

const delay = (i: number) => ({ "--d": `${i * 90}ms` }) as CSSProperties;

/** A shimmering placeholder block. */
export const Ghost = ({ className = "", style, i = 0 }: { className?: string; style?: CSSProperties; i?: number }) => (
  <span className={`ghost block ${className}`} style={{ ...delay(i), ...style }} />
);

/** Placeholder for a face-out cover. */
export const GhostCover = ({ width, height, i = 0, fluid }: { width?: number; height?: number; i?: number; fluid?: boolean }) => (
  <span className="ghost ghost-cover block shrink-0" style={{ ...delay(i), width: fluid ? "100%" : width, height: fluid ? "100%" : height }} />
);

/** Placeholder spines with the uneven heights of real books. */
export const GhostSpines = ({ count = 9, seed = 0 }: { count?: number; seed?: number }) => (
  <>
    {Array.from({ length: count }, (_, i) => {
      const h = 170 + (((i + seed) * 37) % 60);
      const w = 38 + (((i + seed) * 13) % 22);
      return <span key={i} className="ghost ghost-spine block shrink-0" style={{ ...delay(i), height: h, width: w }} />;
    })}
  </>
);

/** A few lines of text. */
export const GhostLines = ({ lines = 3, last = "60%", gap = "gap-2.5", height = "h-3" }: { lines?: number; last?: string; gap?: string; height?: string }) => (
  <span className={`flex flex-col ${gap}`}>
    {Array.from({ length: lines }, (_, i) => (
      <Ghost key={i} i={i} className={`${height} rounded-full`} style={{ width: i === lines - 1 ? last : `${92 - ((i * 7) % 14)}%` }} />
    ))}
  </span>
);

/** A small open book whose pages keep turning. */
export const PageTurn = ({ size = 56, tone = "paper" }: { size?: number; tone?: Tone }) => (
  <span className={`page-turn ${tone === "wall" ? "on-wall" : ""}`} style={{ width: size, height: size * 0.72 }} aria-hidden>
    <span className="pt-page pt-left" />
    <span className="pt-page pt-right" />
    <span className="pt-page pt-flip" />
    <span className="pt-page pt-flip pt-flip-2" />
  </span>
);

/**
 * Wraps a skeleton: announces the wait to screen readers, fades in late, and
 * adds a reassuring line if it lasts.
 */
export const Loading = ({ label, tone = "paper", children, className = "" }: { label: string; tone?: Tone; children: ReactNode; className?: string }) => (
  <div role="status" aria-live="polite" className={`loading-in ${tone === "wall" ? "on-wall" : ""} ${className}`}>
    <span className="sr-only">{label}</span>
    <div aria-hidden>{children}</div>
    <p className={`loading-slow text-sm mt-6 ${tone === "wall" ? "text-sky" : "text-muted"}`} aria-hidden>
      Still fetching. It’s a big library; thanks for waiting.
    </p>
  </div>
);

/** The page-turning book with a caption, for short waits. */
export const BookLoader = ({ label, tone = "paper" }: { label: string; tone?: Tone }) => (
  <div role="status" aria-live="polite" className={`loading-in flex flex-col items-center justify-center gap-4 py-16 ${tone === "wall" ? "on-wall text-sky" : "text-muted"}`}>
    <PageTurn size={84} tone={tone} />
    <p className="text-sm">{label}</p>
    <p className="loading-slow text-xs" aria-hidden>
      Still fetching. It’s a big library; thanks for waiting.
    </p>
  </div>
);

// ---- one skeleton per screen ----

export const RoomSkeleton = () => (
  <Loading label="Lighting the lamp in your reading room">
    <div className="grid xl:grid-cols-[minmax(0,1fr)_320px] gap-7">
      <div className="min-w-0">
        <Ghost className="h-3.5 w-56 rounded-full" />
        <Ghost className="h-9 w-80 max-w-full rounded-lg mt-3" i={1} />
        <div className="wall on-wall rounded-2xl p-6 sm:p-7 mt-5 flex flex-col sm:flex-row gap-6">
          <GhostCover width={132} height={186} />
          <div className="flex-1 min-w-0 pt-1">
            <Ghost className="h-3 w-48 rounded-full" />
            <Ghost className="h-8 w-72 max-w-full rounded-lg mt-3" i={1} />
            <Ghost className="h-3.5 w-52 rounded-full mt-3" i={2} />
            <Ghost className="h-1.5 w-full max-w-md rounded-full mt-6" i={3} />
            <div className="flex gap-3 mt-6">
              <Ghost className="h-12 w-40 rounded-xl" i={4} />
              <Ghost className="h-12 w-36 rounded-xl" i={5} />
            </div>
          </div>
        </div>
        <Ghost className="h-6 w-40 rounded-lg mt-10 mb-3" />
        <div className="case light">
          <div className="bay">
            <div className="flex items-end gap-1.5 min-h-[230px] pt-10 px-2 overflow-hidden">
              <GhostSpines count={7} />
            </div>
          </div>
          <div className="plank" />
        </div>
      </div>
      <div className="space-y-5">
        {[0, 1, 2].map((k) => (
          <div key={k} className="paper-card p-5">
            <Ghost className="h-3 w-36 rounded-full" i={k} />
            <div className="mt-4">
              <GhostLines lines={3} />
            </div>
          </div>
        ))}
      </div>
    </div>
  </Loading>
);

const GhostAisle = ({ seed = 0 }: { seed?: number }) => (
  <section className="mt-8">
    <div className="flex items-baseline gap-3 mb-3">
      <Ghost className="h-6 w-44 rounded-lg" i={seed} />
      <Ghost className="h-3 w-32 rounded-full" i={seed + 1} />
    </div>
    <div className="aisle">
      <div className="flex gap-5 pb-4 overflow-hidden">
        {Array.from({ length: 8 }, (_, i) => (
          <GhostCover key={i} width={118} height={160} i={i + seed} />
        ))}
      </div>
    </div>
    <div className="plank" />
  </section>
);

export const StacksSkeleton = () => (
  <Loading label="Walking to the stacks">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <Ghost className="h-9 w-72 max-w-full rounded-lg" />
        <Ghost className="h-3.5 w-80 max-w-full rounded-full mt-3" i={1} />
      </div>
      <Ghost className="h-11 w-full sm:w-80 rounded-xl" i={2} />
    </div>
    <div className="flex gap-2 mt-6 overflow-hidden">
      {[84, 70, 84, 76, 88, 120, 84, 60, 64].map((w, i) => (
        <Ghost key={i} className="h-9 rounded-full shrink-0" style={{ width: w }} i={i} />
      ))}
    </div>
    <GhostAisle />
    <GhostAisle seed={3} />
  </Loading>
);

export const ShelfSkeleton = () => (
  <Loading label="Dusting your shelves">
    <Ghost className="h-9 w-48 rounded-lg" />
    <Ghost className="h-3.5 w-72 max-w-full rounded-full mt-3" i={1} />
    <div className="grid xl:grid-cols-[minmax(0,1fr)_300px] gap-6 mt-6 items-start">
      <div className="case rounded-lg on-wall">
        {[0, 1, 2].map((s) => (
          <div key={s}>
            <div className="bay">
              <div className="flex items-end gap-1.5 min-h-[220px] pt-6 px-2 overflow-hidden">
                <GhostSpines count={[5, 3, 6][s]} seed={s * 4} />
              </div>
            </div>
            <div className="plank" />
          </div>
        ))}
        <div className="h-5" />
      </div>
      <div className="paper-card p-5 flex flex-col items-center">
        <Ghost className="h-3 w-32 rounded-full self-start" />
        <div className="mt-4">
          <GhostCover width={170} height={250} i={1} />
        </div>
        <div className="w-full mt-4">
          <GhostLines lines={3} />
        </div>
        <Ghost className="h-11 w-full rounded-xl mt-5" i={4} />
      </div>
    </div>
  </Loading>
);

export const NotebookSkeleton = () => (
  <Loading label="Opening your notebook">
    <Ghost className="h-9 w-56 rounded-lg" />
    <Ghost className="h-3.5 w-72 max-w-full rounded-full mt-3" i={1} />
    <div className="journal-spread mt-6">
      {[0, 1].map((p) => (
        <div key={p} className="spread-page">
          <Ghost className="h-3 w-40 rounded-full" i={p} />
          <Ghost className="h-6 w-52 rounded-lg mt-3" i={p + 1} />
          <div className="mt-8 space-y-8">
            {[0, 1, 2].map((k) => (
              <GhostLines key={k} lines={k === 1 ? 2 : 3} gap="gap-4" />
            ))}
          </div>
        </div>
      ))}
    </div>
  </Loading>
);

export const BookSkeleton = () => (
  <Loading label="Finding the book" tone="wall">
    <div className="grid gap-12 md:grid-cols-[260px_1fr] items-start">
      <div className="mx-auto md:mx-0">
        <GhostCover width={220} height={320} />
      </div>
      <div>
        <Ghost className="h-3 w-40 rounded-full" />
        <Ghost className="h-10 w-96 max-w-full rounded-lg mt-3" i={1} />
        <Ghost className="h-4 w-48 rounded-full mt-3" i={2} />
        <Ghost className="h-3 w-64 rounded-full mt-4" i={3} />
        <div className="flex gap-3 mt-6">
          <Ghost className="h-12 w-40 rounded-xl" i={4} />
          <Ghost className="h-12 w-44 rounded-xl" i={5} />
        </div>
        <Ghost className="h-6 w-28 rounded-lg mt-12" />
        <div className="mt-4 space-y-4">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Ghost className="h-3 w-6 rounded-full" i={i} />
              <Ghost className="h-3.5 flex-1 rounded-full" i={i} style={{ maxWidth: `${70 - ((i * 11) % 30)}%` }} />
              <Ghost className="h-3 w-10 rounded-full ml-auto" i={i} />
            </div>
          ))}
        </div>
      </div>
    </div>
  </Loading>
);

export const ReaderSkeleton = () => (
  <Loading label="Opening the book" tone="wall" className="flex-1 flex flex-col">
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 px-6 sm:px-8 h-16">
      <Ghost className="h-8 w-28 rounded-full" />
      <Ghost className="h-4 w-56 rounded-full" i={1} />
      <Ghost className="h-8 w-44 rounded-full justify-self-end" i={2} />
    </div>
    <div className="px-3 sm:px-6 pb-10">
      <div className="sheet relative max-w-[720px] mx-auto rounded-md px-6 sm:px-16 pt-14 pb-16 mt-4 min-h-[70vh]">
        <div className="flex flex-col items-center gap-5">
          <PageTurn size={72} />
          <Ghost className="h-6 w-40 rounded-lg" i={1} />
        </div>
        <div className="mt-10 space-y-7">
          {[5, 4, 6, 3].map((n, k) => (
            <GhostLines key={k} lines={n} gap="gap-3.5" last={`${40 + k * 12}%`} />
          ))}
        </div>
      </div>
    </div>
  </Loading>
);

export const SharedShelfSkeleton = () => (
  <Loading label="Opening the bookcase" tone="wall">
    <Ghost className="h-3 w-40 rounded-full" />
    <Ghost className="h-12 w-80 max-w-full rounded-lg mt-3" i={1} />
    <Ghost className="h-4 w-48 rounded-full mt-3" i={2} />
    <div className="case rounded-lg mt-8">
      {[0, 1].map((s) => (
        <div key={s}>
          <div className="bay">
            <div className="flex items-end gap-5 min-h-[230px] pt-6 pb-1 px-3 overflow-hidden">
              {Array.from({ length: s ? 3 : 4 }, (_, i) => (
                <GhostCover key={i} width={130} height={190} i={i} />
              ))}
            </div>
          </div>
          <div className="plank" />
        </div>
      ))}
      <div className="h-5" />
    </div>
  </Loading>
);
