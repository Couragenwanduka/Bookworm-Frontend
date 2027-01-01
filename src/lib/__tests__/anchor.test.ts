import { describe, expect, it } from "vitest";
import { type Highlight, quoteOf, reanchor, segments, spanIn } from "../anchor";

const order = [10, 11, 12];
const text = new Map([
  [10, "It is a truth universally acknowledged."],
  [11, "However little known the feelings may be."],
  [12, "My dear Mr. Bennet."],
]);

function hl(part: Partial<Highlight>): Highlight {
  return {
    id: "h",
    bookId: 1,
    chapter: 3,
    color: "amber",
    note: "",
    createdAt: 1,
    updatedAt: 1,
    startBlock: 10,
    startOffset: 0,
    endBlock: 10,
    endOffset: 2,
    quote: "It",
    ...part,
  };
}

describe("spanIn", () => {
  const across = { startBlock: 10, startOffset: 6, endBlock: 12, endOffset: 7, quote: "" };

  it("covers the tail of the first block, all of the middle, the head of the last", () => {
    expect(spanIn(10, 39, order, across)).toEqual({ from: 6, to: 39 });
    expect(spanIn(11, 41, order, across)).toEqual({ from: 0, to: 41 });
    expect(spanIn(12, 19, order, across)).toEqual({ from: 0, to: 7 });
  });

  it("returns null outside the highlight or for unknown blocks", () => {
    const one = { startBlock: 11, startOffset: 0, endBlock: 11, endOffset: 7, quote: "" };
    expect(spanIn(10, 39, order, one)).toBeNull();
    expect(spanIn(99, 39, order, one)).toBeNull();
  });

  it("clamps offsets that run past the text", () => {
    const long = { startBlock: 12, startOffset: 3, endBlock: 12, endOffset: 500, quote: "" };
    expect(spanIn(12, 19, order, long)).toEqual({ from: 3, to: 19 });
  });
});

describe("segments", () => {
  it("returns the whole text when nothing is highlighted", () => {
    expect(segments("abc", [])).toEqual([{ text: "abc" }]);
  });

  it("cuts around one highlight", () => {
    const h = hl({});
    expect(segments("hello world", [{ from: 6, to: 11, highlight: h }])).toEqual([
      { text: "hello ", highlight: undefined },
      { text: "world", highlight: h },
    ]);
  });

  it("lets the newer highlight win where two overlap, and keeps all the text", () => {
    const older = hl({ id: "a", createdAt: 1 });
    const newer = hl({ id: "b", createdAt: 2, color: "sky" });
    const out = segments("abcdefgh", [
      { from: 0, to: 5, highlight: older },
      { from: 3, to: 8, highlight: newer },
    ]);
    expect(out.map((s) => [s.text, s.highlight?.id])).toEqual([
      ["abc", "a"],
      ["defgh", "b"],
    ]);
    expect(out.map((s) => s.text).join("")).toBe("abcdefgh");
  });
});

describe("quoteOf and reanchor", () => {
  it("reads the quote across blocks", () => {
    const a = { startBlock: 10, startOffset: 26, endBlock: 11, endOffset: 7 };
    expect(quoteOf(a, order, text)).toBe("acknowledged.\nHowever");
  });

  it("keeps an anchor whose quote still matches", () => {
    const a = hl({ startOffset: 8, endOffset: 13, quote: "truth" });
    expect(reanchor(a, order, text)).toBe(a);
  });

  it("finds a quote that moved", () => {
    const moved = hl({ startBlock: 10, startOffset: 0, endOffset: 6, quote: "Bennet" });
    expect(reanchor(moved, order, text)).toMatchObject({ startBlock: 12, startOffset: 12, endBlock: 12, endOffset: 18 });
  });

  it("gives up when the passage is gone", () => {
    expect(reanchor(hl({ quote: "Mr. Darcy" }), order, text)).toBeNull();
  });
});
