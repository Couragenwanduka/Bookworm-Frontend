import { Suspense } from "react";
import ContinueReading from "@/components/continue-reading";
import Spine from "@/components/spine";
import TopBar from "@/components/top-bar";
import { getBooks } from "@/lib/api";

const Shelf = async () => {
  const books = await getBooks();
  if (books.length === 0) {
    return (
      <div className="bay flex items-end justify-center h-[250px] pb-6">
        <p className="text-sky text-center max-w-sm">
          The shelves are empty. Import a book with <code className="text-amber">go run ./cmd/import 1342</code>.
        </p>
      </div>
    );
  }
  return (
    <div className="bay">
      <div className="flex items-end gap-1.5 min-h-[250px] overflow-x-auto pt-4">
        <span className="bookend mr-2" aria-hidden />
        {books.map((b) => (
          <Spine key={b.id} book={b} />
        ))}
        <span className="bookend ml-2" aria-hidden />
      </div>
    </div>
  );
};

const ShelfWaiting = () => (
  <div className="bay flex items-end gap-1.5 h-[250px]" aria-label="Fetching your shelf">
    {[210, 230, 200, 222].map((h, i) => (
      <span key={i} className="block w-11 rounded-sm bg-white/5" style={{ height: h }} />
    ))}
  </div>
);

const Home = () => (
  <>
    <TopBar />
    <main className="relative flex-1 px-6 sm:px-10 pb-16">
      <section className="max-w-5xl mx-auto pt-10 sm:pt-16">
        <p className="text-sm uppercase tracking-[0.2em] text-amber">The reading room</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-semibold mt-3 leading-tight">
          Pull up a chair.
          <br />
          The library is open.
        </h1>
        <p className="text-sky mt-4 max-w-xl">
          Classic books from Project Gutenberg, set in type that is kind to your eyes. Pick a spine to start.
        </p>

        <ContinueReading />

        <div className="case mt-12">
          <Suspense fallback={<ShelfWaiting />}>
            <Shelf />
          </Suspense>
          <div className="plank" />
        </div>
      </section>
    </main>
  </>
);

export default Home;
