import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Icon from "@/components/icons";
import SaveButton from "@/components/save-button";
import TopBar from "@/components/top-bar";
import { getBook, parseId } from "@/lib/api";
import { byline, firstChapter, lookFor, readingMinutes } from "@/lib/look";

async function load(raw: string) {
  const id = parseId(raw);
  if (id === null) notFound();
  const res = await getBook(id);
  if (res === null) notFound();
  return res;
}

export async function generateMetadata({ params }: PageProps<"/books/[id]">): Promise<Metadata> {
  const { book } = await load((await params).id);
  return { title: book.title, description: `Read ${book.title} by ${byline(book.authors)} in Bookworm.` };
}

const BookDetails = async ({ params }: { params: PageProps<"/books/[id]">["params"] }) => {
  const { book, chapters } = await load((await params).id);
  const look = lookFor(book.id, book.wordCount);
  const firstReal = firstChapter(chapters);

  return (
    <div className="grid gap-12 md:grid-cols-[260px_1fr] items-start">
      <div
        className="face w-[220px] h-[320px] mx-auto md:mx-0"
        style={{ background: look.background, color: look.color }}
      >
        <b className="text-2xl leading-tight">{book.title}</b>
        <small className="font-sans text-sm opacity-85">{byline(book.authors)}</small>
      </div>

      <div>
        <p className="text-sm uppercase tracking-[0.2em] text-amber">Pulled from the shelf</p>
        <h1 className="font-serif text-4xl font-semibold mt-2">{book.title}</h1>
        <p className="text-sky mt-2">{byline(book.authors)}</p>
        <p className="text-sm text-sky/80 mt-3">
          {chapters.length} chapters · about {Math.round(readingMinutes(book.wordCount) / 60)} hours of reading
        </p>

        <div className="flex flex-wrap gap-3 mt-6">
          {firstReal && (
            <Link
              href={`/books/${book.id}/read/${firstReal.position}`}
              className="inline-flex items-center gap-2 rounded-xl bg-amber text-ink font-medium px-5 py-3 hover:brightness-105"
            >
              <Icon name="book-open" size={18} />
              Start reading
            </Link>
          )}
          <SaveButton book={{ id: book.id, title: book.title, authors: book.authors }} />
        </div>

        <h2 className="font-serif text-xl font-semibold mt-12 mb-3">Contents</h2>
        <ol className="divide-y divide-white/10 border-y border-white/10">
          {chapters.map((c) => (
            <li key={c.position}>
              <Link
                href={`/books/${book.id}/read/${c.position}`}
                className="flex items-baseline gap-4 py-2.5 hover:text-amber"
              >
                <span className="w-8 text-right text-sm text-sky/70 tabular-nums">{c.position}</span>
                <span className="flex-1 font-serif">{c.title}</span>
                <span className="text-sm text-sky/70 tabular-nums">{readingMinutes(c.wordCount)} min</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
};

const BookPage = ({ params }: PageProps<"/books/[id]">) => (
  <>
    <TopBar />
    <main className="flex-1 px-6 sm:px-10 pb-20">
      <section className="max-w-4xl mx-auto pt-10">
        <Suspense fallback={<p className="text-sky">Finding the book…</p>}>
          <BookDetails params={params} />
        </Suspense>
      </section>
    </main>
  </>
);

export default BookPage;
