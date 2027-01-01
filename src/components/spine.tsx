import Link from "next/link";
import type { Book } from "@/lib/api";
import { byline, lookFor } from "@/lib/look";

const Spine = ({ book }: { book: Book }) => {
  const look = lookFor(book.id, book.wordCount);
  // A spine fits roughly 20 characters in one line; longer titles wrap.
  const long = book.title.length > 20;
  const width = long ? Math.max(look.width, 60) : look.width;
  const size = long ? 12 : width > 56 ? 15 : 13;
  return (
    <Link
      href={`/books/${book.id}`}
      className="spine"
      style={{ background: look.background, color: look.color, height: look.height, width }}
      aria-label={`${book.title} by ${byline(book.authors)}`}
      title={`${book.title} · ${byline(book.authors)}`}
    >
      <span className={long ? "title wrap" : "title"} style={{ fontSize: size }}>
        {book.title}
      </span>
    </Link>
  );
};

export default Spine;
