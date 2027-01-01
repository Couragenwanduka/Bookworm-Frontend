import type { Metadata } from "next";
import ContinueReading from "@/components/continue-reading";
import Shelf from "@/components/shelf";
import TopBar from "@/components/top-bar";

export const metadata: Metadata = { title: "The library" };

const ShelfPage = () => (
  <>
    <TopBar />
    <main className="relative flex-1 px-6 sm:px-10 pb-16">
      <section className="max-w-5xl mx-auto pt-10 sm:pt-14">
        <p className="text-sm uppercase tracking-[0.2em] text-amber">The library</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-semibold mt-3 leading-tight">Pick a spine.</h1>
        <p className="text-sky mt-4 max-w-xl">
          Every book here is free and in the public domain, from Project Gutenberg.
        </p>
        <ContinueReading />
        <div className="mt-12">
          <Shelf />
        </div>
      </section>
    </main>
  </>
);

export default ShelfPage;
