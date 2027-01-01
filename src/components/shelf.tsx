import { Suspense } from "react";
import { GhostSpines } from "@/components/loading";
import Spine from "@/components/spine";
import { getBooks } from "@/lib/api";

const Books = async ({ limit }: { limit?: number }) => {
  const all = await getBooks();
  const books = limit ? all.slice(0, limit) : all;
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

const Waiting = () => (
  <div className="bay loading-in" role="status">
    <span className="sr-only">Fetching the shelf</span>
    <div className="flex items-end gap-1.5 min-h-[250px] pt-4 overflow-hidden" aria-hidden>
      <span className="bookend mr-2" />
      <GhostSpines count={12} />
    </div>
  </div>
);

/** A bookcase of spines; `limit` shows only the first few. */
const Shelf = ({ limit }: { limit?: number }) => (
  <div className="case">
    <Suspense fallback={<Waiting />}>
      <Books limit={limit} />
    </Suspense>
    <div className="plank" />
  </div>
);

export default Shelf;
