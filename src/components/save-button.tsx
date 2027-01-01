"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db, saveBook, unsaveBook } from "@/lib/local-db";
import Icon from "./icons";

/** Puts a book on the reader's "Want to read" shelf, or takes it off. */
const SaveButton = ({ book }: { book: { id: number; title: string; authors: string[] } }) => {
  const saved = useLiveQuery(() => db.saved.get(book.id), [book.id]);
  const on = saved !== undefined;
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => void (on ? unsaveBook(book.id) : saveBook({ bookId: book.id, title: book.title, authors: book.authors }))}
      className="inline-flex items-center gap-2 rounded-xl border border-white/25 text-cream px-5 py-3 hover:bg-white/10"
    >
      <Icon name={on ? "check" : "bookmark"} size={18} />
      {on ? "On your shelf" : "Add to my shelf"}
    </button>
  );
};

export default SaveButton;
