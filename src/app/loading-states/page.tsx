import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  BookLoader,
  BookSkeleton,
  NotebookSkeleton,
  ReaderSkeleton,
  RoomSkeleton,
  SharedShelfSkeleton,
  ShelfSkeleton,
  StacksSkeleton,
} from "@/components/loading";

export const metadata: Metadata = { title: "Loading states", robots: { index: false } };

const Frame = ({ name, wall, children }: { name: string; wall?: boolean; children: React.ReactNode }) => (
  <section className="mt-14">
    <h2 className="font-sans text-sm uppercase tracking-[0.2em] text-amber-ink mb-3">{name}</h2>
    <div className={`rounded-2xl overflow-hidden border border-line ${wall ? "wall p-8" : "grain p-8"}`}>{children}</div>
  </section>
);

/** Every loading state in one place, for design review. Development only. */
const LoadingStates = () => {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="grain min-h-screen px-6 sm:px-10 py-12 text-ink">
      <div className="max-w-6xl mx-auto">
        <h1 className="font-serif text-4xl font-semibold">Loading states</h1>
        <p className="text-muted mt-2">Each screen waits in its own shape. They fade in after 0.25s and add a note after 8s.</p>
        <Frame name="Page-turn loader">
          <div className="grid sm:grid-cols-2 gap-6">
            <BookLoader label="Opening the book…" />
            <div className="wall rounded-xl">
              <BookLoader label="Opening the book…" tone="wall" />
            </div>
          </div>
        </Frame>
        <Frame name="Reading room">
          <RoomSkeleton />
        </Frame>
        <Frame name="Browse the stacks">
          <StacksSkeleton />
        </Frame>
        <Frame name="My shelf">
          <ShelfSkeleton />
        </Frame>
        <Frame name="My notebook">
          <NotebookSkeleton />
        </Frame>
        <Frame name="Book page" wall>
          <BookSkeleton />
        </Frame>
        <Frame name="Reader" wall>
          <ReaderSkeleton />
        </Frame>
        <Frame name="Shared shelf" wall>
          <SharedShelfSkeleton />
        </Frame>
      </div>
    </main>
  );
};

export default LoadingStates;
