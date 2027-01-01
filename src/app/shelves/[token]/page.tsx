import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Cover from "@/components/cover";
import TopBar from "@/components/top-bar";
import { getSharedShelf } from "@/lib/api";
import { byline } from "@/lib/look";
import { SharedShelfSkeleton } from "@/components/loading";

type Params = PageProps<"/shelves/[token]">["params"];

async function load(params: Params) {
  const share = await getSharedShelf((await params).token);
  if (share === null) notFound();
  return share;
}

const possessive = (name: string) => (name.endsWith("s") ? `${name}’` : `${name}’s`);

export async function generateMetadata({ params }: PageProps<"/shelves/[token]">): Promise<Metadata> {
  const share = await load(params);
  return {
    title: `${possessive(share.displayName)} bookcase`,
    description: `The books on ${possessive(share.displayName)} shelves in Bookworm.`,
    // A private link: keep it out of search engines.
    robots: { index: false, follow: false },
  };
}

const Bookcase = async ({ params }: { params: Params }) => {
  const share = await load(params);
  const count = share.shelves.reduce((n, s) => n + s.books.length, 0);
  const when = new Date(share.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  return (
    <>
      <p className="text-sm uppercase tracking-[0.2em] text-amber">A shared bookcase</p>
      <h1 className="font-serif text-4xl sm:text-5xl font-semibold mt-2">{possessive(share.displayName)} shelves</h1>
      <p className="text-sky mt-2">
        {count} {count === 1 ? "book" : "books"} · updated {when}
      </p>

      <div className="case rounded-lg mt-8">
        {share.shelves.map((s) => (
          <div key={s.label} className="relative">
            <div className="bay">
              <div className="flex items-end gap-5 min-h-[230px] overflow-x-auto pt-6 pb-1 px-3">
                {s.books.length === 0 ? (
                  <p className="self-center mx-auto text-sm text-sky/60">Empty for now</p>
                ) : (
                  s.books.map((b) => (
                    <Link key={b.id} href={`/books/${b.id}`} className="block shrink-0 transition-transform hover:-translate-y-1.5" aria-label={`${b.title} by ${byline(b.authors)}`} title={b.title}>
                      <Cover book={b} width={130} height={190} />
                    </Link>
                  ))
                )}
              </div>
            </div>
            <div className="plank" />
            <span className="plank-label">{s.label}</span>
          </div>
        ))}
        <div className="h-5" />
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-4">
        <Link href="/stacks" className="rounded-xl bg-amber text-ink font-medium px-5 py-3">
          Browse the stacks
        </Link>
        <p className="text-sm text-sky">Every book here is free to read on Bookworm.</p>
      </div>
    </>
  );
};

const SharedShelfPage = ({ params }: PageProps<"/shelves/[token]">) => (
  <>
    <TopBar />
    <main className="flex-1 px-6 sm:px-10 pb-20">
      <section className="max-w-5xl mx-auto pt-10">
        <Suspense fallback={<SharedShelfSkeleton />}>
          <Bookcase params={params} />
        </Suspense>
      </section>
    </main>
  </>
);

export default SharedShelfPage;
