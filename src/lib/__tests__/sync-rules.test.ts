import { describe, expect, it } from "vitest";
import type { Highlight } from "../anchor";
import { batches, fromWire, toApply, toPush, toWire } from "../sync-rules";

const base: Highlight = {
  id: "0b6c2f3e-8d2a-4a6e-9c1b-2f0e6d7a8b9c",
  bookId: 3,
  chapter: 3,
  startBlock: 10,
  startOffset: 8,
  endBlock: 10,
  endOffset: 13,
  quote: "truth",
  color: "amber",
  note: "irony",
  createdAt: Date.UTC(2027, 0, 1, 12),
  updatedAt: Date.UTC(2027, 0, 1, 12, 5),
};

describe("wire format", () => {
  it("survives a round trip, with and without a deletion", () => {
    expect(fromWire(toWire(base))).toEqual(base);
    const gone = { ...base, deletedAt: Date.UTC(2027, 0, 2) };
    expect(fromWire(toWire(gone))).toEqual(gone);
  });

  it("sends times as ISO strings and no deletion as null", () => {
    const w = toWire(base);
    expect(w.updatedAt).toBe("2027-01-01T12:05:00.000Z");
    expect(w.deletedAt).toBeNull();
  });
});

describe("toPush", () => {
  it("sends only what changed since the last push, everything the first time", () => {
    const old = { ...base, id: "a", updatedAt: 100 };
    const edited = { ...base, id: "b", updatedAt: 200 };
    expect(toPush([old, edited], 150).map((h) => h.id)).toEqual(["b"]);
    expect(toPush([old, edited], 0)).toHaveLength(2);
  });
});

describe("toApply", () => {
  it("takes new highlights and newer edits, keeps local copies on ties or when newer", () => {
    const local = new Map([
      ["same", { ...base, id: "same", updatedAt: 100 }],
      ["mineNewer", { ...base, id: "mineNewer", updatedAt: 300 }],
      ["theirsNewer", { ...base, id: "theirsNewer", updatedAt: 100 }],
    ]);
    const incoming = [
      { ...base, id: "same", updatedAt: 100, note: "server" },
      { ...base, id: "mineNewer", updatedAt: 200 },
      { ...base, id: "theirsNewer", updatedAt: 200, note: "from my phone" },
      { ...base, id: "brandNew", updatedAt: 50 },
    ];
    expect(toApply(incoming, local).map((h) => h.id)).toEqual(["theirsNewer", "brandNew"]);
  });

  it("applies a deletion made elsewhere", () => {
    const local = new Map([["x", { ...base, id: "x", updatedAt: 100 }]]);
    const deleted = { ...base, id: "x", updatedAt: 150, deletedAt: 150 };
    expect(toApply([deleted], local)).toEqual([deleted]);
  });
});

describe("batches", () => {
  it("splits into chunks of at most the given size", () => {
    expect(batches([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(batches([], 2)).toEqual([]);
  });
});
