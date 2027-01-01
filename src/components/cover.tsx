import { byline, lookFor } from "@/lib/look";

type Props = { book: { id: number; title: string; authors: string[]; wordCount?: number }; width?: number; height?: number; ribbon?: boolean };

/** A book facing out: its colour from the same palette as its spine. */
const Cover = ({ book, width = 120, height = 168, ribbon }: Props) => {
  const look = lookFor(book.id, book.wordCount ?? 80_000);
  // Fit the longest word on one line: about 0.6em per letter in Literata.
  const longest = Math.max(...book.title.split(/\s+/).map((w) => w.length));
  const base = width < 110 ? 14 : width < 140 ? 16 : 19;
  const size = Math.min(base, Math.floor((width - 22) / (longest * 0.62)));
  return (
    <div className="face relative shrink-0" style={{ background: look.background, color: look.color, width, height, padding: "12px 10px" }} aria-hidden>
      {ribbon && <span className="absolute right-3 top-0 w-3 h-9 bg-[#b3261e] [clip-path:polygon(0_0,100%_0,100%_100%,50%_78%,0_100%)]" />}
      <b className="font-semibold leading-[1.1] line-clamp-4 [overflow-wrap:anywhere]" style={{ fontSize: size }}>
        {book.title}
      </b>
      <small className="font-sans text-[11px] opacity-85 line-clamp-2">{byline(book.authors)}</small>
    </div>
  );
};

export default Cover;
