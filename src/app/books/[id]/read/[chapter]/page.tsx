import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ChapterEnd from "@/components/chapter-end";
import ChapterText from "@/components/chapter-text";
import CompanionButton from "@/components/companion-button";
import CompanionPanel from "@/components/companion-panel";
import { ReaderSkeleton } from "@/components/loading";
import ReadAloud from "@/components/read-aloud";
import ReaderBody from "@/components/reader-body";
import ReaderChrome from "@/components/reader-chrome";
import { type Block, getBook, getChapter, parseId } from "@/lib/api";
import { byline, readingMinutes } from "@/lib/look";
import { softenOpening } from "@/lib/text";

type Params = PageProps<"/books/[id]/read/[chapter]">["params"];

async function load(params: Params) {
  const p = await params;
  const id = parseId(p.id);
  const pos = parseId(p.chapter);
  if (id === null || pos === null) notFound();
  const [found, chapter] = await Promise.all([getBook(id), getChapter(id, pos)]);
  if (found === null || chapter === null) notFound();
  return { book: found.book, chapters: found.chapters, chapter };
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

/** The first sentence of the next chapter, as a hook. */
const Teaser = async ({ bookId, position }: { bookId: number; position: number }) => {
  const next = await getChapter(bookId, position);
  const para = next?.blocks.find((b) => b.kind === "p" && b.text.length > 40)?.text;
  if (!para) return null;
  const sentence = softenOpening(para).match(/^.{20,220}?[.!?]["”’]?(?=\s|$)/)?.[0] ?? `${para.slice(0, 160).trimEnd()}…`;
  return <>“{sentence.replace(/^["“]/, "").replace(/["”]$/, "")}”</>;
};

const Reading = async ({ params }: { params: Params }) => {
  const { book, chapters, chapter } = await load(params);
  const blocks = bodyBlocks(chapter.blocks, chapter.title);
  const firstP = blocks.findIndex((b) => b.kind === "p");
  const prev = chapter.position > 1 ? chapter.position - 1 : null;
  const next = chapter.position < chapter.chapterCount ? chapter.position + 1 : null;
  const nextInfo = next ? chapters.find((c) => c.position === next) : undefined;
  const words = blocks.reduce((n, b) => n + b.text.split(/\s+/).filter(Boolean).length, 0);
  const href = (p: number) => `/books/${book.id}/read/${p}`;

  return (
    <div className="reader">
      <ReaderChrome
        bookId={book.id}
        bookTitle={book.title}
        chapterTitle={chapter.title}
        position={chapter.position}
        chapterCount={chapter.chapterCount}
        words={words}
        prevHref={prev ? href(prev) : null}
        nextHref={next ? href(next) : null}
        actions={
          <>
            <ReadAloud nextHref={next ? href(next) : null} />
            <CompanionButton />
          </>
        }
      />

      <ReaderBody prevHref={prev ? href(prev) : null} nextHref={next ? href(next) : null}>
      <main className="reader-page">
        <header className="text-center mb-10">
          <p className="text-xs uppercase tracking-[0.22em] text-[var(--r-muted)]">
            {byline(book.authors)} · Chapter {chapter.position} of {chapter.chapterCount}
          </p>
          <h1 className="reader-title">{chapter.title.replace(/\.$/, "")}</h1>
          <p className="text-sm text-[var(--r-muted)] mt-2">About {readingMinutes(words)} minutes</p>
        </header>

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

        <ChapterEnd
          bookId={book.id}
          chapterTitle={chapter.title}
          position={chapter.position}
          chapterCount={chapter.chapterCount}
          minutes={readingMinutes(words)}
          prevHref={prev ? href(prev) : null}
          next={next ? { href: href(next), title: nextInfo?.title ?? `Chapter ${next}`, minutes: readingMinutes(nextInfo?.wordCount ?? 0) } : null}
          teaser={
            next ? (
              <Suspense fallback={null}>
                <Teaser bookId={book.id} position={next} />
              </Suspense>
            ) : undefined
          }
        />
      </main>
      </ReaderBody>

      <CompanionPanel
        book={{ id: book.id, title: book.title }}
        chapter={{ position: chapter.position, title: chapter.title, isFirst: chapter.position === 1 }}
      />
    </div>
  );
};

const ReaderPage = ({ params }: PageProps<"/books/[id]/read/[chapter]">) => (
  <Suspense fallback={<ReaderSkeleton />}>
    <Reading params={params} />
  </Suspense>
);

export default ReaderPage;
