"use client";

import Image from "next/image";
import { useState } from "react";
import { byline, lookFor } from "@/lib/look";

type Props = {
  book: { id: number; gutenbergId?: number; title: string; authors: string[]; wordCount?: number };
  width?: number;
  height?: number;
  ribbon?: boolean;
  priority?: boolean;
  /** Fill the parent (which sets the size) instead of using width and height. */
  fluid?: boolean;
};

/** Project Gutenberg's cover image for a book. */
export const coverUrl = (gutenbergId: number) => `https://www.gutenberg.org/cache/epub/${gutenbergId}/pg${gutenbergId}.cover.medium.jpg`;

/**
 * A book facing out. It shows the real cover from Project Gutenberg; the drawn
 * cover in the book's own colours sits underneath while it loads, and stays if
 * there is no cover image.
 */
const Cover = ({ book, width = 120, height = 168, ribbon, priority, fluid }: Props) => {
  const [failed, setFailed] = useState(false);
  const look = lookFor(book.id, book.wordCount ?? 80_000);
  // Fit the longest word on one line: about 0.6em per letter in Literata.
  const longest = Math.max(...book.title.split(/\s+/).map((w) => w.length));
  const base = width < 110 ? 14 : width < 140 ? 16 : width < 200 ? 19 : 24;
  const size = Math.min(base, Math.floor((width - 22) / (longest * 0.62)));
  const real = book.gutenbergId && !failed;
  return (
    <div className="face relative shrink-0 overflow-hidden" style={{ background: look.background, color: look.color, width: fluid ? "100%" : width, height: fluid ? "100%" : height, padding: "12px 10px" }} aria-hidden>
      <b className="font-semibold leading-[1.1] line-clamp-4 [overflow-wrap:anywhere]" style={{ fontSize: size }}>
        {book.title}
      </b>
      <small className="font-sans text-[11px] opacity-85 line-clamp-2">{byline(book.authors)}</small>
      {real && (
        <Image
          src={coverUrl(book.gutenbergId!)}
          alt=""
          fill
          sizes={`${width}px`}
          priority={priority}
          className="object-cover"
          onError={() => setFailed(true)}
        />
      )}
      {real && <span className="absolute inset-y-0 left-0 w-[6px] bg-black/20" />}
      {ribbon && <span className="absolute right-3 top-0 w-3 h-9 bg-[#b3261e] [clip-path:polygon(0_0,100%_0,100%_100%,50%_78%,0_100%)] z-[1]" />}
    </div>
  );
};

export default Cover;
