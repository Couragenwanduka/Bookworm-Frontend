import { describe, expect, it } from "vitest";
import type { Highlight } from "../anchor";
import { toMarkdown } from "../notebook-export";

const h = (over: Partial<Highlight>): Highlight => ({
  id: "x", bookId: 3, chapter: 3, startBlock: 1, startOffset: 0, endBlock: 1, endOffset: 5,
  quote: "It is a truth", color: "amber", note: "", createdAt: 0, updatedAt: 0, ...over,
});

describe("toMarkdown", () => {
  it("writes a heading per book, quoted lines with their chapter, and notes", () => {
    const md = toMarkdown(
      [{ book: { title: "Pride and Prejudice", authors: ["Jane Austen"] }, items: [h({ note: "Irony.\nFirst line." }), h({ id: "y", quote: "Two\nlines" })] }],
      () => "Chapter I.",
      new Date("2027-01-01T10:00:00Z"),
    );
    expect(md).toBe(
      [
        "# My Bookworm notebook", "", "Exported 2027-01-01.", "",
        "## Pride and Prejudice", "*Jane Austen*", "",
        "> It is a truth", "", "— Chapter I.", "", "Irony.", "First line.", "",
        "> Two", "> lines", "", "— Chapter I.", "",
      ].join("\n"),
    );
  });
});
