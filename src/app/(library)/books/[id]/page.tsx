import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookActions, ChapterList } from "@/components/book-progress";
import Cover from "@/components/cover";
import Icon from "@/components/icons";
import { BookSkeleton } from "@/components/loading";
import { getBook, getBooks, getChapter, parseId, type Book, type ChapterInfo } from "@/lib/api";
import { byline, firstChapter, readingMinutes } from "@/lib/look";
import { roomsFor } from "@/lib/rooms";
import { softenOpening } from "@/lib/text";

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

/** "Fiction -- England -- 19th century" becomes "Fiction"; duplicates go. */
function subjectsOf(book: Book): string[] {
  const seen = new Set<string>();
  for (const s of book.subjects) {
    const head = s.split(" -- ")[0].replace(/\s*\(.*\)$/, "").trim();
    if (head && head.length < 40) seen.add(head);
  }
  return [...seen].slice(0, 6);
}

function hoursLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} minutes`;
  const h = Math.round(minutes / 30) / 2;
  return `${h} ${h === 1 ? "hour" : "hours"}`;
}

/** The first few paragraphs of the story, to taste before starting. */
const Opening = async ({ book, chapter }: { book: Book; chapter: ChapterInfo }) => {
  const full = await getChapter(book.id, chapter.position);
  const paras: string[] = [];
  let length = 0;
  for (const b of full?.blocks ?? []) {
    if (b.kind !== "p" || b.text.length < 40) continue;
    paras.push(b.text);
    length += b.text.length;
    if (length > 650) break;
  }
  if (paras.length === 0) return null;
  const [first, ...rest] = paras;
  const soft = softenOpening(first);
  return (
    <section>
      <h2 className="font-serif text-2xl font-semibold">The first lines</h2>
      <p className="text-sm text-muted mt-1">From {chapter.title.replace(/\.$/, "")}</p>
      <div className="sheet relative rounded-md mt-4 px-5 sm:px-12 pt-8 sm:pt-10 pb-6 overflow-hidden">
        <div className="prose-book opening-fade max-h-[320px] overflow-hidden">
          <p className="dropcap">{soft}</p>
          {rest.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <div className="relative flex justify-center pt-2">
          <Link href={`/books/${book.id}/read/${chapter.position}`} className="inline-flex items-center gap-2 rounded-full bg-ink text-cream text-sm font-medium px-5 py-2.5 hover:brightness-125">
            Keep reading <Icon name="arrow-right" size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
};

/** Other books from the same rooms of the stacks. */
const Neighbours = async ({ book }: { book: Book }) => {
  const rooms = roomsFor(book.subjects);
  const all = await getBooks();
  const near = all
    .filter((b) => b.id !== book.id)
    .map((b) => ({ b, score: roomsFor(b.subjects).filter((r) => rooms.includes(r)).length + (b.authors[0] === book.authors[0] ? 2 : 0) }))
    .filter((x) => x.score > 0)
    .sort((x, y) => y.score - x.score)
    .slice(0, 7)
    .map((x) => x.b);
  if (near.length === 0) return null;
  return (
    <section className="mt-14">
      <div className="flex items-end justify-between gap-4 mb-3">
        <h2 className="font-serif text-2xl font-semibold">{rooms[0] ? `More from ${rooms[0].aisle.toLowerCase()}` : "Nearby on the shelves"}</h2>
        <Link href="/stacks" className="text-sm text-muted hover:text-ink inline-flex items-center gap-1 whitespace-nowrap">
          Browse the stacks <Icon name="arrow-right" size={16} />
        </Link>
      </div>
      <div className="aisle">
        <div className="flex gap-6 overflow-x-auto pb-4 pt-2 px-1">
          {near.map((b) => (
            <Link key={b.id} href={`/books/${b.id}`} className="group shrink-0 w-[124px]">
              <span className="block transition-transform group-hover:-translate-y-1.5">
                <Cover book={b} width={124} height={176} />
              </span>
              <span className="block font-serif text-[15px] font-semibold leading-snug mt-2.5 line-clamp-2">{b.title}</span>
              <span className="block text-xs text-muted truncate">{byline(b.authors)}</span>
            </Link>
          ))}
        </div>
      </div>
      <div className="plank" />
    </section>
  );
};

const BookDetails = async ({ params }: { params: PageProps<"/books/[id]">["params"] }) => {
  const { book, chapters } = await load((await params).id);
  const start = firstChapter(chapters);
  const minutes = readingMinutes(book.wordCount);
  const rooms = roomsFor(book.subjects);
  const subjects = subjectsOf(book);
  const evenings = Math.max(1, Math.ceil(minutes / 30));

  return (
    <>
      <section className="book-hero wall on-wall relative overflow-hidden rounded-3xl">
        <Image src={`https://www.gutenberg.org/cache/epub/${book.gutenbergId}/pg${book.gutenbergId}.cover.medium.jpg`} alt="" fill sizes="100vw" className="object-cover scale-125 blur-3xl opacity-25 saturate-150" aria-hidden />
        <div className="absolute inset-0 bg-gradient-to-r from-[#17262b] via-[#17262b]/80 to-[#17262b]/40" aria-hidden />
        <div className="relative grid gap-10 md:grid-cols-[auto_1fr] items-center px-6 sm:px-12 py-10 sm:py-14">
          <div className="mx-auto md:mx-0 book-stand max-md:[zoom:0.72]">
            <Cover book={book} width={236} height={344} priority />
          </div>
          <div className="min-w-0 text-center md:text-left">
            <nav className="text-sm text-sky flex flex-wrap items-center justify-center md:justify-start gap-1.5" aria-label="Breadcrumb">
              <Link href="/stacks" className="hover:text-cream">
                The stacks
              </Link>
              {rooms[0] && (
                <>
                  <Icon name="chevron-right" size={14} className="opacity-60" />
                  <span>{rooms[0].aisle}</span>
                </>
              )}
            </nav>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold text-cream leading-[1.05] mt-3 text-balance">{book.title}</h1>
            <p className="text-lg text-sky mt-3">by {byline(book.authors)}</p>
            <ul className="flex flex-wrap justify-center md:justify-start gap-2 mt-5 text-sm">
              <li className="hero-fact">
                <Icon name="hourglass" size={16} /> About {hoursLabel(minutes)}
              </li>
              <li className="hero-fact">
                <Icon name="contents" size={16} /> {chapters.length} chapters
              </li>
              <li className="hero-fact">
                <Icon name="type" size={16} /> {Math.round(book.wordCount / 1000)}k words
              </li>
            </ul>
            <div className="flex justify-center md:justify-start">
              <BookActions book={{ id: book.id, title: book.title, authors: book.authors }} start={start?.position} total={chapters.length} />
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px] mt-12 items-start">
        <div className="min-w-0 space-y-12">
          {start && (
            <Suspense fallback={null}>
              <Opening book={book} chapter={start} />
            </Suspense>
          )}
          <section>
            <div className="flex items-baseline justify-between gap-4 mb-4">
              <h2 className="font-serif text-2xl font-semibold">Contents</h2>
              <p className="text-sm text-muted">
                {chapters.length} chapters · {hoursLabel(minutes)}
              </p>
            </div>
            <ChapterList bookId={book.id} chapters={chapters} />
          </section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24">
          <section className="paper-card p-5">
            <p className="label">How long it takes</p>
            <p className="font-serif text-3xl font-semibold mt-2">{hoursLabel(minutes)}</p>
            <p className="text-sm text-muted mt-1">at an easy 230 words a minute</p>
            <div className="flex items-center gap-3 mt-4 pt-4 border-t border-line text-sm">
              <Icon name="candle" size={20} className="text-amber-ink shrink-0" />
              <p>
                Half an hour an evening and you’ll finish in <b className="font-semibold">{evenings} {evenings === 1 ? "evening" : "evenings"}</b>.
              </p>
            </div>
          </section>

          {(rooms.length > 0 || subjects.length > 0) && (
            <section className="paper-card p-5">
              <p className="label">Filed under</p>
              {rooms.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {rooms.map((r) => (
                    <span key={r.id} className="chip on">
                      {r.name}
                    </span>
                  ))}
                </div>
              )}
              {subjects.length > 0 && (
                <ul className="mt-4 space-y-1.5 text-sm text-muted">
                  {subjects.map((s) => (
                    <li key={s} className="flex gap-2">
                      <Icon name="tag" size={15} className="mt-0.5 shrink-0 opacity-70" />
                      {s}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <section className="paper-card p-5">
            <p className="label">This edition</p>
            <p className="text-sm mt-3 leading-relaxed">
              A free public-domain edition from Project Gutenberg, kept on your device once you open it.
            </p>
            <a
              href={`https://www.gutenberg.org/ebooks/${book.gutenbergId}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-ink hover:underline mt-3"
            >
              <Icon name="globe" size={15} /> Gutenberg #{book.gutenbergId}
            </a>
          </section>
        </aside>
      </div>

      <Suspense fallback={null}>
        <Neighbours book={book} />
      </Suspense>
    </>
  );
};

const BookPage = ({ params }: PageProps<"/books/[id]">) => (
  <Suspense fallback={<BookSkeleton />}>
    <BookDetails params={params} />
  </Suspense>
);

export default BookPage;
