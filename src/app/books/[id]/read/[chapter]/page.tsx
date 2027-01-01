import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ChapterText from "@/components/chapter-text";
import CompanionButton from "@/components/companion-button";
import CompanionPanel from "@/components/companion-panel";
import Icon from "@/components/icons";
import ReadAloud from "@/components/read-aloud";
import { type Block, getBook, getChapter, parseId } from "@/lib/api";
import { byline } from "@/lib/look";
import { softenOpening } from "@/lib/text";
import { ReaderSkeleton } from "@/components/loading";

type Params = PageProps<"/books/[id]/read/[chapter]">["params"];

async function load(params: Params) {
  const p = await params;
  const id = parseId(p.id);
  const pos = parseId(p.chapter);
  if (id === null || pos === null) notFound();
  const [found, chapter] = await Promise.all([getBook(id), getChapter(id, pos)]);
  if (found === null || chapter === null) notFound();
  return { book: found.book, chapter };
}

export async function generateMetadata({ params }: PageProps<"/books/[id]/read/[chapter]">): Promise<Metadata> {
  const { book, chapter } = await load(params);
  return { title: `${chapter.title} · ${book.title}` };
}

/** Drops the chapter's own heading when it only repeats the chapter title. */
function bodyBlocks(blocks: Block[], title: string): Block[] {
  const first = blocks[0];
  if (first?.kind === "h" && first.text.toLowerCase().replace(/\W/g, "") === title.toLowerCase().replace(/\W/g, "")) {
    return blocks.slice(1);
  }
  return blocks;
}

const Reading = async ({ params }: { params: Params }) => {
  const { book, chapter } = await load(params);
  const blocks = bodyBlocks(chapter.blocks, chapter.title);
  const firstP = blocks.findIndex((b) => b.kind === "p");
  const prev = chapter.position > 1 ? chapter.position - 1 : null;
  const next = chapter.position < chapter.chapterCount ? chapter.position + 1 : null;
  const progress = Math.round((chapter.position / chapter.chapterCount) * 100);

  return (
    <>
      <header className="relative z-10 grid grid-cols-[1fr_auto_1fr] items-center gap-4 px-6 sm:px-8 h-16 text-sky">
        <Link
          href={`/books/${book.id}`}
          className="justify-self-start inline-flex items-center gap-2 rounded-full border border-white/20 px-3.5 py-1.5 text-sm text-cream hover:bg-white/10"
        >
          <Icon name="contents" size={17} />
          <span className="hidden sm:inline">Contents</span>
        </Link>
        <p className="text-center truncate">
          <span className="font-serif font-semibold text-cream">{book.title}</span>
          <span className="hidden sm:inline text-sm"> · {byline(book.authors)}</span>
        </p>
        <div className="justify-self-end flex items-center gap-2">
          <ReadAloud nextHref={next ? `/books/${book.id}/read/${next}` : null} />
          <CompanionButton />
        </div>
      </header>

      <main className="flex-1 px-3 sm:px-6 pb-10">
        <article className="sheet relative max-w-[720px] mx-auto rounded-md px-6 sm:px-16 pt-14 pb-16 mt-4">
          <div className="ribbon" aria-hidden />
          <h1 className="font-serif text-2xl font-semibold text-center">{chapter.title}</h1>
          <p className="text-center text-amber-ink tracking-[0.4em] mt-2 mb-6" aria-hidden>
            ❦
          </p>

          <ChapterText
            book={{ id: book.id, title: book.title, authors: book.authors }}
            chapter={{ position: chapter.position, title: chapter.title, chapterCount: chapter.chapterCount }}
            blocks={blocks.map((b, i) => ({
              id: b.id,
              kind: b.kind,
              text: i === firstP ? softenOpening(b.text) : b.text,
              first: i === firstP || undefined,
            }))}
          />

          <nav className="flex justify-between gap-4 mt-14 pt-6 border-t border-[#e0d2b4] font-sans text-sm">
            {prev ? (
              <Link href={`/books/${book.id}/read/${prev}`} className="text-amber-ink hover:underline">
                ← Previous chapter
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link href={`/books/${book.id}/read/${next}`} className="text-amber-ink font-medium hover:underline">
                Next chapter →
              </Link>
            ) : (
              <span className="text-amber-ink">The end.</span>
            )}
          </nav>
        </article>
      </main>

      <CompanionPanel
        book={{ id: book.id, title: book.title }}
        chapter={{ position: chapter.position, title: chapter.title, isFirst: chapter.position === 1 }}
      />

      <footer className="desk sticky bottom-0 px-6 sm:px-10 py-4 flex items-center gap-4 text-sm text-cream/90">
        <span className="tabular-nums">{progress}%</span>
        <div
          className="flex-1 h-1.5 rounded-full bg-black/30"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progress through the book"
        >
          <div className="h-full rounded-full bg-amber" style={{ width: `${progress}%` }} />
        </div>
        <span className="hidden sm:inline truncate max-w-[40%]">
          {chapter.title} · {chapter.position} of {chapter.chapterCount}
        </span>
      </footer>
    </>
  );
};

const ReaderPage = ({ params }: PageProps<"/books/[id]/read/[chapter]">) => (
  <Suspense fallback={<ReaderSkeleton />}>
    <Reading params={params} />
  </Suspense>
);

export default ReaderPage;
