import type { Highlight } from "./anchor";

type Group = { book: { title: string; authors: string[] }; items: Highlight[] };

/** The whole notebook as Markdown: a heading per book, a quote per line kept. */
export function toMarkdown(groups: Group[], chapterTitle: (h: Highlight) => string, today = new Date()): string {
  const out = [`# My Bookworm notebook`, ``, `Exported ${today.toISOString().slice(0, 10)}.`];
  for (const g of groups) {
    out.push("", `## ${g.book.title}`);
    if (g.book.authors.length) out.push(`*${g.book.authors.join(", ")}*`);
    for (const h of g.items) {
      out.push("", ...h.quote.split("\n").map((line) => `> ${line}`), "", `— ${chapterTitle(h)}`);
      if (h.note) out.push("", ...h.note.split("\n"));
    }
  }
  return out.join("\n") + "\n";
}
